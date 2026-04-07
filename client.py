import requests
import time
import signal
import sys
import socket
import uuid
import os

SERVER_URL = os.environ.get("SERVER_URL", "http://10.39.40.234:8000")

client_id = f"client-{uuid.getnode()}-{uuid.uuid4().hex[:8]}"

def get_local_ip():
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(("8.8.8.8", 80))
        ip = s.getsockname()[0]
        s.close()
        return ip
    except:
        return "127.0.0.1"

def register_client():
    try:
        print(f"[{time.strftime('%H:%M:%S')}] Connecting to {SERVER_URL}...")
        response = requests.post(
            f"{SERVER_URL}/connect",
            json={"client_id": client_id},
            timeout=5
        )
        if response.status_code == 200:
            data = response.json()
            print(f"[{time.strftime('%H:%M:%S')}] Connected: {data.get('message')}")
            return True
        else:
            print(f"[{time.strftime('%H:%M:%S')}] Failed: {response.status_code}")
            return False
    except requests.exceptions.ConnectTimeout:
        print(f"[{time.strftime('%H:%M:%S')}] TIMEOUT connecting to server")
        return False
    except requests.exceptions.ConnectionError as e:
        print(f"[{time.strftime('%H:%M:%S')}] Cannot connect: {e}")
        return False
    except Exception as e:
        print(f"[{time.strftime('%H:%M:%S')}] Error: {e}")
        return False

def send_heartbeat():
    try:
        response = requests.post(
            f"{SERVER_URL}/heartbeat",
            json={"client_id": client_id},
            timeout=5
        )
        return response.status_code == 200
    except:
        return False

def send_log(message, level="INFO"):
    try:
        response = requests.post(
            f"{SERVER_URL}/logs",
            json={"client_id": client_id, "message": message, "level": level},
            timeout=5
        )
        return response.status_code == 200
    except:
        return False

def disconnect_client():
    try:
        response = requests.post(
            f"{SERVER_URL}/disconnect",
            json={"client_id": client_id},
            timeout=5
        )
        if response.status_code == 200:
            print(f"[{time.strftime('%H:%M:%S')}] Disconnected")
        return True
    except:
        return False

def signal_handler(sig, frame):
    print(f"\n[{time.strftime('%H:%M:%S')}] Shutting down...")
    disconnect_client()
    sys.exit(0)

def main():
    print(f"Client ID: {client_id}")
    print(f"Local IP: {get_local_ip()}")
    print(f"Server: {SERVER_URL}")
    print("-" * 40)
    
    signal.signal(signal.SIGINT, signal_handler)
    signal.signal(signal.SIGTERM, signal_handler)
    
    if not register_client():
        print("Failed to register. Exiting.")
        sys.exit(1)
    
    send_log(f"Client {client_id} initialized", "INFO")
    print(f"[{time.strftime('%H:%M:%S')}] Heartbeat every 3 seconds...")
    
    cycle = 0
    while True:
        time.sleep(3)
        cycle += 1
        if send_heartbeat():
            print(f"[{time.strftime('%H:%M:%S')}] Heartbeat OK")
        else:
            print(f"[{time.strftime('%H:%M:%S')}] Heartbeat failed - reconnecting...")
            if not register_client():
                print("Reconnection failed")
        
        if cycle % 2 == 0:
            send_log(f"Status check: OK", "INFO")

if __name__ == "__main__":
    main()