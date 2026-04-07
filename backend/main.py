import asyncio
import time
from datetime import datetime
from typing import List, Dict, Optional
from fastapi import FastAPI, WebSocket, WebSocketDisconnect, Request
from fastapi.middleware.cors import CORSMiddleware
import json

app = FastAPI(title="Server Monitor API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

start_time = time.time()
active_connections: List[Dict] = []
websockets: List[WebSocket] = []
logs: List[Dict] = []

INACTIVITY_TIMEOUT = 10

@app.get("/ping")
async def ping():
    return {"status": "ok", "message": "Server is running"}

def get_client_ip(request: Request) -> str:
    forwarded = request.headers.get("X-Forwarded-For")
    if forwarded:
        return forwarded.split(",")[0].strip()
    return request.client.host if request.client else "unknown"

def add_log(level: str, message: str, source: str = "API"):
    log_entry = {
        "id": int(time.time() * 1000) % 100000,
        "timestamp": datetime.now().isoformat(),
        "level": level,
        "message": message,
        "source": source
    }
    logs.insert(0, log_entry)
    if len(logs) > 500:
        logs[:] = logs[:500]

async def broadcast_updates():
    await broadcast_connections()
    await broadcast_logs()

async def broadcast_connections():
    disconnected = []
    for ws in websockets:
        try:
            await ws.send_json({
                "type": "connections_update",
                "connections": get_active_connections()
            })
        except:
            disconnected.append(ws)
    
    for ws in disconnected:
        websockets.remove(ws)

async def broadcast_logs():
    disconnected = []
    for ws in websockets:
        try:
            await ws.send_json({
                "type": "logs_update",
                "logs": logs[:100]
            })
        except:
            disconnected.append(ws)
    
    for ws in disconnected:
        websockets.remove(ws)

def get_active_connections():
    return [conn for conn in active_connections if conn["status"] == "active"]

def check_inactive_clients():
    current_time = time.time()
    inactive = []
    for conn in active_connections:
        if conn["status"] == "active" and (current_time - conn["last_seen"]) > INACTIVITY_TIMEOUT:
            conn["status"] = "inactive"
            add_log("WARNING", f"Client {conn['client_id']} marked inactive (timeout)", "Connection")
            inactive.append(conn["client_id"])
    return inactive

async def periodic_check():
    while True:
        check_inactive_clients()
        await broadcast_updates()
        await asyncio.sleep(1)

@app.on_event("startup")
async def startup_event():
    asyncio.create_task(periodic_check())

@app.post("/connect")
async def register_client(request: Request):
    body = await request.json()
    client_id = body.get("client_id")
    
    if not client_id:
        return {"success": False, "message": "client_id required"}, 400
    
    client_ip = get_client_ip(request)
    current_time = time.time()
    
    for conn in active_connections:
        if conn["client_id"] == client_id:
            conn["ip"] = client_ip
            conn["last_seen"] = current_time
            conn["status"] = "active"
            add_log("INFO", f"Client {client_id} reconnected from {client_ip}", "Connection")
            await broadcast_updates()
            return {"success": True, "message": "Client reconnected", "connection": conn}
    
    new_conn = {
        "client_id": client_id,
        "ip": client_ip,
        "connection_time": datetime.now().isoformat(),
        "last_seen": current_time,
        "status": "active"
    }
    active_connections.append(new_conn)
    add_log("INFO", f"Client {client_id} connected from {client_ip}", "Connection")
    await broadcast_updates()
    
    return {"success": True, "message": "Client connected", "connection": new_conn}

@app.post("/heartbeat")
async def heartbeat(request: Request):
    body = await request.json()
    client_id = body.get("client_id")
    
    if not client_id:
        return {"success": False, "message": "client_id required"}, 400
    
    current_time = time.time()
    
    for conn in active_connections:
        if conn["client_id"] == client_id:
            conn["last_seen"] = current_time
            if conn["status"] == "inactive":
                conn["status"] = "active"
                add_log("INFO", f"Client {client_id} reactivated via heartbeat", "Connection")
                await broadcast_updates()
            return {"success": True, "message": "Heartbeat received"}
    
    return {"success": False, "message": "Client not found"}, 404

@app.post("/disconnect")
async def disconnect_client(request: Request):
    body = await request.json()
    client_id = body.get("client_id")
    
    if not client_id:
        return {"success": False, "message": "client_id required"}, 400
    
    for conn in active_connections:
        if conn["client_id"] == client_id:
            conn["status"] = "inactive"
            add_log("INFO", f"Client {client_id} disconnected", "Connection")
            await broadcast_updates()
            return {"success": True, "message": "Client disconnected"}
    
    return {"success": False, "message": "Client not found"}, 404

@app.get("/connections")
async def get_connections():
    active = get_active_connections()
    return {
        "total": len(active),
        "connections": active
    }

@app.get("/status")
async def get_status():
    uptime = int(time.time() - start_time)
    hours = uptime // 3600
    minutes = (uptime % 3600) // 60
    seconds = uptime % 60
    active_count = len(get_active_connections())
    
    return {
        "status": "running",
        "uptime": f"{hours}h {minutes}m {seconds}s",
        "uptime_seconds": uptime,
        "active_connections": active_count,
        "total_connections": len(active_connections),
        "server_time": datetime.now().isoformat()
    }

@app.get("/logs")
async def get_logs(level: Optional[str] = None, limit: int = 200):
    result = logs.copy()
    
    if level:
        result = [l for l in result if l["level"] == level]
    
    return {
        "total": len(result),
        "logs": result[:limit]
    }

@app.post("/logs")
async def create_log(request: Request):
    body = await request.json()
    client_id = body.get("client_id")
    message = body.get("message")
    level = body.get("level", "INFO")
    
    if not client_id or not message:
        return {"success": False, "message": "client_id and message required"}, 400
    
    if level not in ["INFO", "WARNING", "ERROR"]:
        level = "INFO"
    
    add_log(level, message, client_id)
    await broadcast_logs()
    
    return {"success": True, "message": "Log recorded"}

@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    await websocket.accept()
    websockets.append(websocket)
    
    await websocket.send_json({
        "type": "connections_update",
        "connections": get_active_connections()
    })
    
    try:
        while True:
            data = await websocket.receive_text()
            try:
                msg = json.loads(data)
                if msg.get("type") == "ping":
                    await websocket.send_json({"type": "pong"})
            except:
                pass
    except WebSocketDisconnect:
        if websocket in websockets:
            websockets.remove(websocket)

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)