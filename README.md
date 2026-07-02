# Heimdall - Advanced Threat Intelligence Platform

Heimdall is an enterprise-grade, AI-powered Cyber Threat Intelligence Platform. It features a modern SOC (Security Operations Center) dashboard, live honeypot telemetry, MITRE ATT&CK integration, and AI-driven phishing analysis.

## Prerequisites

Before launching the application, ensure you have the following installed on your Windows machine:
1. **Python 3.10+**
2. **Node.js (v18+)**
3. **pnpm** (Install via `npm install -g pnpm`)

---

## 🚀 How to Launch the Application

You will need to open **two separate terminal windows** (or two tabs in VS Code/Powershell): one for the Python Backend and one for the React Frontend.

### Terminal 1: Start the Backend (Flask)

1. Navigate to the backend directory:
   ```powershell
   cd e:\ThreatNexus\backend
   ```
2. Activate the virtual environment:
   ```powershell
   .\venv\Scripts\activate
   ```
3. Run the Flask development server:
   ```powershell
   python run.py
   ```
   *The backend should now be running on `http://127.0.0.1:5000`*

### Terminal 2: Start the Frontend (Vite/React)

1. Navigate to the frontend directory:
   ```powershell
   cd e:\ThreatNexus\frontend
   ```
2. Start the Vite development server:
   ```powershell
   pnpm run dev
   ```
   *The frontend should now be running on `http://localhost:5173`*

---

## 🔑 Login Instructions

Once both servers are running, open your web browser and go to:
**http://localhost:5173**

You can either register a new account on the login page or use the default test account if you created one.

## Features Included
* **Phase 1**: JWT Authentication & RBAC
* **Phase 2**: Interactive SOC Dashboard
* **Phase 3**: Case & Ticket Management
* **Phase 4**: IOC Threat Feed
* **Phase 5**: MITRE ATT&CK Matrix Visualization
* **Phase 6**: CVE Database Integration
* **Phase 7**: AI Phishing Analysis Sandbox
* **Phase 8**: Global Honeypot Monitor
