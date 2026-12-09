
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
type SortField = "incident_id" | "severity" | "occurrences";
type SortOrder = "asc" | "desc";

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
  const [sortBy, setSortBy] = useState<SortField>("incident_id");
  const [sortOrder, setSortOrder] = useState<SortOrder>("desc");
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedIncident, setSelectedIncident] =
    useState<Incident | null>(null);
  const [updatingId, setUpdatingId] = useState<number | null>(null);

  const incidentsPerPage = 10;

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
    setCurrentPage(1);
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

  const sortedIncidents = [...filteredIncidents].sort((a, b) => {
    let comparison = 0;

    if (sortBy === "incident_id") {
      comparison = a.incident_id - b.incident_id;
    } else if (sortBy === "severity") {
      const severityRank: Record<string, number> = {
        CRITICAL: 1,
        ERROR: 2,
        WARNING: 3,
        INFO: 4,
      };

      comparison =
        (severityRank[a.severity] ?? 99) -
        (severityRank[b.severity] ?? 99);
    } else if (sortBy === "occurrences") {
      comparison = a.occurrences - b.occurrences;
    }

    return sortOrder === "asc" ? comparison : -comparison;
  });

  const totalPages = Math.ceil(
    sortedIncidents.length / incidentsPerPage
  );

  const startIndex = (currentPage - 1) * incidentsPerPage;

  const paginatedIncidents = sortedIncidents.slice(
    startIndex,
    startIndex + incidentsPerPage
  );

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
            onChange={(event) => {
              setSearch(event.target.value);
              setCurrentPage(1);
            }}
          />
        </div>

        <div className="incident-filter-dropdowns">
          <select
            aria-label="Filter by severity"
            value={filter}
            onChange={(event) => {
              setFilter(event.target.value as SeverityFilter);
              setCurrentPage(1);
            }}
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
            onChange={(event) => {
              setStatusFilter(event.target.value as StatusFilter);
              setCurrentPage(1);
            }}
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

      <section className="incident-sorting">
        <div className="incident-results-info">
          <p>
            Showing <strong>{sortedIncidents.length === 0 ? 0 : startIndex + 1}–
            {Math.min(startIndex + incidentsPerPage, sortedIncidents.length)}</strong>{" "}
            of <strong>{sortedIncidents.length}</strong> matching incidents
          </p>
          <p>
            Warnings: <strong>{warningCount}</strong>
          </p>
        </div>

        <div className="incident-sort-controls">
          <label htmlFor="incident-sort-by">Sort by</label>
          <select
            id="incident-sort-by"
            value={sortBy}
            onChange={(event) => {
              setSortBy(event.target.value as SortField);
              setCurrentPage(1);
            }}
          >
            <option value="incident_id">Incident ID</option>
            <option value="severity">Severity</option>
            <option value="occurrences">Occurrences</option>
          </select>

          <select
            aria-label="Sort order"
            value={sortOrder}
            onChange={(event) => {
              setSortOrder(event.target.value as SortOrder);
              setCurrentPage(1);
            }}
          >
            <option value="desc">Descending</option>
            <option value="asc">Ascending</option>
          </select>
        </div>
      </section>

      <section className="incident-list">
        {paginatedIncidents.length === 0 ? (
          <p className="empty-incidents">No incidents found.</p>
        ) : (
          paginatedIncidents.map((incident) => (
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

      {totalPages > 1 && (
        <div className="incident-pagination">
          <button
            onClick={() =>
              setCurrentPage((page) => Math.max(1, page - 1))
            }
            disabled={currentPage === 1}
          >
            Previous
          </button>

          <span>
            Page {currentPage} of {totalPages}
          </span>

          <button
            onClick={() =>
              setCurrentPage((page) =>
                Math.min(totalPages, page + 1)
              )
            }
            disabled={currentPage === totalPages}
          >
            Next
          </button>
        </div>
      )}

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
