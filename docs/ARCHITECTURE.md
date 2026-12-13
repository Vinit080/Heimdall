# Architecture

Original system used a React/Vite SPA with Zustand bearer tokens, TanStack Query and Socket.IO, Flask blueprints, SQLAlchemy, optional Redis/Celery, Kafka consumer, Cowrie, IMAP and a Windows sensor. Cases and threat events were independent. Vercel rewrites and Render were configured separately from Nginx and Compose.

Target the existing Flask factory with separate versioned blueprints and a single transaction per bounded batch. Keep production and demonstration databases separate. See the implementation tracker for actual coverage.
