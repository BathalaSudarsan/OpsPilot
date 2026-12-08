
import { useEffect, useState } from "react";
import "./Incidents.css";
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle,
  Clock,
  RefreshCw,
  Search,
} from "lucide-react";

interface Incident {
  incident_id: number;
  title: string;
  severity: string;
  occurrences: number;
  affected_lines: number[];
  possible_causes: string[];
  recommended_actions: string[];
}

type SeverityFilter = "ALL" | "CRITICAL" | "ERROR" | "WARNING";
type IncidentStatus = "OPEN" | "INVESTIGATING" | "RESOLVED";

const sampleLogs = `[2026-12-08 10:00:00] [INFO] Application started
[2026-12-08 10:01:00] [ERROR] Database connection failed
[2026-12-08 10:02:00] [CRITICAL] Payment service unavailable
[2026-12-08 10:03:00] [ERROR] Database connection failed
[2026-12-08 10:04:00] [WARNING] High memory usage detected`;

function Incidents() {
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState<SeverityFilter>("ALL");
  const [search, setSearch] = useState("");
  const [selectedIncident, setSelectedIncident] =
    useState<Incident | null>(null);
  const [statuses, setStatuses] = useState<Record<number, IncidentStatus>>({});

  async function fetchIncidents() {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(
        "http://127.0.0.1:8000/logs/analyze",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ log_text: sampleLogs }),
        }
      );

      if (!response.ok) {
        throw new Error(`API request failed: ${response.status}`);
      }

      const data = await response.json();
      setIncidents(data.incidents);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load incidents"
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
  async function loadIncidents() {
    await fetchIncidents();
  }

  loadIncidents();
}, []);

  const filteredIncidents = incidents.filter((incident) => {
    const matchesSeverity =
      filter === "ALL" || incident.severity === filter;

    const matchesSearch = incident.title
      .toLowerCase()
      .includes(search.toLowerCase());

    return matchesSeverity && matchesSearch;
  });

  const criticalCount = incidents.filter(
    (incident) => incident.severity === "CRITICAL"
  ).length;

  const errorCount = incidents.filter(
    (incident) => incident.severity === "ERROR"
  ).length;

  function updateStatus(id: number, status: IncidentStatus) {
    setStatuses((previous) => ({
      ...previous,
      [id]: status,
    }));
  }

  if (loading) {
    return <div className="main-content">Loading incidents...</div>;
  }

  if (error) {
    return (
      <div className="main-content">
        <h2>Incident Management</h2>
        <p>{error}</p>
        <button onClick={fetchIncidents}>
          <RefreshCw size={15} /> Retry
        </button>
      </div>
    );
  }

  return (
    <div className="incidents-page">
      <header className="topbar">
        <div>
          <p className="breadcrumb">Workspace / Operations</p>
          <h1>Incident Management</h1>
        </div>

        <button className="refresh-button" onClick={fetchIncidents}>
          <RefreshCw size={15} /> Refresh
        </button>
      </header>

      <section className="incident-summary">
        <div className="incident-summary-card">
          <AlertCircle />
          <div>
            <p>Total Incidents</p>
            <h2>{incidents.length}</h2>
          </div>
        </div>

        <div className="incident-summary-card">
          <AlertTriangle />
          <div>
            <p>Critical Incidents</p>
            <h2>{criticalCount}</h2>
          </div>
        </div>

        <div className="incident-summary-card">
          <Clock />
          <div>
            <p>Error Incidents</p>
            <h2>{errorCount}</h2>
          </div>
        </div>

        <div className="incident-summary-card">
          <CheckCircle />
          <div>
            <p>Resolved</p>
            <h2>
              {Object.values(statuses).filter(
                (status) => status === "RESOLVED"
              ).length}
            </h2>
          </div>
        </div>
      </section>

      <section className="incident-toolbar">
        <div className="incident-search">
          <Search size={17} />
          <input
            type="text"
            placeholder="Search incidents..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>

        <div className="incident-filters">
          {(["ALL", "CRITICAL", "ERROR", "WARNING"] as const).map(
            (level) => (
              <button
                key={level}
                className={filter === level ? "filter-button active" : "filter-button"}
                onClick={() => setFilter(level)}
              >
                {level}
              </button>
            )
          )}
        </div>
      </section>

      <section className="incident-list">
        {filteredIncidents.length === 0 ? (
          <p className="empty-incidents">No incidents found.</p>
        ) : (
          filteredIncidents.map((incident) => (
            <article className="incident-card" key={incident.incident_id}>
              <div className="incident-card-main">
                <div>
                  <span className="incident-id">
                    INC-{String(incident.incident_id).padStart(3, "0")}
                  </span>
                  <span
                    className={`severity-badge ${incident.severity.toLowerCase()}`}
                  >
                    {incident.severity}
                  </span>
                </div>

                <h3>{incident.title}</h3>
                <p>{incident.occurrences} occurrences</p>
                <p>
                  Status: {statuses[incident.incident_id] || "OPEN"}
                </p>
              </div>

              <button
                className="details-button"
                onClick={() => setSelectedIncident(incident)}
              >
                View Details
              </button>
            </article>
          ))
        )}
      </section>

      {selectedIncident && (
        <div className="incident-modal-backdrop">
          <div className="incident-modal">
            <button
              className="modal-close"
              onClick={() => setSelectedIncident(null)}
            >
              ×
            </button>

            <p className="breadcrumb">
              INC-{String(selectedIncident.incident_id).padStart(3, "0")}
            </p>
            <h2>{selectedIncident.title}</h2>

            <span
              className={`severity-badge ${selectedIncident.severity.toLowerCase()}`}
            >
              {selectedIncident.severity}
            </span>

            <h3>Possible Causes</h3>
            <ul>
              {selectedIncident.possible_causes.map((cause, index) => (
                <li key={index}>{cause}</li>
              ))}
            </ul>

            <h3>Recommended Actions</h3>
            <ul>
              {selectedIncident.recommended_actions.map((action, index) => (
                <li key={index}>{action}</li>
              ))}
            </ul>

            <h3>Update Incident Status</h3>
            <select
              value={statuses[selectedIncident.incident_id] || "OPEN"}
              onChange={(event) =>
                updateStatus(
                  selectedIncident.incident_id,
                  event.target.value as IncidentStatus
                )
              }
            >
              <option value="OPEN">Open</option>
              <option value="INVESTIGATING">Investigating</option>
              <option value="RESOLVED">Resolved</option>
            </select>
          </div>
        </div>
      )}
    </div>
  );
}

export default Incidents;
