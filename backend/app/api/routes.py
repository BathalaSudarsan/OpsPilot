
import json
import hashlib
from collections import Counter
from typing import Literal

from fastapi import APIRouter, Depends, Query, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session
from sqlalchemy import String

from app.database import get_db
from app.models import Log, Incident, IngestionBatch
from app.services.log_analyzer import analyze_logs
from app.services.incident_service import detect_incidents

router = APIRouter()


class LogRequest(BaseModel):
    log_text: str


class IncidentStatusUpdate(BaseModel):
    status: Literal["Open", "Acknowledged", "Resolved"]


@router.post("/analyze")
def analyze_log_data(request: LogRequest):
    analysis = analyze_logs(request.log_text)
    incidents = detect_incidents(analysis["logs"])

    return {
        **analysis,
        "total_incidents": len(incidents),
        "incidents": incidents
    }


@router.post("/ingest")
def ingest_logs(
    request: LogRequest,
    db: Session = Depends(get_db)
):
    analysis = analyze_logs(request.log_text)

    batch_hash = hashlib.sha256(
        request.log_text.strip().encode("utf-8")
    ).hexdigest()

    existing_batch = db.query(IngestionBatch).filter(
        IngestionBatch.batch_hash == batch_hash
    ).first()

    if existing_batch:
        return {
            "message": "Duplicate batch detected. No new records saved.",
            "saved_logs": 0,
            "saved_incidents": 0,
            "duplicate": True
        }

    valid_logs = [
        log for log in analysis["logs"]
        if "severity" in log and "message" in log
    ]

    incidents = detect_incidents(valid_logs)

    log_records = [
        Log(
            timestamp=log.get("timestamp"),
            severity=log["severity"],
            message=log["message"],
            line_number=log.get("line_number")
        )
        for log in valid_logs
    ]

    incident_records = [
        Incident(
            title=incident["title"],
            severity=incident["severity"],
            occurrences=incident["occurrences"],
            status="Open",
            possible_causes=json.dumps(
                incident["possible_causes"]
            ),
            recommended_actions=json.dumps(
                incident["recommended_actions"]
            )
        )
        for incident in incidents
    ]

    db.add_all(log_records)
    db.add_all(incident_records)

    db.add(
        IngestionBatch(
            batch_hash=batch_hash,
            saved_logs=len(log_records),
            saved_incidents=len(incident_records)
        )
    )

    db.commit()

    return {
        "message": "Logs and incidents saved successfully",
        "saved_logs": len(log_records),
        "saved_incidents": len(incident_records)
    }


@router.post("/dashboard/stats")
def get_dashboard_stats(request: LogRequest):
    analysis = analyze_logs(request.log_text)
    incidents = detect_incidents(analysis["logs"])

    return {
        "total_logs": analysis["analyzed_logs"],
        "total_incidents": len(incidents),
        "critical_incidents": sum(
            1 for incident in incidents
            if incident["severity"] == "CRITICAL"
        ),
        "severity_counts": analysis["severity_counts"],
        "incidents": incidents
    }




@router.get("")
def get_saved_logs(
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=10, ge=1, le=500),
    search: str = "",
    severity: str = "ALL",
    sort_by: str = Query(default="id"),
    sort_order: str = Query(default="desc"),
    db: Session = Depends(get_db)
):
    query = db.query(Log)

    # Search filter
    if search:
        query = query.filter(
            (Log.message.ilike(f"%{search}%")) |
            (Log.id.cast(String).ilike(f"%{search}%"))
        )

    # Severity filter
    if severity != "ALL":
        query = query.filter(Log.severity == severity.upper())

    # Validate sorting column
    sort_columns = {
        "id": Log.id,
        "timestamp": Log.timestamp,
        "severity": Log.severity
    }

    if sort_by not in sort_columns:
        raise HTTPException(
            status_code=400,
            detail="Invalid sort_by value"
        )

    if sort_order.lower() not in ["asc", "desc"]:
        raise HTTPException(
            status_code=400,
            detail="Invalid sort_order value"
        )

    sort_column = sort_columns[sort_by]

    if sort_order.lower() == "asc":
        query = query.order_by(sort_column.asc())
    else:
        query = query.order_by(sort_column.desc())

    total_logs = query.count()

    logs = (
        query
        .offset(skip)
        .limit(limit)
        .all()
    )

    return {
        "total_logs": total_logs,
        "logs": [
            {
                "id": log.id,
                "timestamp": log.timestamp,
                "severity": log.severity,
                "message": log.message,
                "line_number": log.line_number
            }
            for log in logs
        ]
    }




@router.get("/incidents")
def get_saved_incidents(db: Session = Depends(get_db)):
    incidents = (
        db.query(Incident)
        .order_by(Incident.id.desc())
        .all()
    )

    return {
        "total_incidents": len(incidents),
        "incidents": [
            {
                "incident_id": incident.id,
                "title": incident.title,
                "severity": incident.severity,
                "occurrences": incident.occurrences,
                "status": incident.status,
                "possible_causes": json.loads(
                    incident.possible_causes or "[]"
                ),
                "recommended_actions": json.loads(
                    incident.recommended_actions or "[]"
                )
            }
            for incident in incidents
        ]
    }


@router.patch("/incidents/{incident_id}")
def update_incident_status(
    incident_id: int,
    request: IncidentStatusUpdate,
    db: Session = Depends(get_db)
):
    incident = db.query(Incident).filter(
        Incident.id == incident_id
    ).first()

    if not incident:
        raise HTTPException(
            status_code=404,
            detail="Incident not found"
        )

    incident.status = request.status
    db.commit()
    db.refresh(incident)

    return {
        "message": "Incident status updated successfully",
        "incident_id": incident.id,
        "status": incident.status
    }


@router.get("/dashboard/stats")
def get_database_dashboard_stats(
    db: Session = Depends(get_db)
):
    total_logs = db.query(Log).count()
    total_incidents = db.query(Incident).count()

    logs = db.query(Log).all()
    incidents = db.query(Incident).all()

    severity_counts = Counter(
        log.severity for log in logs
    )

    return {
        "total_logs": total_logs,
        "total_incidents": total_incidents,
        "critical_incidents": sum(
            1 for incident in incidents
            if incident.severity == "CRITICAL"
        ),
        "severity_counts": dict(severity_counts),
        "incidents": [
            {
                "incident_id": incident.id,
                "title": incident.title,
                "severity": incident.severity,
                "occurrences": incident.occurrences,
                "status": incident.status
            }
            for incident in incidents
        ]
    }
