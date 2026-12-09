
import { useEffect, useState } from "react";

interface Incident {
  incident_id: number;
  title: string;
  severity: string;
  occurrences: number;
  possible_causes: string[];
  recommended_actions: string[];
}

interface SavedIncident extends Incident {
  status: "Open" | "Acknowledged" | "Resolved";
}

interface DashboardStats {
  total_logs: number;
  total_incidents: number;
  critical_incidents: number;
  severity_counts: Record<string, number>;
  incidents: Incident[];
}

function Dashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [incidents, setIncidents] = useState<SavedIncident[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  useEffect(() => {
    let isMounted = true;

    async function fetchDashboardData() {
      try {
        const [statsResponse, incidentsResponse] = await Promise.all([
          fetch("http://127.0.0.1:8000/logs/dashboard/stats"),
          fetch("http://127.0.0.1:8000/logs/incidents"),
        ]);

        if (!statsResponse.ok || !incidentsResponse.ok) {
          throw new Error("Unable to fetch dashboard data");
        }

        const statsData: DashboardStats = await statsResponse.json();
        const incidentsData = await incidentsResponse.json();

        if (isMounted) {
          setStats(statsData);
          setIncidents(incidentsData.incidents);
          setLastUpdated(new Date());
          setError("");
        }
      } catch (err) {
        if (isMounted) {
          setError(
            err instanceof Error ? err.message : "Unable to load dashboard"
          );
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    fetchDashboardData();

    const intervalId = window.setInterval(() => {
      fetchDashboardData();
    }, 10000);

    return () => {
      isMounted = false;
      window.clearInterval(intervalId);
    };
  }, []);

  if (loading) {
    return <div className="main-content">Loading dashboard...</div>;
  }

  if (error && !stats) {
    return <div className="main-content">Dashboard Error: {error}</div>;
  }

  if (!stats) {
    return <div className="main-content">No dashboard data available.</div>;
  }

  const totalSeverity = Object.values(stats.severity_counts).reduce(
    (total, count) => total + count,
    0
  );

  const openCount = incidents.filter(
    (incident) => incident.status === "Open"
  ).length;

  const acknowledgedCount = incidents.filter(
    (incident) => incident.status === "Acknowledged"
  ).length;

  const resolvedCount = incidents.filter(
    (incident) => incident.status === "Resolved"
  ).length;

  return (
    <>
      <header className="topbar">
        <div>
          <p className="breadcrumb">Workspace / Overview</p>
          <h1>Dashboard</h1>
        </div>
        <div className="topbar-right">
          <span className="environment">DEMO MODE</span>
          <div className="avatar">OP</div>
        </div>
      </header>

      <section className="welcome">
        <div>
          <h2>Welcome to OpsPilot</h2>
          <p>
            Monitor application health and investigate incidents from one
            place.
          </p>
        </div>
        <span className="live-indicator">
          <span className="status-dot" /> API Connected
        </span>
      </section>

      <section className="panel" style={{ padding: "16px", marginBottom: "20px" }}>
        <p>
          <strong>Auto-refresh:</strong> Every 10 seconds
        </p>
        <p>
          <strong>Last Updated:</strong>{" "}
          {lastUpdated ? lastUpdated.toLocaleTimeString() : "Not available"}
        </p>
        {error && <p style={{ color: "red" }}>Refresh failed: {error}</p>}
      </section>

      <section className="stats-grid">
        <div className="stat-card">
          <p>Total Logs</p>
          <h2>{stats.total_logs}</h2>
          <small>Analyzed logs</small>
        </div>

        <div className="stat-card">
          <p>Total Incidents</p>
          <h2>{stats.total_incidents}</h2>
          <small>Detected incidents</small>
        </div>

        <div className="stat-card">
          <p>Critical Issues</p>
          <h2 className="critical-text">{stats.critical_incidents}</h2>
          <small>Require attention</small>
        </div>

        <div className="stat-card">
          <p>System Status</p>
          <h2 className="healthy-text">
            {stats.critical_incidents > 0 ? "Issues Found" : "Healthy"}
          </h2>
          <small>Based on analyzed logs</small>
        </div>
      </section>

      <section>
        <h2>Incident Status Overview</h2>

        <div className="stats-grid">
          <div className="stat-card">
            <p>Open</p>
            <h2>{openCount}</h2>
            <small>Awaiting investigation</small>
          </div>

          <div className="stat-card">
            <p>Acknowledged</p>
            <h2>{acknowledgedCount}</h2>
            <small>Being investigated</small>
          </div>

          <div className="stat-card">
            <p>Resolved</p>
            <h2>{resolvedCount}</h2>
            <small>Successfully resolved</small>
          </div>
        </div>
      </section>

      <section className="content-grid">
        <div className="panel severity-panel">
          <div className="panel-header">
            <h3>Log Severity Overview</h3>
            <span>API data</span>
          </div>

          {["CRITICAL", "ERROR", "WARNING", "INFO"].map((level) => {
            const count = stats.severity_counts[level] || 0;
            const percentage =
              totalSeverity > 0 ? (count / totalSeverity) * 100 : 0;

            return (
              <div className="severity-row" key={level}>
                <span>{level}</span>
                <div className="progress-track">
                  <div
                    className={`progress ${level.toLowerCase()}-bar`}
                    style={{ width: `${percentage}%` }}
                  />
                </div>
                <strong>{count}</strong>
              </div>
            );
          })}
        </div>

        <div className="panel quick-panel">
          <div className="panel-header">
            <h3>Dashboard Summary</h3>
          </div>
          <p>Total analyzed logs: {stats.total_logs}</p>
          <p>Detected incidents: {stats.total_incidents}</p>
          <p>Critical incidents: {stats.critical_incidents}</p>
        </div>
      </section>

      <section className="panel incidents-panel" id="incidents">
        <div className="panel-header">
          <div>
            <h3>Recent Incidents</h3>
            <p>Detected from backend analysis</p>
          </div>
        </div>

        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>INCIDENT</th>
                <th>DESCRIPTION</th>
                <th>SEVERITY</th>
                <th>OCCURRENCES</th>
              </tr>
            </thead>
            <tbody>
              {stats.incidents.map((incident) => (
                <tr key={incident.incident_id}>
                  <td className="incident-id">
                    INC-{String(incident.incident_id).padStart(3, "0")}
                  </td>
                  <td>{incident.title}</td>
                  <td>
                    <span
                      className={`severity-badge ${incident.severity.toLowerCase()}`}
                    >
                      {incident.severity}
                    </span>
                  </td>
                  <td>{incident.occurrences}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <footer>
        OpsPilot © 2026 · Intelligent Application Monitoring
      </footer>
    </>
  );
}

export default Dashboard;
