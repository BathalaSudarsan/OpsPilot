
import unittest

from app.services.incident_service import detect_incidents


class TestIncidentService(unittest.TestCase):

    def test_detect_incidents_with_error_logs(self):
        logs = [
            {
                "line_number": 1,
                "severity": "ERROR",
                "message": "Database connection failed"
            },
            {
                "line_number": 2,
                "severity": "CRITICAL",
                "message": "Payment API service unavailable"
            },
            {
                "line_number": 3,
                "severity": "INFO",
                "message": "User logged in successfully"
            },
            {
                "line_number": 4,
                "severity": "ERROR",
                "message": "Unexpected error occurred"
            }
        ]

        incidents = detect_incidents(logs)

        self.assertEqual(len(incidents), 3)

        database_incident = incidents[0]
        self.assertEqual(database_incident["severity"], "ERROR")
        self.assertEqual(database_incident["occurrences"], 1)
        self.assertEqual(len(database_incident["possible_causes"]), 3)
        self.assertEqual(len(database_incident["recommended_actions"]), 3)

        payment_incident = incidents[1]
        self.assertEqual(payment_incident["severity"], "CRITICAL")
        self.assertEqual(len(payment_incident["possible_causes"]), 3)

        generic_incident = incidents[2]
        self.assertEqual(generic_incident["title"], "unexpected error occurred")
        self.assertEqual(len(generic_incident["possible_causes"]), 2)

    def test_duplicate_errors_are_grouped(self):
        logs = [
            {
                "line_number": 1,
                "severity": "ERROR",
                "message": "Database connection failed"
            },
            {
                "line_number": 2,
                "severity": "CRITICAL",
                "message": "Database connection failed"
            }
        ]

        incidents = detect_incidents(logs)

        self.assertEqual(len(incidents), 1)
        self.assertEqual(incidents[0]["occurrences"], 2)
        self.assertEqual(incidents[0]["severity"], "CRITICAL")
        self.assertEqual(incidents[0]["affected_lines"], [1, 2])

    def test_info_logs_are_not_incidents(self):
        logs = [
            {
                "line_number": 1,
                "severity": "INFO",
                "message": "Application started"
            }
        ]

        incidents = detect_incidents(logs)

        self.assertEqual(len(incidents), 0)


if __name__ == "__main__":
    unittest.main()
