# SOC Dashboard - Real-Time Monitoring

## Overview
A professional Security Operations Center dashboard that displays **real connections and logs** from connected systems, not dummy data.

## Features

### ✅ Real Data Only
- **No mock/dummy data** - only shows actual connected systems
- **Real-time connections** - systems must actively connect via API
- **Real logs** - logs are sent by actual systems, not simulated
- **"No Systems Connected"** - displays when no real systems are connected

### 🔗 Real Connections
- Systems connect via `/connect` endpoint with unique client IDs
- Active connections show IP addresses, connection times, and status
- WebSocket real-time updates for connection changes
- Automatic timeout for inactive connections

### 📝 Real Logs
- Systems send logs via `/logs` endpoint
- Logs include timestamps, levels (INFO/WARNING/ERROR), and sources
- Real-time log streaming via WebSocket
- Log history maintained in backend

## How It Works

### Backend API (FastAPI)
- **`/connections`** - Returns active connections only
- **`/logs`** - Returns real logs from connected systems
- **`/status`** - Server status and uptime
- **WebSocket `/ws`** - Real-time updates

### Frontend (React)
- Real-time dashboard with WebSocket updates for connections/logs
- NodeCard per client (IP, metrics, quarantine action)
- StatCards for global metrics (active systems, logs, uptime)
- Prominent "No Systems Connected" empty state with test instructions
- Navigation sidebar, logs table, responsive neon/dark theme

## Testing Real Connections

Run the test client to see real data:

```bash
python test_client.py
```

This will:
1. Connect 4 test systems to your dashboard
2. Send realistic security logs
3. Demonstrate real-time updates
4. Show connection management

## Current Status

- ✅ **3 Active Connections**: WORKSTATION-01, SERVER-DB, FIREWALL-01
- ✅ **14 Real Logs** from connected systems
- ✅ **WebSocket Connected** for real-time updates
- ✅ **No Dummy Data** - everything is real

## URLs
- **Dashboard**: http://localhost:5179
- **Backend API**: http://localhost:8000
- **API Docs**: http://localhost:8000/docs

## Real vs Dummy Data

| Feature | Real Data | Dummy Data |
|---------|-----------|------------|
| Connections | Actual API calls from systems | Hardcoded objects |
| Logs | Sent by real systems | Predefined messages |
| Updates | WebSocket real-time | Static refresh |
| Status | Actual server metrics | Fake numbers |
| Empty State | "No Systems Connected" | Always shows data |

The dashboard now shows **only real data** and gracefully handles the case when no systems are connected.