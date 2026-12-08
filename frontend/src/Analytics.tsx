
import { useEffect, useState } from "react";
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  CheckCircle,
  RefreshCw,
} from "lucide-react";
import "./Analytics.css";

import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";

interface Incident {
  incident_id: number;
  title: string;
  severity: string;
  occurrences: number;
}

interface AnalyticsData {
  total_logs: number;
  total_incidents: number;
  critical_incidents: number;
  severity_counts: Record<string, number>;
  incidents: Incident[];
}

const sampleLogs = `[2026-12-08 10:00:00] [INFO] Application started
[2026-12-08 10:01:00] [ERROR] Database connection failed
[2026-12-08 10:02:00] [CRITICAL] Payment service unavailable
[2026-12-08 10:03:00] [ERROR] Database connection failed
[2026-12-08 10:04:00] [WARNING] High memory usage detected
[2026-12-08 10:05:00] [INFO] Background job completed
[2026-12-08 10:06:00] [CRITICAL] Payment service unavailable`;

function Analytics() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function fetchAnalytics() {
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

      const result = await response.json();
      setData({
  total_logs: result.analyzed_logs,
  total_incidents: result.total_incidents,
  critical_incidents: result.incidents.filter(
    (incident: Incident) => incident.severity === "CRITICAL"
  ).length,
  severity_counts: result.severity_counts,
  incidents: result.incidents,
});
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load analytics"
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
  async function loadAnalytics() {
    await fetchAnalytics();
  }

  loadAnalytics();
}, []);

  if (loading) {
    return <div className="main-content">Loading analytics...</div>;
  }

  if (error) {
    return (
      <div className="main-content">
        <h2>Analytics Error</h2>
        <p>{error}</p>
        <button onClick={fetchAnalytics}>Retry</button>
      </div>
    );
  }

  if (!data) {
    return <div className="main-content">No analytics data available.</div>;
  }

  const totalSeverity = Object.values(data.severity_counts).reduce(
    (total, count) => total + count,
    0
  );

  const severityLevels = [
    { name: "CRITICAL", color: "#dc2626" },
    { name: "ERROR", color: "#ea580c" },
    { name: "WARNING", color: "#d97706" },
    { name: "INFO", color: "#2563eb" },
  ];
  const severityChartData = severityLevels.map((level) => ({
  name: level.name,
  value: data.severity_counts[level.name] || 0,
  color: level.color,
}));

const incidentChartData = data.incidents.map((incident) => ({
  name: `INC-${String(incident.incident_id).padStart(3, "0")}`,
  occurrences: incident.occurrences,
  severity: incident.severity,
}));

  const topErrors = [...data.incidents]
    .sort((a, b) => b.occurrences - a.occurrences)
    .slice(0, 5);

  return (
    <div className="analytics-page">
      <header className="topbar">
        <div>
          <p className="breadcrumb">Workspace / Insights</p>
          <h1>Analytics</h1>
          <p className="analytics-subtitle">
            Application health and incident insights
          </p>
        </div>

        <button className="analytics-refresh" onClick={fetchAnalytics}>
          <RefreshCw size={15} /> Refresh
        </button>
      </header>

      <div className="analytics-demo-note">
        DEMO DATA · Metrics are calculated from sample logs
      </div>

      <section className="analytics-stats">
        <div className="analytics-stat-card">
          <Activity />
          <p>Total Logs</p>
          <h2>{data.total_logs}</h2>
        </div>

        <div className="analytics-stat-card">
          <AlertCircle />
          <p>Total Incidents</p>
          <h2>{data.total_incidents}</h2>
        </div>

        <div className="analytics-stat-card">
          <AlertTriangle />
          <p>Critical Incidents</p>
          <h2>{data.critical_incidents}</h2>
        </div>

        <div className="analytics-stat-card">
          <CheckCircle />
          <p>Other Severity Logs</p>
          <h2>
  {totalSeverity - (data.severity_counts.CRITICAL || 0)}
</h2>
        </div>
      </section>

      <section className="analytics-grid">
        <div className="analytics-panel">
          <h3>Severity Distribution</h3>
          <p className="analytics-description">
            Breakdown of logs by severity level
          </p>

          <div className="severity-chart">
  <ResponsiveContainer width="100%" height={260}>
    <PieChart>
      <Pie
        data={severityChartData}
        dataKey="value"
        nameKey="name"
        cx="50%"
        cy="50%"
        innerRadius={65}
        outerRadius={95}
        paddingAngle={4}
      >
        {severityChartData.map((entry) => (
          <Cell key={entry.name} fill={entry.color} />
        ))}
      </Pie>
      <Tooltip />
    </PieChart>
  </ResponsiveContainer>
</div>

<div className="chart-legend">
  {severityChartData.map((entry) => (
    <div key={entry.name}>
      <span>
        <span
          className="legend-dot"
          style={{ backgroundColor: entry.color }}
        />
        {entry.name}
      </span>
      <strong>{entry.value}</strong>
    </div>
  ))}
</div>
        </div>

        <div className="analytics-panel">
          <h3>Incident Overview</h3>
          <p className="analytics-description">
            Current incident breakdown
          </p>

          <div className="incident-chart">
  <ResponsiveContainer width="100%" height={260}>
    <BarChart data={incidentChartData}>
      <CartesianGrid strokeDasharray="3 3" vertical={false} />
      <XAxis dataKey="name" />
      <YAxis allowDecimals={false} />
      <Tooltip />
      <Bar
        dataKey="occurrences"
        name="Occurrences"
        fill="#6366f1"
        radius={[6, 6, 0, 0]}
      />
    </BarChart>
  </ResponsiveContainer>
</div>
        </div>
      </section>

      <section className="analytics-panel analytics-top-errors">
        <h3>Top Error Messages</h3>
        <p className="analytics-description">
          Most frequently occurring detected incidents
        </p>

        {topErrors.length === 0 ? (
          <p>No error incidents found.</p>
        ) : (
          <div className="analytics-table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>INCIDENT</th>
                  <th>ERROR MESSAGE</th>
                  <th>SEVERITY</th>
                  <th>OCCURRENCES</th>
                </tr>
              </thead>
              <tbody>
                {topErrors.map((incident) => (
                  <tr key={incident.incident_id}>
                    <td>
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
        )}
      </section>
    </div>
  );
}

export default Analytics;
