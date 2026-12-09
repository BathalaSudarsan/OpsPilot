
import "./App.css";
import { useEffect, useState } from "react";
import LogAnalyzer from "./LogAnalyzer";
import LogsExplorer from "./LogsExplorer";
import Dashboard from "./Dashboard";
import Incidents from "./Incidents";
import Analytics from "./Analytics";

type Page =
  | "dashboard"
  | "logs"
  | "logs-explorer"
  | "incidents"
  | "analytics";

function getInitialPage(): Page {
  const hash = window.location.hash.replace("#", "");

  const validPages: Page[] = [
    "dashboard",
    "logs",
    "logs-explorer",
    "incidents",
    "analytics",
  ];

  if (validPages.includes(hash as Page)) {
    return hash as Page;
  }

  const savedPage = localStorage.getItem("activePage");

  if (savedPage && validPages.includes(savedPage as Page)) {
    return savedPage as Page;
  }

  return "dashboard";
}

function App() {
  const [activePage, setActivePage] = useState<Page>(getInitialPage);

  useEffect(() => {
    localStorage.setItem("activePage", activePage);
    window.location.hash = activePage;
  }, [activePage]);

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
            className={`nav-link ${activePage === "logs-explorer" ? "active" : ""}`}
            href="#logs-explorer"
            onClick={() => setActivePage("logs-explorer")}
          >
            ⌕ Logs Explorer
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
        {activePage === "logs-explorer" && <LogsExplorer />}
        {activePage === "incidents" && <Incidents />}
        {activePage === "analytics" && <Analytics />}
      </main>
    </div>
  );
}

export default App;
