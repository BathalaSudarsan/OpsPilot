
# 🚀 OpsPilot

### Application Monitoring and Incident Analysis Platform

![Python](https://img.shields.io/badge/Python-3776AB?style=for-the-badge&logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white)
![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![SQLite](https://img.shields.io/badge/SQLite-003B57?style=for-the-badge&logo=sqlite&logoColor=white)
![SQLAlchemy](https://img.shields.io/badge/SQLAlchemy-D71F00?style=for-the-badge)


OpsPilot is a full-stack application monitoring and log analysis platform built to help developers and support engineers analyze application logs, identify potential incidents, and monitor system health through a centralized dashboard.

## Features

- **Log Analysis:** Analyze application logs using automated parsing and severity classification.
- **Multiple Log Formats:** Supports timestamped logs with bracketed and unbracketed formats.
- **Incident Detection:** Identify potential incidents based on log severity and analysis rules.
- **Incident Management:** Track incidents with Open, Acknowledged, and Resolved statuses.
- **Log Explorer:** Search, filter, sort, paginate, and export log records.
- **Dashboard:** View log statistics, incident counts, severity breakdowns, and system status.
- **Analytics:** Visualize application log and incident metrics.
- **CSV Export:** Export analyzed logs and incident reports.
- **Database Persistence:** Store logs and incidents using SQLite.
- **Responsive UI:** Designed to work across desktop and mobile screen sizes.


## Application Architecture

![OpsPilot Architecture](docs/architecture.png)


## Application Screenshots

### Dashboard
![OpsPilot Dashboard](docs/screenshots/Dashboard.png)

### Log Analyzer
![OpsPilot Log Analyzer](docs/screenshots/Log_analyzer.png)

### Logs Explorer
![OpsPilot Logs Explorer](docs/screenshots/Logs_Explorer.png)

### Incident Management
![OpsPilot Incidents](docs/screenshots/Incidents.png)

### Analytics
![OpsPilot Analytics](docs/screenshots/Analytics.png)



## Technology Stack

### Frontend
- React
- TypeScript
- Vite
- CSS
- Recharts
- Lucide React

### Backend
- Python
- FastAPI
- SQLAlchemy
- Pydantic
- Uvicorn

### Database
- SQLite

### Development Tools
- Git
- GitHub
- Visual Studio Code

## Project Structure

```text
OpsPilot/
│
├── backend/
│   ├── app/
│   │   ├── api/
│   │   ├── models/
│   │   ├── services/
│   │   ├── database.py
│   │   └── main.py
│   └── requirements.txt
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── App.tsx
│   │   ├── Dashboard.tsx
│   │   ├── LogAnalyzer.tsx
│   │   ├── LogsExplorer.tsx
│   │   ├── Incidents.tsx
│   │   └── Analytics.tsx
│   └── package.json
│
└── README.md
```

## Getting Started

### Prerequisites

- Python
- Node.js and npm
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/BathalaSudarsan/OpsPilot.git
cd OpsPilot
```

### 2. Set Up the Backend

```powershell
cd backend
python -m venv .venv
```

Install dependencies:

```powershell
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
```

Start the backend:

```powershell
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload
```

Backend URL: http://127.0.0.1:8000

API documentation: http://127.0.0.1:8000/docs

### 3. Set Up the Frontend

Open another terminal:

```powershell
cd frontend
npm install
npm.cmd run dev
```

Frontend URL: http://localhost:5173

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| POST | `/logs/analyze` | Analyze raw application logs |
| POST | `/logs/ingest` | Save logs and detected incidents |
| GET | `/logs` | Retrieve saved logs |
| GET | `/logs/incidents` | Retrieve incidents |
| PATCH | `/logs/incidents/{incident_id}` | Update incident status |
| GET | `/logs/dashboard/stats` | Retrieve dashboard statistics |

## Application Workflow

1. Upload a `.log` or `.txt` file, or paste application logs.
2. Analyze logs through the FastAPI backend.
3. Classify log entries by severity.
4. Identify potential incidents using analysis rules.
5. Save analyzed records to the SQLite database.
6. Explore logs and manage incidents.
7. Monitor statistics through the dashboard and analytics pages.

## Future Enhancements

- PostgreSQL database integration.
- Real-time log streaming.
- WebSocket-based dashboard updates.
- Advanced log pattern detection.
- AI-assisted root cause analysis.
- Authentication and role-based access control.
- Cloud deployment and monitoring integrations.

## Important Note

OpsPilot is a portfolio project and currently uses rule-based log analysis and incident detection. Suggested causes and actions are diagnostic hints, not verified root causes. It is not yet a replacement for production-grade monitoring platforms.

## Author

**Sudarsan B**

GitHub: [BathalaSudarsan](https://github.com/BathalaSudarsan)

Project: [OpsPilot](https://github.com/BathalaSudarsan/OpsPilot)
