import socket
import json
import threading
import time
from datetime import datetime
from collections import defaultdict

class AbnormalBehaviorDetector:
    def __init__(self):
        self.thresholds = {
            'cpu_usage': 90.0,
            'memory_usage': 90.0,
            'disk_usage': 95.0,
            'network_connections': 100,
            'failed_logins': 5,
            'process_count': 200
        }
        self.alert_history = []

    def analyze_data(self, data):
        alerts = []
        timestamp = datetime.now().isoformat()
        
        if 'cpu_usage' in data and data['cpu_usage'] > self.thresholds['cpu_usage']:
            alerts.append({
                'type': 'HIGH_CPU',
                'severity': 'warning',
                'value': data['cpu_usage'],
                'threshold': self.thresholds['cpu_usage'],
                'timestamp': timestamp
            })
        
        if 'memory_usage' in data and data['memory_usage'] > self.thresholds['memory_usage']:
            alerts.append({
                'type': 'HIGH_MEMORY',
                'severity': 'warning',
                'value': data['memory_usage'],
                'threshold': self.thresholds['memory_usage'],
                'timestamp': timestamp
            })
        
        if 'disk_usage' in data and data['disk_usage'] > self.thresholds['disk_usage']:
            alerts.append({
                'type': 'HIGH_DISK',
                'severity': 'critical',
                'value': data['disk_usage'],
                'threshold': self.thresholds['disk_usage'],
                'timestamp': timestamp
            })
        
        if 'network_connections' in data and data['network_connections'] > self.thresholds['network_connections']:
            alerts.append({
                'type': 'MANY_CONNECTIONS',
                'severity': 'warning',
                'value': data['network_connections'],
                'threshold': self.thresholds['network_connections'],
                'timestamp': timestamp
            })
        
        if 'failed_logins' in data and data['failed_logins'] > self.thresholds['failed_logins']:
            alerts.append({
                'type': 'FAILED_LOGINS',
                'severity': 'critical',
                'value': data['failed_logins'],
                'threshold': self.thresholds['failed_logins'],
                'timestamp': timestamp
            })
        
        if 'process_count' in data and data['process_count'] > self.thresholds['process_count']:
            alerts.append({
                'type': 'HIGH_PROCESS_COUNT',
                'severity': 'warning',
                'value': data['process_count'],
                'threshold': self.thresholds['process_count'],
                'timestamp': timestamp
            })
        
        if 'suspicious_processes' in data:
            for proc in data['suspicious_processes']:
                alerts.append({
                    'type': 'SUSPICIOUS_PROCESS',
                    'severity': 'critical',
                    'process': proc,
                    'timestamp': timestamp
                })
        
        return alerts

class MonitoringServer:
    def __init__(self, host='0.0.0.0', port=5000):
        self.host = host
        self.port = port
        self.detector = AbnormalBehaviorDetector()
        self.clients = defaultdict(list)
        self.blocked_clients = {}
        self.running = False
        self.lock = threading.Lock()
        
    def start(self):
        self.server_socket = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
        self.server_socket.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
        self.server_socket.bind((self.host, self.port))
        self.server_socket.listen(5)
        self.running = True
        
        print(f"[SERVER] Monitoring server started on {self.host}:{self.port}")
        print("[SERVER] Waiting for connections...")
        
        while self.running:
            try:
                self.server_socket.settimeout(1.0)
                try:
                    client_socket, address = self.server_socket.accept()
                    print(f"[SERVER] Client connected: {address}")
                    
                    with self.lock:
                        if address[0] in self.blocked_clients:
                            print(f"[CONTAINMENT] Blocked client attempted connection: {address[0]}")
                            client_socket.send(json.dumps({'action': 'CONTAIN', 'block': True}).encode('utf-8'))
                            client_socket.close()
                            continue
                    
                    thread = threading.Thread(target=self.handle_client, args=(client_socket, address))
                    thread.daemon = True
                    thread.start()
                except socket.timeout:
                    continue
            except Exception as e:
                if self.running:
                    print(f"[SERVER] Error: {e}")
                    
    def handle_client(self, client_socket, address):
        buffer = ""
        while self.running:
            try:
                data = client_socket.recv(4096)
                if not data:
                    break
                    
                buffer += data.decode('utf-8')
                
                while '\n' in buffer:
                    message, buffer = buffer.split('\n', 1)
                    if message.strip():
                        self.process_message(client_socket, address, message.strip())
                        
            except Exception as e:
                print(f"[SERVER] Error handling client {address}: {e}")
                break
                
        print(f"[SERVER] Client disconnected: {address}")
        client_socket.close()
        
    def contain_client(self, client_id, client_ip, reason):
        with self.lock:
            if client_id not in self.blocked_clients:
                self.blocked_clients[client_id] = {
                    'ip': client_ip,
                    'reason': reason,
                    'blocked_at': datetime.now().isoformat()
                }
                print(f"\n{'='*50}")
                print(f"[CONTAINMENT] CLIENT CONTAINED - HIGH LEVEL ALERT")
                print(f"{'='*50}")
                print(f"[CONTAINMENT] Client ID: {client_id}")
                print(f"[CONTAINMENT] IP Address: {client_ip}")
                print(f"[CONTAINMENT] Reason: {reason}")
                print(f"[CONTAINMENT] Time: {datetime.now().isoformat()}")
                print(f"[CONTAINMENT] Action: Network access BLOCKED")
                print(f"{'='*50}\n")
                return True
        return False
        
    def process_message(self, client_socket, address, message):
        try:
            data = json.loads(message)
            client_id = data.get('client_id', str(address))
            client_ip = address[0]
            
            with self.lock:
                if client_id in self.blocked_clients or client_ip in self.blocked_clients:
                    response = json.dumps({'action': 'CONTAIN', 'block': True, 'reason': 'Suspicious activity detected'})
                    client_socket.send((response + '\n').encode('utf-8'))
                    return
            
            self.clients[client_id].append({
                'data': data,
                'timestamp': datetime.now()
            })
            
            alerts = self.detector.analyze_data(data)
            
            critical_alerts = [a for a in alerts if a['severity'] == 'critical']
            
            if critical_alerts:
                reason = f"Critical alerts: {', '.join([a['type'] for a in critical_alerts])}"
                self.contain_client(client_id, client_ip, reason)
                
                print(f"\n[ALERT] Abnormal behavior detected from {client_id}")
                for alert in alerts:
                    severity_marker = "🔴 CRITICAL" if alert['severity'] == 'critical' else "🟡 WARNING"
                    print(f"  {severity_marker} - {alert['type']}: {alert.get('value', alert.get('process', 'N/A'))}")
                    self.detector.alert_history.append(alert)
                
                response = json.dumps({
                    'action': 'CONTAIN',
                    'block': True,
                    'reason': reason,
                    'alerts': alerts
                })
                client_socket.send((response + '\n').encode('utf-8'))
                
            elif alerts:
                print(f"\n[ALERT] Warning detected from {client_id}")
                for alert in alerts:
                    print(f"  🟡 {alert['type']}: {alert.get('value', alert.get('process', 'N/A'))} (Severity: {alert['severity']})")
                    self.detector.alert_history.append(alert)
                
                response = json.dumps({'status': 'ok', 'alerts': alerts, 'action': 'WARN'})
                client_socket.send((response + '\n').encode('utf-8'))
            else:
                print(f"[SERVER] Data received from {client_id}: CPU={data.get('cpu_usage', 'N/A')}%, Memory={data.get('memory_usage', 'N/A')}%")
                response = json.dumps({'status': 'ok'})
                client_socket.send((response + '\n').encode('utf-8'))
                
        except json.JSONDecodeError:
            print(f"[SERVER] Invalid JSON from {address}: {message}")
        except Exception as e:
            print(f"[SERVER] Error processing message: {e}")
            
    def list_blocked(self):
        print("\n" + "="*50)
        print("BLOCKED CLIENTS")
        print("="*50)
        with self.lock:
            if not self.blocked_clients:
                print("No blocked clients")
            else:
                for cid, info in self.blocked_clients.items():
                    print(f"Client ID: {cid}")
                    print(f"  IP: {info['ip']}")
                    print(f"  Reason: {info['reason']}")
                    print(f"  Blocked at: {info['blocked_at']}")
                    print("-"*30)
        print("="*50 + "\n")
            
    def unblock_client(self, client_id):
        with self.lock:
            if client_id in self.blocked_clients:
                del self.blocked_clients[client_id]
                print(f"[SERVER] Client {client_id} has been unblocked")
                return True
        return False
            
    def stop(self):
        self.running = False
        self.server_socket.close()
        print("[SERVER] Server stopped")

if __name__ == "__main__":
    server = MonitoringServer(host='0.0.0.0', port=5000)
    try:
        server.start()
    except KeyboardInterrupt:
        print("\n[SERVER] Shutting down...")
        server.stop()
