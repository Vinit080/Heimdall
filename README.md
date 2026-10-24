<div align="center">
  <img src="./docs/assets/trace.svg" alt="Animated Shield Trace" />

  <h1>🛡️ Heimdall</h1>
  <p><strong>Decentralized Active Defense & Threat Intelligence Platform</strong></p>

  <p>
    <a href="https://reactjs.org/"><img src="https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB" alt="React"></a>
    <a href="https://vitejs.dev/"><img src="https://img.shields.io/badge/Vite-B73BFE?style=for-the-badge&logo=vite&logoColor=FFD62E" alt="Vite"></a>
    <a href="https://flask.palletsprojects.com/"><img src="https://img.shields.io/badge/Flask-000000?style=for-the-badge&logo=flask&logoColor=white" alt="Flask"></a>
    <a href="https://redis.io/"><img src="https://img.shields.io/badge/Redis-DC382D?style=for-the-badge&logo=redis&logoColor=white" alt="Redis"></a>
    <a href="https://www.docker.com/"><img src="https://img.shields.io/badge/Docker-2CA5E0?style=for-the-badge&logo=docker&logoColor=white" alt="Docker"></a>
    <a href="https://threejs.org/"><img src="https://img.shields.io/badge/WebGL-000000?style=for-the-badge&logo=webgl&logoColor=white" alt="WebGL"></a>
  </p>

  <p>
    <i>A next-generation, zero-dependency cybersecurity platform featuring custom static analysis, infinite tarpits, and peer-to-peer threat gossip.</i>
  </p>
</div>

<br />

## 🌟 Executive Overview

Heimdall is engineered to move beyond passive logging. It is a fully independent, active-defense SOC platform. By eliminating reliance on third-party APIs (like VirusTotal), Heimdall guarantees data privacy and autonomy. It traps attackers in infinite loops, mathematically scores malware payloads, and seamlessly shares Indicators of Compromise (IoCs) across a global Peer-to-Peer (P2P) decentralized network.

---

## ⚡ Next-Generation Features

### 🕸️ Active Defense (The Infinite Tarpit)
Attackers scanning your infrastructure are instantly caught in Heimdall's TCP Tarpit. The server accepts their connection and responds at an excruciating **1 byte every 10 seconds**, permanently freezing automated botnets, vulnerability scanners, and crawlers while wasting the attacker's resources.

### 🧠 In-House Static Analysis Engine
Zero third-party APIs. When a suspicious binary is uploaded, Heimdall mathematically calculates its **Shannon Entropy** to detect packing/encryption, extracts hidden ASCII strings, and runs them against a heuristic scoring matrix to instantly classify the threat level.

### 🌐 Peer-to-Peer (P2P) Threat Intelligence Gossip
Heimdall nodes communicate with each other. If a node in London detects a novel malware hash or attacker IP, it instantly gossips that IoC to nodes in Tokyo and New York, creating a decentralized, community-driven threat feed.

### 🗺️ 3D Cyber Warfare Map (WebGL)
A mesmerizing, interactive 3D globe powered by `react-globe.gl` and `Three.js` visualizes the decentralized P2P network in real-time, mapping incoming attacks and threat data across the planet.

### 🍯 Canary Tokens (Honey-Tokens)
Generate highly-trackable, fake credentials (like fake AWS keys or URLs). If an attacker finds the credential and attempts to use it, Heimdall instantly flags their IP and logs a Critical threat.

### 🔑 Enterprise API Key Management & Discord Alerts
Provides secure, rate-limited, and cryptographically hashed API Keys for external developers to consume your threat intelligence. Heimdall also pushes rich real-time Webhook alerts to **Discord / Slack** when Critical threats are detected.

---

## 🚀 Quick Start (Enterprise Docker Deployment)

Heimdall is fully containerized for production environments. The entire stack (React, Nginx, Flask, Gunicorn, PostgreSQL, Redis, Kafka, and Cowrie) is orchestrated via Docker Compose.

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
   docker-compose up --build -d
   ```

3. Access the SOC Dashboard:
   - **Frontend UI**: `http://localhost`
   - **Backend API**: `http://localhost:5000/api`
   - **Tarpit Trap**: `http://localhost:8080` (Warning: Testing this will freeze your terminal!)

---

## 🏗️ Architecture

Heimdall utilizes a highly scalable **Decentralized Microservice** pattern.

*   **Frontend**: React 18, Vite, TailwindCSS, `shadcn/ui`, `react-globe.gl`, `React Flow`.
*   **Backend**: Python, Flask (Blueprints), SQLAlchemy, Gunicorn.
*   **Database**: PostgreSQL 15 (Live Threat Feed & API Keys).
*   **Async Layer**: Celery Distributed Task Queue backed by a Redis Message Broker.
*   **Event Bus**: Apache Kafka for massive event streaming.
*   **Deployment**: Multi-stage Docker builds.

---

<div align="center">
  <p>Engineered for the modern SOC.</p>
  <img src="./docs/assets/trace.svg" alt="Bottom Cyber Trace" width="400" />
</div>
