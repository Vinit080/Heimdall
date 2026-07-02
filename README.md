<div align="center">
  <img src="./docs/assets/trace.svg" alt="Animated Shield Trace" />

  <h1>🛡️ Heimdall</h1>
  <p><strong>Enterprise-Grade Cyber Threat Intelligence & SOC Platform</strong></p>

  <p>
    <a href="https://reactjs.org/"><img src="https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB" alt="React"></a>
    <a href="https://vitejs.dev/"><img src="https://img.shields.io/badge/Vite-B73BFE?style=for-the-badge&logo=vite&logoColor=FFD62E" alt="Vite"></a>
    <a href="https://flask.palletsprojects.com/"><img src="https://img.shields.io/badge/Flask-000000?style=for-the-badge&logo=flask&logoColor=white" alt="Flask"></a>
    <a href="https://redis.io/"><img src="https://img.shields.io/badge/Redis-DC382D?style=for-the-badge&logo=redis&logoColor=white" alt="Redis"></a>
    <a href="https://www.docker.com/"><img src="https://img.shields.io/badge/Docker-2CA5E0?style=for-the-badge&logo=docker&logoColor=white" alt="Docker"></a>
  </p>

  <p>
    <i>An AI-powered command center designed to aggregate, analyze, and visualize global threat telemetry in real-time.</i>
  </p>
</div>

<br />

## 🌟 Executive Overview

Heimdall is engineered to simulate the capabilities of a modern Security Operations Center (SOC). It addresses critical industry challenges—such as **Alert Fatigue**, **Data Siloing**, and **Manual Phishing Triage**—by centralizing threat telemetry, applying asynchronous AI heuristics, and mapping adversary behavior to standardized frameworks like MITRE ATT&CK.

![Heimdall Architecture](https://readme-typing-svg.herokuapp.com?font=Fira+Code&weight=500&size=22&duration=3000&pause=1000&color=3B82F6&center=true&vCenter=true&width=800&lines=Distributed+Asynchronous+Architecture;Redis+%2B+Celery+Background+Workers;STIX+2.1+Enterprise+Integrations;React+Query+State+Management)

---

## ⚡ Core Features

- 🧠 **AI Phishing Sandbox**: Asynchronous heuristic engine (powered by Celery & Redis) to evaluate suspicious emails.
- 🌍 **Global Honeypot Monitor**: Real-time visualization of simulated attacks using live polling.
- 🛡️ **MITRE ATT&CK Mapping**: Interactive matrix tracking adversary tactics, techniques, and procedures (TTPs).
- 📊 **CVE Database Cache**: High-performance threat intel feeds cached via Redis for `<10ms` response times.
- 📡 **STIX 2.1 Export API**: Seamlessly export Indicators of Compromise (IOCs) to enterprise SIEMs/Firewalls.
- 🔒 **Security Hardened**: Stateless JWT auth, RBAC, and rate-limiting (`Flask-Limiter`) preventing DDoS/Brute-force.

---

## 🚀 Quick Start (Enterprise Docker Deployment)

Heimdall is fully containerized for production environments. The entire stack (React, Nginx, Flask, Gunicorn, Redis, Celery) is orchestrated via Docker Compose.

### Prerequisites
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) (Ensure the Docker daemon is running)

### Spin Up the Stack

1. Clone the repository:
   ```bash
   git clone https://github.com/Vinit080/Heimdall.git
   cd Heimdall
   ```

2. Build and launch the containers in detached mode:
   ```bash
   docker compose up --build -d
   ```

3. Access the SOC Dashboard:
   - **Frontend UI**: `http://localhost`
   - **Backend API**: `http://localhost:5000/api`

---

## 🛠️ Local Development Setup

If you prefer to run the components independently without Docker, follow these steps. You will need two separate terminal windows.

### Terminal 1: Backend (Flask & Celery)
Requires Python 3.10+ and a local Redis instance running on port 6379.
```bash
cd backend
python -m venv venv
.\venv\Scripts\activate   # (Windows)
pip install -r requirements.txt
python run.py
```

### Terminal 2: Frontend (Vite & React)
Requires Node.js v18+ and pnpm.
```bash
cd frontend
pnpm install
pnpm run dev
```
Navigate to `http://localhost:5173`.

---

## 🏗️ Architecture

Heimdall utilizes a **Modular Monolith** pattern to balance development velocity with enterprise scalability.

*   **Frontend**: React 18, Vite, TailwindCSS, `shadcn/ui`, TanStack React Query.
*   **Backend**: Python, Flask (Blueprints), SQLAlchemy (SQLite).
*   **Async Layer**: Celery Distributed Task Queue backed by a Redis Message Broker.
*   **Deployment**: Multi-stage Docker builds served behind an Nginx reverse proxy.
*   **CI/CD**: GitHub Actions pipeline enforcing automated `pytest` and Vite builds on every push.

---

<div align="center">
  <p>Engineered for the modern SOC.</p>
  <img src="./docs/assets/trace.svg" alt="Bottom Cyber Trace" width="400" />
</div>
