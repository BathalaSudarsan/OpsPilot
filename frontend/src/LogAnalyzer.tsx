
import { useState, type ChangeEvent } from "react";
import {
  Activity,
  AlertCircle,
  CheckCircle,
  Loader2,
  Search,
  Save,
  Upload,
  FileText,
  X,
  Download,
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

// Escape CSV values safely.
const escapeCsvValue = (value: unknown): string => {
  const text = String(value ?? "");
  return `"${text.replace(/"/g, '""')}"`;
};

// Create and download a CSV file.
const downloadCsv = (
  filename: string,
  headers: string[],
  rows: unknown[][]
) => {
  const csvContent = [
    headers.map(escapeCsvValue).join(","),
    ...rows.map((row) => row.map(escapeCsvValue).join(",")),
  ].join("\r\n");

  const blob = new Blob(["\uFEFF" + csvContent], {
    type: "text/csv;charset=utf-8;",
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = filename;

  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  URL.revokeObjectURL(url);
};

function LogAnalyzer() {
  const [logText, setLogText] = useState("");
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saveMessage, setSaveMessage] = useState("");
  const [selectedFile, setSelectedFile] = useState("");

  const handleFileUpload = async (
    event: ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];

    if (!file) return;

    setError("");
    setSaveMessage("");
    setResult(null);

    const allowedExtensions = [".log", ".txt"];
    const fileExtension = file.name
      .substring(file.name.lastIndexOf("."))
      .toLowerCase();

    if (!allowedExtensions.includes(fileExtension)) {
      setError("Only .log and .txt files are supported.");
      event.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("File size must not exceed 5 MB.");
      event.target.value = "";
      return;
    }

    try {
      const content = await file.text();

      if (!content.trim()) {
        setError("The selected file is empty.");
        event.target.value = "";
        return;
      }

      setLogText(content);
      setSelectedFile(file.name);
    } catch {
      setError("Unable to read the selected file.");
      event.target.value = "";
    }
  };

  const clearFile = () => {
    setSelectedFile("");
    setLogText("");
    setResult(null);
    setError("");
    setSaveMessage("");

    const fileInput = document.getElementById(
      "log-file-input"
    ) as HTMLInputElement | null;

    if (fileInput) {
      fileInput.value = "";
    }
  };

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

  // Export analyzed log entries.
  const exportLogsCsv = () => {
    if (!result || result.logs.length === 0) return;

    const headers = [
      "Line Number",
      "Timestamp",
      "Severity",
      "Message",
      "Error",
    ];

    const rows = result.logs.map((log) => [
      log.line_number,
      log.timestamp ?? "",
      log.severity ?? "INVALID",
      log.message ?? "",
      log.error ?? "",
    ]);

    downloadCsv("opspilot-logs.csv", headers, rows);
  };

  // Export detected incidents.
  const exportIncidentsCsv = () => {
    if (!result || result.incidents.length === 0) return;

    const headers = [
      "Incident ID",
      "Title",
      "Severity",
      "Occurrences",
      "Affected Lines",
      "Possible Causes",
      "Recommended Actions",
    ];

    const rows = result.incidents.map((incident) => [
      incident.incident_id,
      incident.title,
      incident.severity,
      incident.occurrences,
      incident.affected_lines.join("; "),
      incident.possible_causes.join("; "),
      incident.recommended_actions.join("; "),
    ]);

    downloadCsv("opspilot-incidents.csv", headers, rows);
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
        <p>Upload a log file or paste your application logs below.</p>

        <div className="file-upload-area">
          <input
            id="log-file-input"
            type="file"
            accept=".log,.txt,text/plain"
            onChange={handleFileUpload}
            hidden
          />

          <label
            htmlFor="log-file-input"
            className="file-upload-button"
          >
            <Upload size={18} />
            Choose Log File
          </label>

          <span className="file-upload-hint">
            Supported: .log, .txt · Maximum 5 MB
          </span>

          {selectedFile && (
            <div className="selected-file">
              <FileText size={17} />
              <span>{selectedFile}</span>
              <button
                type="button"
                onClick={clearFile}
                title="Remove file"
              >
                <X size={16} />
              </button>
            </div>
          )}
        </div>

        <textarea
          value={logText}
          onChange={(event) => {
            setLogText(event.target.value);
            setResult(null);
            setSaveMessage("");
            setError("");
            setSelectedFile("");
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
            <h3>Export Reports</h3>
            <p>Download your analysis results as CSV files.</p>

            <div className="export-actions">
              <button
                className="export-button"
                onClick={exportLogsCsv}
                disabled={result.logs.length === 0}
              >
                <Download size={16} />
                Export Logs (CSV)
              </button>

              <button
                className="export-button"
                onClick={exportIncidentsCsv}
                disabled={result.incidents.length === 0}
              >
                <Download size={16} />
                Export Incidents (CSV)
              </button>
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
