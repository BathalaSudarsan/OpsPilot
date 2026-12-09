
import { useEffect, useState } from "react";
import "./Incidents.css";
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle,
  Clock,
  RefreshCw,
  Search,
  X,
} from "lucide-react";

type IncidentStatus = "Open" | "Acknowledged" | "Resolved";
type SeverityFilter =
  | "ALL"
  | "CRITICAL"
  | "ERROR"
  | "WARNING"
  | "INFO";
type StatusFilter = "ALL" | IncidentStatus;

interface Incident {
  incident_id: number;
  title: string;
  severity: string;
  occurrences: number;
  status: IncidentStatus;
  possible_causes: string[];
  recommended_actions: string[];
}

function Incidents() {
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState<SeverityFilter>("ALL");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [search, setSearch] = useState("");
  const [selectedIncident, setSelectedIncident] =
    useState<Incident | null>(null);
  const [updatingId, setUpdatingId] = useState<number | null>(null);

  async function fetchIncidents() {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(
        "http://127.0.0.1:8000/logs/incidents"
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

  async function updateStatus(id: number, status: IncidentStatus) {
    try {
      setUpdatingId(id);
      setError("");

      const response = await fetch(
        `http://127.0.0.1:8000/logs/incidents/${id}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ status }),
        }
      );

      if (!response.ok) {
        throw new Error(`Status update failed: ${response.status}`);
      }

      const data = await response.json();

      setIncidents((previous) =>
        previous.map((incident) =>
          incident.incident_id === id
            ? { ...incident, status: data.status }
            : incident
        )
      );

      setSelectedIncident((previous) =>
        previous && previous.incident_id === id
          ? { ...previous, status: data.status }
          : previous
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to update incident status."
      );
    } finally {
      setUpdatingId(null);
    }
  }

  function clearFilters() {
    setSearch("");
    setFilter("ALL");
    setStatusFilter("ALL");
  }

  const filteredIncidents = incidents.filter((incident) => {
    const matchesSeverity =
      filter === "ALL" || incident.severity === filter;

    const matchesStatus =
      statusFilter === "ALL" || incident.status === statusFilter;

    const searchValue = search.trim().toLowerCase();

    const matchesSearch =
      incident.title.toLowerCase().includes(searchValue) ||
      String(incident.incident_id).includes(searchValue) ||
      `inc-${String(incident.incident_id).padStart(3, "0")}`
        .toLowerCase()
        .includes(searchValue);

    return matchesSeverity && matchesStatus && matchesSearch;
  });

  const criticalCount = incidents.filter(
    (incident) => incident.severity === "CRITICAL"
  ).length;

  const errorCount = incidents.filter(
    (incident) => incident.severity === "ERROR"
  ).length;

  const warningCount = incidents.filter(
    (incident) => incident.severity === "WARNING"
  ).length;

  const resolvedCount = incidents.filter(
    (incident) => incident.status === "Resolved"
  ).length;

  const hasActiveFilters =
    search.trim() !== "" ||
    filter !== "ALL" ||
    statusFilter !== "ALL";

  if (loading) {
    return <div className="main-content">Loading incidents...</div>;
  }

  if (error && incidents.length === 0) {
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

      {error && <p className="analyzer-error">{error}</p>}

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
            <h2>{resolvedCount}</h2>
          </div>
        </div>
      </section>

      <section className="incident-toolbar">
        <div className="incident-search">
          <Search size={17} />
          <input
            type="text"
            placeholder="Search by incident title or ID..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>

        <div className="incident-filter-dropdowns">
          <select
            aria-label="Filter by severity"
            value={filter}
            onChange={(event) =>
              setFilter(event.target.value as SeverityFilter)
            }
          >
            <option value="ALL">All Severities</option>
            <option value="CRITICAL">Critical</option>
            <option value="ERROR">Error</option>
            <option value="WARNING">Warning</option>
            <option value="INFO">Info</option>
          </select>

          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(event) =>
              setStatusFilter(event.target.value as StatusFilter)
            }
          >
            <option value="ALL">All Statuses</option>
            <option value="Open">Open</option>
            <option value="Acknowledged">Acknowledged</option>
            <option value="Resolved">Resolved</option>
          </select>

          {hasActiveFilters && (
            <button
              className="clear-filters-button"
              onClick={clearFilters}
            >
              <X size={14} />
              Clear Filters
            </button>
          )}
        </div>
      </section>

      <div className="incident-results-info">
        <p>
          Showing <strong>{filteredIncidents.length}</strong> of{" "}
          <strong>{incidents.length}</strong> incidents
        </p>
        <p>
          Warnings: <strong>{warningCount}</strong>
        </p>
      </div>

      <section className="incident-list">
        {filteredIncidents.length === 0 ? (
          <p className="empty-incidents">No incidents found.</p>
        ) : (
          filteredIncidents.map((incident) => (
            <article
              className="incident-card"
              key={incident.incident_id}
            >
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
                <p>Status: {incident.status}</p>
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
              {selectedIncident.recommended_actions.map(
                (action, index) => (
                  <li key={index}>{action}</li>
                )
              )}
            </ul>

            <h3>Update Incident Status</h3>

            <select
              value={selectedIncident.status}
              disabled={updatingId === selectedIncident.incident_id}
              onChange={(event) =>
                updateStatus(
                  selectedIncident.incident_id,
                  event.target.value as IncidentStatus
                )
              }
            >
              <option value="Open">Open</option>
              <option value="Acknowledged">Acknowledged</option>
              <option value="Resolved">Resolved</option>
            </select>

            {updatingId === selectedIncident.incident_id && (
              <p>Updating status...</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default Incidents;
