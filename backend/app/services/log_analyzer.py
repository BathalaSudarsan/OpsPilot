
import re
from collections import Counter

SEVERITY_LEVELS = {
    "CRITICAL": 4,
    "ERROR": 3,
    "WARNING": 2,
    "INFO": 1,
    "DEBUG": 0,
}

LOG_PATTERN = re.compile(
    r"^\[(?P<timestamp>.*?)\]\s+"
    r"\[(?P<severity>.*?)\]\s+"
    r"(?P<message>.*)$"
)


def analyze_logs(log_text: str) -> dict:
    lines = log_text.splitlines()

    results = []
    severity_counts = Counter()

    for line_number, line in enumerate(lines, start=1):
        match = LOG_PATTERN.match(line)

        if not match:
            results.append({
                "line_number": line_number,
                "error": "Malformed log entry"
            })
            continue

        timestamp = match.group("timestamp")
        severity = match.group("severity").upper()
        message = match.group("message")

        if severity not in SEVERITY_LEVELS:
            results.append({
                "line_number": line_number,
                "error": "Unknown severity level"
            })
            continue

        severity_counts[severity] += 1

        results.append({
            "line_number": line_number,
            "timestamp": timestamp,
            "severity": severity,
            "message": message
        })

    return {
        "total_lines": len(lines),
        "analyzed_logs": sum(severity_counts.values()),
        "severity_counts": dict(severity_counts),
        "logs": results
    }
