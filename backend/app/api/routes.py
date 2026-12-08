
from fastapi import APIRouter
from pydantic import BaseModel

from app.services.log_analyzer import analyze_logs
from app.services.incident_service import detect_incidents

router = APIRouter()


class LogRequest(BaseModel):
    log_text: str


@router.post("/analyze")
def analyze_log_data(request: LogRequest):
    analysis = analyze_logs(request.log_text)

    incidents = detect_incidents(analysis["logs"])

    return {
        **analysis,
        "total_incidents": len(incidents),
        "incidents": incidents
    }
