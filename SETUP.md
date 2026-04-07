# Server Monitor - Setup Instructions

## Project Structure
```
lateral movement 1/
├── backend/
│   ├── main.py
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── package.json
│   ├── vite.config.js
│   ├── tailwind.config.js
│   ├── postcss.config.js
│   └── index.html
└── server.py (original file)
```

## Backend Setup

```bash
cd backend
pip install -r requirements.txt
uvicorn main:app --reload
```
- API: http://localhost:8000
- WebSocket: ws://localhost:8000/ws

## Frontend Setup

```bash
cd frontend
npm install
npm run dev
```
- URL: http://localhost:5173

## Features
- Dashboard with real-time metrics
- Live connections table with search/filter
- WebSocket-powered live logs
- Dark theme with neon accents
- Automatic reconnection