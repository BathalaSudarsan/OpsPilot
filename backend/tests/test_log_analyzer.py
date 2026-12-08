
import unittest

from app.services.log_analyzer import analyze_logs


class TestLogAnalyzer(unittest.TestCase):

    def test_valid_logs(self):
        logs = """
[2026-12-08 10:00:00] [INFO] Application started
[2026-12-08 10:01:00] [ERROR] Database connection failed
"""
        result = analyze_logs(logs)

        self.assertEqual(result["analyzed_logs"], 2)
        self.assertEqual(result["severity_counts"]["INFO"], 1)
        self.assertEqual(result["severity_counts"]["ERROR"], 1)

    def test_lowercase_severity(self):
        logs = "[2026-12-08 10:00:00] [error] Server failed"

        result = analyze_logs(logs)

        self.assertEqual(result["severity_counts"]["ERROR"], 1)

    def test_malformed_log(self):
        logs = "This is not a valid log entry"

        result = analyze_logs(logs)

        self.assertEqual(result["analyzed_logs"], 0)
        self.assertEqual(
            result["logs"][0]["error"],
            "Malformed log entry"
        )

    def test_unknown_severity(self):
        logs = "[2026-12-08 10:00:00] [TRACE] Debug message"

        result = analyze_logs(logs)

        self.assertEqual(result["analyzed_logs"], 0)
        self.assertEqual(
            result["logs"][0]["error"],
            "Unknown severity level"
        )


if __name__ == "__main__":
    unittest.main()
