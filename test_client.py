#!/usr/bin/env python3
"""
Test client for SOC Dashboard - demonstrates real connections and logging
"""
import requests
import time
import json
import threading
import sys

API_BASE = "http://localhost:8000"

def connect_client(client_id, ip="192.168.1.100"):
    """Connect a client to the SOC dashboard"""
    try:
        response = requests.post(f"{API_BASE}/connect", json={
            "client_id": client_id
        })
        if response.status_code == 200:
            print(f"✅ {client_id} connected successfully")
            return True
        else:
            print(f"❌ Failed to connect {client_id}: {response.text}")
            return False
    except Exception as e:
        print(f"❌ Connection error for {client_id}: {e}")
        return False

def send_log(client_id, message, level="INFO"):
    """Send a log message from a client"""
    try:
        response = requests.post(f"{API_BASE}/logs", json={
            "client_id": client_id,
            "message": message,
            "level": level
        })
        if response.status_code == 200:
            print(f"📝 {client_id}: {message}")
        else:
            print(f"❌ Failed to send log from {client_id}")
    except Exception as e:
        print(f"❌ Log error for {client_id}: {e}")

def heartbeat_loop(client_id):
    """Send periodic heartbeats to stay connected"""
    while True:
        try:
            response = requests.post(f"{API_BASE}/heartbeat", json={
                "client_id": client_id
            })
            time.sleep(5)  # Send heartbeat every 5 seconds
        except:
            break

def simulate_client_activity(client_id):
    """Simulate realistic client activity"""
    # Send initial connection log
    send_log(client_id, f"System {client_id} initialized and connected to SOC", "INFO")

    # Start heartbeat thread
    heartbeat_thread = threading.Thread(target=heartbeat_loop, args=(client_id,))
    heartbeat_thread.daemon = True
    heartbeat_thread.start()

    # Simulate various activities
    activities = [
        ("Security scan completed successfully", "INFO"),
        ("Firewall rules updated", "INFO"),
        ("User authentication successful", "INFO"),
        ("Disk space check: 85% used", "WARNING"),
        ("Antivirus scan detected 3 threats", "WARNING"),
        ("System update available", "INFO"),
        ("Backup completed successfully", "INFO"),
        ("Network connectivity test passed", "INFO"),
        ("CPU usage spike detected: 92%", "WARNING"),
        ("Memory usage: 78%", "INFO"),
    ]

    for i, (message, level) in enumerate(activities):
        time.sleep(3 + (i % 3))  # Random delay between 3-5 seconds
        send_log(client_id, message, level)

    # Keep alive for a while
    time.sleep(10)
    send_log(client_id, f"System {client_id} shutting down gracefully", "INFO")

def main():
    print("🚀 SOC Dashboard Test Client")
    print("This will simulate real systems connecting to your dashboard")
    print("=" * 50)

    # Test basic connectivity
    try:
        response = requests.get(f"{API_BASE}/status")
        if response.status_code == 200:
            print("✅ Backend API is responding")
        else:
            print("❌ Backend API not responding")
            return
    except:
        print("❌ Cannot connect to backend API")
        return

    # Create multiple test clients
    clients = ["WORKSTATION-01", "SERVER-DB", "FIREWALL-01", "LAPTOP-DEV"]

    threads = []
    for client_id in clients:
        if connect_client(client_id):
            thread = threading.Thread(target=simulate_client_activity, args=(client_id,))
            thread.daemon = True
            threads.append(thread)
            thread.start()
            time.sleep(1)  # Stagger client connections

    print(f"\n🎯 {len(threads)} clients connected and active")
    print("📊 Check your SOC dashboard at http://localhost:5179")
    print("🔄 Clients will send logs and stay connected for ~2 minutes")
    print("Press Ctrl+C to stop\n")

    try:
        # Keep main thread alive
        while True:
            time.sleep(1)
    except KeyboardInterrupt:
        print("\n👋 Shutting down test clients...")

        # Disconnect all clients
        for client_id in clients:
            try:
                requests.post(f"{API_BASE}/disconnect", json={"client_id": client_id})
                print(f"✅ {client_id} disconnected")
            except:
                pass

        print("✅ All test clients disconnected")
        print("🔄 Your dashboard should now show 'No Systems Connected'")

if __name__ == "__main__":
    main()