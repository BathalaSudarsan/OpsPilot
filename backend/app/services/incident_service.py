
from collections import defaultdict


def get_rca_suggestions(message: str) -> dict:
    message_lower = message.lower()

    if any(word in message_lower for word in (
        "database", "connection", "sql", "query"
    )):
        return {
            "possible_causes": [
                "Database server may be unavailable",
                "Database connection pool may be exhausted",
                "Network connectivity issue between services"
            ],
            "recommended_actions": [
                "Check database server health",
                "Verify database connection limits and pool usage",
                "Check network connectivity and database logs"
            ]
        }

    if any(word in message_lower for word in (
        "payment", "api", "service unavailable", "upstream"
    )):
        return {
            "possible_causes": [
                "Upstream service may be unavailable",
                "API timeout or network failure",
                "Authentication or configuration issue"
            ],
            "recommended_actions": [
                "Check upstream service health",
                "Verify API credentials and timeout settings",
                "Review retry and circuit breaker configuration"
            ]
        }

    return {
        "possible_causes": [
            "Application component may have encountered an unexpected error",
            "Configuration or dependency issue"
        ],
        "recommended_actions": [
            "Review application logs around the incident",
            "Check affected service health and configuration",
            "Investigate recent deployments or changes"
        ]
    }


def detect_incidents(logs: list[dict]) -> list[dict]:
    incident_groups = defaultdict(list)

    for log in logs:
        severity = log.get("severity")

        if severity not in ("ERROR", "CRITICAL"):
            continue

        message = log.get("message", "").strip()

        if not message:
            continue

        incident_key = message.lower()
        incident_groups[incident_key].append(log)

    incidents = []

    for incident_id, (message, grouped_logs) in enumerate(
        incident_groups.items(), start=1
    ):
        severity = max(
            (log["severity"] for log in grouped_logs),
            key=lambda level: {
                "ERROR": 1,
                "CRITICAL": 2
            }[level]
        )

        rca = get_rca_suggestions(message)

        incidents.append({
            "incident_id": incident_id,
            "title": message,
            "severity": severity,
            "occurrences": len(grouped_logs),
            "affected_lines": [
                log["line_number"] for log in grouped_logs
            ],
            "possible_causes": rca["possible_causes"],
            "recommended_actions": rca["recommended_actions"]
        })

    return incidents
