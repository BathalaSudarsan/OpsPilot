
import { useEffect, useState } from "react";
import {
  Search,
  RefreshCw,
  FileText,
  AlertCircle,
  X,
  Eye,
  Download,
} from "lucide-react";
import "./LogsExplorer.css";

interface LogEntry {
  id: number;
  timestamp?: string;
  severity: string;
  message: string;
  line_number?: number;
}

type SeverityFilter = "ALL" | "INFO" | "WARNING" | "ERROR" | "CRITICAL";
type SortField = "id" | "timestamp" | "severity";
type SortOrder = "asc" | "desc";

function LogsExplorer() {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [totalLogs, setTotalLogs] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [severityFilter, setSeverityFilter] =
    useState<SeverityFilter>("ALL");
  const [sortBy, setSortBy] = useState<SortField>("id");
  const [sortOrder, setSortOrder] = useState<SortOrder>("desc");
  const [selectedLog, setSelectedLog] = useState<LogEntry | null>(null);

  const [currentPage, setCurrentPage] = useState(1);
  const logsPerPage = 10;

  async function fetchLogs() {
    try {
      setLoading(true);
      setError("");

      const skip = (currentPage - 1) * logsPerPage;

      const params = new URLSearchParams({
        skip: String(skip),
        limit: String(logsPerPage),
        search,
        severity: severityFilter,
        sort_by: sortBy,
        sort_order: sortOrder,
      });

      const response = await fetch(
        `http://127.0.0.1:8000/logs?${params.toString()}`
      );

      if (!response.ok) {
        throw new Error(`API request failed: ${response.status}`);
      }

      const data = await response.json();

      setLogs(data.logs);
      setTotalLogs(data.total_logs);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load logs"
      );
    } finally {
      setLoading(false);
    }
  }

  async function exportFilteredLogs() {
    try {
      setError("");

      const allLogs: LogEntry[] = [];
      const exportLimit = 500;
      let skip = 0;
      let total = 0;

      do {
        const params = new URLSearchParams({
          skip: String(skip),
          limit: String(exportLimit),
          search,
          severity: severityFilter,
          sort_by: sortBy,
          sort_order: sortOrder,
        });

        const response = await fetch(
          `http://127.0.0.1:8000/logs?${params.toString()}`
        );

        if (!response.ok) {
          throw new Error(`Export failed: ${response.status}`);
        }

        const data = await response.json();

        total = data.total_logs;
        allLogs.push(...data.logs);
        skip += exportLimit;
      } while (skip < total);

      if (allLogs.length === 0) {
        setError("No logs available to export.");
        return;
      }

      const headers = [
        "Log ID",
        "Timestamp",
        "Severity",
        "Message",
        "Line Number",
      ];

      const escapeCsvValue = (value: unknown) => {
        let text = String(value ?? "");

        // Prevent CSV formula injection
        if (/^[=+\-@\t\r]/.test(text)) {
          text = "'" + text;
        }

        // Escape double quotes
        return `"${text.replace(/"/g, '""')}"`;
      };

      const rows = allLogs.map((log) =>
        [
          log.id,
          log.timestamp,
          log.severity,
          log.message,
          log.line_number,
        ]
          .map(escapeCsvValue)
          .join(",")
      );

      const csv = [
        headers.map(escapeCsvValue).join(","),
        ...rows,
      ].join("\n");

      const blob = new Blob(["\uFEFF" + csv], {
        type: "text/csv;charset=utf-8;",
      });

      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = url;
      link.download = "opspilot-filtered-logs.csv";

      document.body.appendChild(link);
      link.click();
      link.remove();

      // Release the object URL after the download starts
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to export logs"
      );
    }
  }

  useEffect(() => {
    fetchLogs();
  }, [currentPage, search, severityFilter, sortBy, sortOrder]);

  const totalPages = Math.ceil(totalLogs / logsPerPage);
  const startIndex = (currentPage - 1) * logsPerPage;

  const criticalCount = logs.filter(
    (log) => log.severity === "CRITICAL"
  ).length;

  const errorCount = logs.filter(
    (log) => log.severity === "ERROR"
  ).length;

  return (
    <div className="logs-explorer">
      <header className="logs-explorer-header">
        <div>
          <p className="breadcrumb">Workspace / Operations</p>
          <h1>Logs Explorer</h1>
          <p className="logs-subtitle">
            Browse and investigate saved application logs.
          </p>
        </div>

        <button className="logs-refresh-button" onClick={fetchLogs}>
          <RefreshCw size={15} />
          Refresh
        </button>
      </header>

      <section className="logs-summary">
        <div className="logs-summary-card">
          <FileText />
          <div>
            <p>Total Matching Logs</p>
            <h2>{totalLogs}</h2>
          </div>
        </div>

        <div className="logs-summary-card">
          <AlertCircle />
          <div>
            <p>Critical Logs (Current Page)</p>
            <h2>{criticalCount}</h2>
          </div>
        </div>

        <div className="logs-summary-card">
          <AlertCircle />
          <div>
            <p>Error Logs (Current Page)</p>
            <h2>{errorCount}</h2>
          </div>
        </div>
      </section>

      <section className="logs-toolbar">
        <div className="logs-search">
          <Search size={17} />
          <input
            type="text"
            placeholder="Search all logs or ID..."
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setCurrentPage(1);
            }}
          />
        </div>

        <select
          value={severityFilter}
          onChange={(event) => {
            setSeverityFilter(event.target.value as SeverityFilter);
            setCurrentPage(1);
          }}
        >
          <option value="ALL">All Severities</option>
          <option value="INFO">Info</option>
          <option value="WARNING">Warning</option>
          <option value="ERROR">Error</option>
          <option value="CRITICAL">Critical</option>
        </select>

        <select
          value={sortBy}
          onChange={(event) => {
            setSortBy(event.target.value as SortField);
            setCurrentPage(1);
          }}
        >
          <option value="id">Sort by Log ID</option>
          <option value="timestamp">Sort by Timestamp</option>
          <option value="severity">Sort by Severity</option>
        </select>

        <select
          value={sortOrder}
          onChange={(event) => {
            setSortOrder(event.target.value as SortOrder);
            setCurrentPage(1);
          }}
        >
          <option value="desc">Descending</option>
          <option value="asc">Ascending</option>
        </select>

        <button
          className="logs-refresh-button"
          onClick={exportFilteredLogs}
          disabled={loading || totalLogs === 0}
        >
          <Download size={15} />
          Export CSV
        </button>
      </section>

      {error && <p className="logs-error">{error}</p>}

      <section className="logs-table-container">
        <div className="logs-table-heading">
          <h2>Saved Logs</h2>
          <span>{totalLogs} matching records</span>
        </div>

        {loading ? (
          <p className="logs-message">Loading logs...</p>
        ) : logs.length === 0 ? (
          <p className="logs-message">No logs found.</p>
        ) : (
          <div className="logs-table-scroll">
            <table className="logs-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Timestamp</th>
                  <th>Severity</th>
                  <th>Message</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {logs.map((log) => (
                  <tr key={log.id}>
                    <td>LOG-{String(log.id).padStart(3, "0")}</td>
                    <td>{log.timestamp || "N/A"}</td>
                    <td>
                      <span
                        className={`log-severity ${log.severity.toLowerCase()}`}
                      >
                        {log.severity}
                      </span>
                    </td>
                    <td>{log.message}</td>
                    <td>
                      <button
                        className="log-view-button"
                        onClick={() => setSelectedLog(log)}
                        title="View log details"
                      >
                        <Eye size={15} />
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {!loading && totalLogs > 0 && (
          <div className="logs-pagination">
            <p>
              Showing {startIndex + 1}–
              {Math.min(startIndex + logs.length, totalLogs)} of {totalLogs} logs
            </p>

            <div className="pagination-buttons">
              <button
                onClick={() => setCurrentPage((page) => page - 1)}
                disabled={currentPage === 1}
              >
                Previous
              </button>

              <span>
                Page {currentPage} of {totalPages}
              </span>

              <button
                onClick={() => setCurrentPage((page) => page + 1)}
                disabled={currentPage >= totalPages}
              >
                Next
              </button>
            </div>
          </div>
        )}
      </section>

      {selectedLog && (
        <div
          className="log-modal-overlay"
          onClick={() => setSelectedLog(null)}
        >
          <div
            className="log-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="log-modal-header">
              <div>
                <h2>Log Details</h2>
                <p>LOG-{String(selectedLog.id).padStart(3, "0")}</p>
              </div>

              <button
                className="log-modal-close"
                onClick={() => setSelectedLog(null)}
                aria-label="Close log details"
              >
                <X size={20} />
              </button>
            </div>

            <div className="log-modal-body">
              <div className="log-detail-item">
                <span>Log ID</span>
                <strong>
                  LOG-{String(selectedLog.id).padStart(3, "0")}
                </strong>
              </div>

              <div className="log-detail-item">
                <span>Timestamp</span>
                <strong>{selectedLog.timestamp || "N/A"}</strong>
              </div>

              <div className="log-detail-item">
                <span>Severity</span>
                <strong>
                  <span
                    className={`log-severity ${selectedLog.severity.toLowerCase()}`}
                  >
                    {selectedLog.severity}
                  </span>
                </strong>
              </div>

              <div className="log-detail-item">
                <span>Line Number</span>
                <strong>{selectedLog.line_number ?? "N/A"}</strong>
              </div>

              <div className="log-detail-message">
                <span>Full Log Message</span>
                <p>{selectedLog.message}</p>
              </div>
            </div>

            <div className="log-modal-footer">
              <button onClick={() => setSelectedLog(null)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default LogsExplorer;
