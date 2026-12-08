
import { useEffect, useState } from "react";


interface Incident {
  incident_id: number;
  title: string;
  severity: string;
  occurrences: number;
  possible_causes: string[];
  recommended_actions: string[];
}

interface DashboardStats {
  total_logs: number;
  total_incidents: number;
  critical_incidents: number;
  severity_counts: Record<string, number>;
  incidents: Incident[];
}

const sampleLogs = `[2026-12-08 10:00:00] [INFO] Application started
[2026-12-08 10:01:00] [ERROR] Database connection failed
[2026-12-08 10:02:00] [CRITICAL] Payment service unavailable
[2026-12-08 10:03:00] [ERROR] Database connection failed`;

function Dashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function fetchDashboardStats() {
      try {
        const response = await fetch(
          "http://127.0.0.1:8000/logs/dashboard/stats",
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

        const data: DashboardStats = await response.json();
        setStats(data);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Unable to load dashboard"
        );
      } finally {
        setLoading(false);
      }
    }

    fetchDashboardStats();
  }, []);

  if (loading) {
    return <div className="main-content">Loading dashboard...</div>;
  }

  if (error) {
    return <div className="main-content">Dashboard Error: {error}</div>;
  }

  if (!stats) {
    return <div className="main-content">No dashboard data available.</div>;
  }

  const totalSeverity = Object.values(stats.severity_counts).reduce(
    (total, count) => total + count,
    0
  );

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
          <p>Monitor application health and investigate incidents from one place.</p>
        </div>
        <span className="live-indicator">
          <span className="status-dot" /> API Connected
        </span>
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
