
import "./App.css";
import { useState } from "react";
import LogAnalyzer from "./LogAnalyzer";
import Dashboard from "./Dashboard";
import Incidents from "./Incidents";
import Analytics from "./Analytics";

function App() {
  const [activePage, setActivePage] = useState<
    "dashboard" | "logs" | "incidents" | "analytics"
  >("dashboard");

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="logo">
          <h2>OpsPilot</h2>
          <p>Application Monitoring</p>
        </div>

        <nav>
          <a
            className={`nav-link ${activePage === "dashboard" ? "active" : ""}`}
            href="#dashboard"
            onClick={() => setActivePage("dashboard")}
          >
            ▦ Dashboard
          </a>

          <a
            className={`nav-link ${activePage === "logs" ? "active" : ""}`}
            href="#logs"
            onClick={() => setActivePage("logs")}
          >
            ☷ Log Analyzer
          </a>

          <a
            className={`nav-link ${activePage === "incidents" ? "active" : ""}`}
            href="#incidents"
            onClick={() => setActivePage("incidents")}
          >
            ⚠ Incidents
          </a>

          <a
            className={`nav-link ${activePage === "analytics" ? "active" : ""}`}
            href="#analytics"
            onClick={() => setActivePage("analytics")}
          >
            ◫ Analytics
          </a>
        </nav>
      </aside>

      <main className="main-content">
        {activePage === "dashboard" && <Dashboard />}
        {activePage === "logs" && <LogAnalyzer />}
        {activePage === "incidents" && <Incidents />}
        {activePage === "analytics" && <Analytics />}
      </main>
    </div>
  );
}

export default App;
