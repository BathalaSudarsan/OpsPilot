
import { useState } from "react";
import {
  Activity,
  AlertCircle,
  CheckCircle,
  Loader2,
  Search,
  Save,
} from "lucide-react";
import "./LogAnalyzer.css";

interface LogEntry {
  line_number: number;
  timestamp?: string;
  severity?: string;
  message?: string;
  error?: string;
}

interface Incident {
  incident_id: number;
  title: string;
  severity: string;
  occurrences: number;
  affected_lines: number[];
  possible_causes: string[];
  recommended_actions: string[];
}

interface AnalysisResult {
  total_lines: number;
  analyzed_logs: number;
  severity_counts: Record<string, number>;
  logs: LogEntry[];
  total_incidents: number;
  incidents: Incident[];
}

function LogAnalyzer() {
  const [logText, setLogText] = useState("");
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saveMessage, setSaveMessage] = useState("");

  const analyzeLogs = async () => {
    if (!logText.trim()) {
      setError("Please enter some logs before analyzing.");
      return;
    }

    setLoading(true);
    setError("");
    setSaveMessage("");
    setResult(null);

    try {
      const response = await fetch(
        "http://127.0.0.1:8000/logs/analyze",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ log_text: logText }),
        }
      );

      if (!response.ok) {
        throw new Error(`API request failed: ${response.status}`);
      }

      const data: AnalysisResult = await response.json();
      setResult(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to connect to OpsPilot API."
      );
    } finally {
      setLoading(false);
    }
  };

  const saveLogs = async () => {
    if (!logText.trim() || !result) return;

    setSaving(true);
    setError("");
    setSaveMessage("");

    try {
      const response = await fetch(
        "http://127.0.0.1:8000/logs/ingest",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ log_text: logText }),
        }
      );

      if (!response.ok) {
        throw new Error(`Save failed: ${response.status}`);
      }

      const data = await response.json();

      if (data.duplicate) {
        setSaveMessage(
          "Duplicate batch detected. No new records saved."
        );
      } else {
        setSaveMessage(
          `Successfully saved ${data.saved_logs} logs and ${data.saved_incidents} incidents.`
        );
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to save logs."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="analyzer-page">
      <div className="analyzer-heading">
        <div>
          <p className="analyzer-breadcrumb">
            Workspace / Log Analyzer
          </p>
          <h2>Log Analyzer</h2>
          <p>
            Analyze application logs and identify potential incidents.
          </p>
        </div>

        <span className="api-status">
          <Activity size={15} /> API Connected
        </span>
      </div>

      <section className="analyzer-panel">
        <h3>Log Input</h3>
        <p>Paste your application logs below.</p>

        <textarea
          value={logText}
          onChange={(event) => {
            setLogText(event.target.value);
            setResult(null);
            setSaveMessage("");
            setError("");
          }}
          placeholder={
            "[2026-12-08 10:00:00] [INFO] Application started\n[2026-12-08 10:01:00] [ERROR] Database connection failed"
          }
          rows={10}
        />

        <div className="analyzer-actions">
          <span>
            {logText.split("\n").filter(Boolean).length} log lines
          </span>

          <button onClick={analyzeLogs} disabled={loading || saving}>
            {loading ? (
              <>
                <Loader2 size={16} className="spin" />
                Analyzing...
              </>
            ) : (
              <>
                <Search size={16} />
                Analyze Logs
              </>
            )}
          </button>

          <button
            onClick={saveLogs}
            disabled={saving || loading || !result || !logText.trim()}
          >
            {saving ? (
              <>
                <Loader2 size={16} className="spin" />
                Saving...
              </>
            ) : (
              <>
                <Save size={16} />
                Save to Database
              </>
            )}
          </button>
        </div>

        {error && (
          <div className="analyzer-error">
            <AlertCircle size={17} />
            {error}
          </div>
        )}

        {saveMessage && (
          <div className="no-incidents">
            <CheckCircle size={18} />
            {saveMessage}
          </div>
        )}
      </section>

      {result && (
        <>
          <section className="analysis-summary">
            <div className="analysis-stat">
              <span>Total Lines</span>
              <strong>{result.total_lines}</strong>
            </div>

            <div className="analysis-stat">
              <span>Analyzed Logs</span>
              <strong>{result.analyzed_logs}</strong>
            </div>

            <div className="analysis-stat">
              <span>Total Incidents</span>
              <strong>{result.total_incidents}</strong>
            </div>
          </section>

          <section className="analyzer-panel">
            <h3>Severity Breakdown</h3>

            <div className="severity-breakdown">
              {Object.entries(result.severity_counts).map(
                ([level, count]) => (
                  <div className="severity-count" key={level}>
                    <span>{level}</span>
                    <strong>{count}</strong>
                  </div>
                )
              )}
            </div>
          </section>

          <section className="analyzer-panel">
            <h3>
              Detected Incidents ({result.total_incidents})
            </h3>

            {result.incidents.length === 0 ? (
              <div className="no-incidents">
                <CheckCircle size={22} />
                No incidents detected.
              </div>
            ) : (
              result.incidents.map((incident) => (
                <article
                  className="incident-result"
                  key={incident.incident_id}
                >
                  <div className="incident-result-header">
                    <div>
                      <span className="incident-reference">
                        INC-
                        {String(incident.incident_id).padStart(3, "0")}
                      </span>
                      <h4>{incident.title}</h4>
                    </div>

                    <span
                      className={`severity-badge ${incident.severity.toLowerCase()}`}
                    >
                      {incident.severity}
                    </span>
                  </div>

                  <p className="incident-meta">
                    {incident.occurrences} occurrence(s) · Affected
                    lines: {incident.affected_lines.join(", ")}
                  </p>

                  <div className="rca-section">
                    <h5>Possible Causes</h5>
                    <ul>
                      {incident.possible_causes.map((cause, index) => (
                        <li key={index}>{cause}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="rca-section">
                    <h5>Recommended Actions</h5>
                    <ul>
                      {incident.recommended_actions.map(
                        (action, index) => (
                          <li key={index}>{action}</li>
                        )
                      )}
                    </ul>
                  </div>
                </article>
              ))
            )}
          </section>

          <section className="analyzer-panel">
            <h3>Parsed Log Entries</h3>

            {result.logs.map((log) => (
              <div className="parsed-log" key={log.line_number}>
                <span>#{log.line_number}</span>
                <span>{log.timestamp ?? "-"}</span>
                <strong>{log.severity ?? "INVALID"}</strong>
                <span>{log.message ?? log.error}</span>
              </div>
            ))}
          </section>
        </>
      )}
    </div>
  );
}

export default LogAnalyzer;
