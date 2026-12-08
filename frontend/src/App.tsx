
import "./App.css";
import { useState } from "react";
import LogAnalyzer from "./LogAnalyzer";
import Dashboard from "./Dashboard";



function App() {
  const [activePage, setActivePage] = useState<"dashboard" | "logs">("dashboard");
  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">O</div>
          <span>OpsPilot</span>
        </div>

        <p className="nav-heading">WORKSPACE</p>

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
          <a className="nav-link" href="#incidents">⚠ Incidents</a>
          <a className="nav-link" href="#analytics">◫ Analytics</a>
        </nav>

        <div className="sidebar-bottom">
          <div className="system-status">
            <span className="status-dot" />
            <div>
              <strong>System Online</strong>
              <small>Demo environment</small>
            </div>
          </div>
          <p className="version">OpsPilot v1.0.0</p>
        </div>
      </aside>

      <main className="main-content" id="dashboard">
        {activePage === "logs" ? (
  <LogAnalyzer />
) : (
  <Dashboard/>)}
  
      </main>
    </div>
  );
}

export default App;
