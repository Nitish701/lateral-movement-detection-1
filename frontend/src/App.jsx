import { useState, useEffect, useMemo } from 'react'
import axios from 'axios'
import { Users, Activity, Wifi, WifiOff, RefreshCw, AlertTriangle, FileText, Server, Shield, Terminal, Bell, Eye, Lock, Cpu, Zap, Crosshair, Globe } from 'lucide-react'

const API_BASE = (() => {
  const protocol = window.location.protocol
  const host = window.location.hostname
  return `${protocol}//${host}:8000`
})()

const WS_URL = (() => {
  const protocol = window.location.protocol === 'https:' ? 'wss' : 'ws'
  const host = window.location.hostname
  return `${protocol}://${host}:8000/ws`
})()

const SECTIONS = {
  OVERVIEW: 'OVERVIEW',
  LIVE: 'LIVE FEED',
  CONNECTIONS: 'NODES',
  THREATS: 'THREATS'
}

function App() {
  const [status, setStatus] = useState(null)
  const [connections, setConnections] = useState([])
  const [logs, setLogs] = useState([])
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(true)
  const [wsConnected, setWsConnected] = useState(false)
  const [selectedSection, setSelectedSection] = useState(SECTIONS.OVERVIEW)
  const [activeLogLevel, setActiveLogLevel] = useState('all')
  const [activeLogSource, setActiveLogSource] = useState('all')
  const [scanLine, setScanLine] = useState(0)

  const activeConnectionsCount = useMemo(() => {
    return connections.filter((connection) => connection.status === 'active').length
  }, [connections])

  const filteredLogs = useMemo(() => {
    return logs.filter((log) => {
      const level = (log.level || 'INFO').toUpperCase()
      const source = (log.source || 'unknown')
      const matchesLevel = activeLogLevel === 'all' || activeLogLevel === level
      const matchesSource = activeLogSource === 'all' || activeLogSource === source
      return matchesLevel && matchesSource
    })
  }, [logs, activeLogLevel, activeLogSource])

  const logCounts = useMemo(() => {
    return logs.reduce(
      (acc, log) => {
        const level = (log.level || 'INFO').toUpperCase()
        if (level === 'ERROR') acc.error += 1
        else if (level === 'WARNING') acc.warning += 1
        else acc.info += 1
        return acc
      },
      { info: 0, warning: 0, error: 0 }
    )
  }, [logs])

  const alerts = useMemo(() => {
    return logs.filter((log) => {
      const level = (log.level || 'INFO').toUpperCase()
      return level === 'ERROR' || level === 'WARNING'
    })
  }, [logs])

  const latestLogTime = useMemo(() => {
    if (!logs.length) return ''
    const latest = logs.reduce((prev, current) => (new Date(current.timestamp) > new Date(prev.timestamp) ? current : prev), logs[0])
    return latest.timestamp
  }, [logs])

  const uniqueLogSources = useMemo(() => {
    return Array.from(new Set(logs.map((log) => log.source || 'unknown')))
  }, [logs])

  useEffect(() => {
    let socket = null
    let reconnectTimer = null

    const fetchData = async () => {
      try {
        const [statusRes, connectionsRes, logsRes] = await Promise.all([
          axios.get(`${API_BASE}/status`),
          axios.get(`${API_BASE}/connections`),
          axios.get(`${API_BASE}/logs?limit=200`),
        ])

        setStatus(statusRes.data)
        setConnections(connectionsRes.data.connections || [])
        setLogs(logsRes.data.logs || [])
        setError(null)
      } catch (err) {
        setError('Unable to load backend data. Please start the API server.')
      } finally {
        setLoading(false)
      }
    }

    const connectSocket = () => {
      socket = new WebSocket(WS_URL)

      socket.onopen = () => {
        setWsConnected(true)
      }

      socket.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data)
          if (data.type === 'connections_update') {
            setConnections(data.connections || [])
          }
          if (data.type === 'logs_update') {
            setLogs(data.logs || [])
          }
        } catch (err) {
          console.error('WebSocket parse error', err)
        }
      }

      socket.onclose = () => {
        setWsConnected(false)
        reconnectTimer = window.setTimeout(() => connectSocket(), 3000)
      }

      socket.onerror = () => {
        setWsConnected(false)
      }
    }

    fetchData()
    connectSocket()

    const interval = window.setInterval(fetchData, 5000)

    return () => {
      if (socket) socket.close()
      if (reconnectTimer) window.clearTimeout(reconnectTimer)
      clearInterval(interval)
    }
  }, [])

  useEffect(() => {
    const timer = setInterval(() => {
      setScanLine(prev => (prev + 1) % 100)
    }, 100)
    return () => clearInterval(timer)
  }, [])

  const formatTime = (timestamp) => {
    if (!timestamp) return ''
    const date = new Date(timestamp)
    return date.toLocaleString()
  }

  const formatRelativeTime = (timestamp) => {
    if (!timestamp) return ''
    const date = new Date(timestamp)
    const now = new Date()
    const diff = Math.floor((now - date) / 1000)
    if (diff < 60) return `${diff}s ago`
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`
    return `${Math.floor(diff / 3600)}h ago`
  }

  const refreshNow = async () => {
    setLoading(true)
    setError(null)
    try {
      const [statusRes, connectionsRes, logsRes] = await Promise.all([
        axios.get(`${API_BASE}/status`),
        axios.get(`${API_BASE}/connections`),
        axios.get(`${API_BASE}/logs?limit=200`),
      ])

      setStatus(statusRes.data)
      setConnections(connectionsRes.data.connections || [])
      setLogs(logsRes.data.logs || [])
    } catch (err) {
      setError('Unable to refresh data from backend.')
    } finally {
      setLoading(false)
    }
  }

  const renderSidebar = () => (
    <aside style={{ display: 'grid', gap: 20 }}>
      <div style={{ borderRadius: 16, border: '1px solid rgba(0,255,136,0.15)', background: 'linear-gradient(180deg, rgba(0,255,136,0.05) 0%, rgba(0,0,0,0) 100%)', padding: 20, position: 'relative', overflow: 'hidden' }}>
        <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 2, background: 'linear-gradient(90deg, transparent, #00ff88, transparent)' }} />
        <div style={{ fontSize: 11, letterSpacing: 3, textTransform: 'uppercase', color: '#00ff88', marginBottom: 16, fontFamily: 'Rajdhani, sans-serif' }}>Mission Control</div>
        <div style={{ display: 'grid', gap: 8 }}>
          {Object.values(SECTIONS).map((section) => (
            <button
              key={section}
              onClick={() => setSelectedSection(section)}
              style={{
                width: '100%',
                textAlign: 'left',
                padding: '14px 16px',
                borderRadius: 12,
                border: `1px solid ${selectedSection === section ? 'rgba(0,255,136,0.4)' : 'rgba(255,255,255,0.06)'}`,
                background: selectedSection === section ? 'rgba(0,255,136,0.12)' : 'rgba(255,255,255,0.02)',
                color: selectedSection === section ? '#00ff88' : '#8892a0',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                fontFamily: 'Rajdhani, sans-serif',
                fontSize: 14,
                fontWeight: 600,
                letterSpacing: 1,
                transition: 'all 0.2s ease'
              }}
            >
              {section === SECTIONS.OVERVIEW && <Activity style={{ width: 18, height: 18 }} />}
              {section === SECTIONS.LIVE && <Zap style={{ width: 18, height: 18 }} />}
              {section === SECTIONS.CONNECTIONS && <Terminal style={{ width: 18, height: 18 }} />}
              {section === SECTIONS.THREATS && <Shield style={{ width: 18, height: 18 }} />}
              {section}
            </button>
          ))}
        </div>
      </div>

      <div style={{ borderRadius: 16, border: '1px solid rgba(0,255,136,0.15)', background: 'rgba(0,0,0,0.3)', padding: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
          <div style={{ padding: 8, borderRadius: 10, background: 'rgba(0,255,136,0.1)', border: '1px solid rgba(0,255,136,0.2)' }}>
            <Crosshair style={{ width: 20, height: 20, color: '#00ff88' }} />
          </div>
          <div>
            <div style={{ fontSize: 11, letterSpacing: 2, textTransform: 'uppercase', color: '#6b7280', fontFamily: 'Rajdhani, sans-serif' }}>Active Nodes</div>
            <div style={{ fontSize: 28, fontWeight: 700, color: '#00ff88', fontFamily: 'Oxanium, sans-serif' }}>{activeConnectionsCount}</div>
          </div>
        </div>
        <div style={{ fontSize: 11, color: '#6b7280', borderTop: '1px solid rgba(255,255,255,0.06)', paddingTop: 12 }}>
          <span style={{ color: '#00ff88' }}>●</span> {connections.length} total discovered
        </div>
        {connections.length > 0 ? (
          <div style={{ display: 'grid', gap: 8, marginTop: 12 }}>
            {connections.slice(0, 4).map((connection) => (
              <div key={connection.client_id} style={{ padding: 12, borderRadius: 10, background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.04)' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ fontWeight: 600, fontSize: 13, color: '#e0e0e0', fontFamily: 'JetBrains Mono, monospace' }}>{connection.client_id?.slice(0, 20)}</div>
                  <div style={{ width: 8, height: 8, borderRadius: '50%', background: connection.status === 'active' ? '#00ff88' : '#ef4444', boxShadow: connection.status === 'active' ? '0 0 8px #00ff88' : '0 0 8px #ef4444' }} />
                </div>
                <div style={{ fontSize: 11, color: '#6b7280', marginTop: 4 }}>{connection.ip}</div>
              </div>
            ))}
          </div>
        ) : (
          <div style={{ textAlign: 'center', padding: 20, color: '#4b5563', fontSize: 12 }}>
            <Terminal style={{ width: 24, height: 24, margin: '0 auto 8px', opacity: 0.5 }} />
            <div>No nodes discovered</div>
          </div>
        )}
      </div>

      <div style={{ borderRadius: 16, border: '1px solid rgba(0,255,136,0.15)', background: 'rgba(0,0,0,0.3)', padding: 20 }}>
        <div style={{ fontSize: 11, letterSpacing: 2, textTransform: 'uppercase', color: '#6b7280', marginBottom: 12, fontFamily: 'Rajdhani, sans-serif' }}>System Status</div>
        <div style={{ display: 'grid', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#9ca3af', fontSize: 13 }}>
              <Wifi style={{ width: 14, height: 14 }} /> Stream
            </div>
            <div style={{ color: wsConnected ? '#00ff88' : '#ef4444', fontSize: 12, fontWeight: 600 }}>{wsConnected ? 'ONLINE' : 'OFFLINE'}</div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#9ca3af', fontSize: 13 }}>
              <Cpu style={{ width: 14, height: 14 }} /> Uptime
            </div>
            <div style={{ color: '#e0e0e0', fontSize: 12, fontFamily: 'JetBrains Mono, monospace' }}>{status?.uptime || '0h 0m 0s'}</div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#9ca3af', fontSize: 13 }}>
              <Globe style={{ width: 14, height: 14 }} /> Server Time
            </div>
            <div style={{ color: '#e0e0e0', fontSize: 12, fontFamily: 'JetBrains Mono, monospace' }}>{status?.server_time?.split('T')[1]?.split('.')[0] || '--:--:--'}</div>
          </div>
        </div>
      </div>
    </aside>
  )

  const renderOverview = () => (
    <div style={{ display: 'grid', gap: 20 }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 16 }}>
        <div style={{ borderRadius: 16, border: '1px solid rgba(0,255,136,0.15)', background: 'linear-gradient(135deg, rgba(0,255,136,0.08) 0%, rgba(0,0,0,0) 100%)', padding: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
            <div style={{ padding: 10, borderRadius: 12, background: 'rgba(0,255,136,0.15)', border: '1px solid rgba(0,255,136,0.3)' }}>
              <Activity style={{ width: 22, height: 22, color: '#00ff88' }} />
            </div>
            <div>
              <div style={{ fontSize: 11, letterSpacing: 2, textTransform: 'uppercase', color: '#6b7280', fontFamily: 'Rajdhani, sans-serif' }}>Event Stream</div>
              <div style={{ fontSize: 26, fontWeight: 700, color: '#00ff88', fontFamily: 'Oxanium, sans-serif' }}>{logs.length}</div>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 16, fontSize: 12 }}>
            <div><span style={{ color: '#00ff88' }}>●</span> {logCounts.info} info</div>
            <div><span style={{ color: '#fbbf24' }}>●</span> {logCounts.warning} warn</div>
            <div><span style={{ color: '#ef4444' }}>●</span> {logCounts.error} error</div>
          </div>
        </div>

        <div style={{ borderRadius: 16, border: '1px solid rgba(59,130,246,0.15)', background: 'linear-gradient(135deg, rgba(59,130,246,0.08) 0%, rgba(0,0,0,0) 100%)', padding: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
            <div style={{ padding: 10, borderRadius: 12, background: 'rgba(59,130,246,0.15)', border: '1px solid rgba(59,130,246,0.3)' }}>
              <Server style={{ width: 22, height: 22, color: '#3b82f6' }} />
            </div>
            <div>
              <div style={{ fontSize: 11, letterSpacing: 2, textTransform: 'uppercase', color: '#6b7280', fontFamily: 'Rajdhani, sans-serif' }}>API Status</div>
              <div style={{ fontSize: 18, fontWeight: 700, color: '#3b82f6', fontFamily: 'Oxanium, sans-serif' }}>OPERATIONAL</div>
            </div>
          </div>
          <div style={{ color: '#9ca3af', fontSize: 12 }}>
            <div>Active: <strong style={{ color: '#3b82f6' }}>{status?.active_connections || 0}</strong> nodes</div>
            <div>Total: <strong style={{ color: '#e0e0e0' }}>{status?.total_connections || 0}</strong> discovered</div>
          </div>
        </div>

        <div style={{ borderRadius: 16, border: '1px solid rgba(239,68,68,0.15)', background: 'linear-gradient(135deg, rgba(239,68,68,0.08) 0%, rgba(0,0,0,0) 100%)', padding: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
            <div style={{ padding: 10, borderRadius: 12, background: 'rgba(239,68,68,0.15)', border: '1px solid rgba(239,68,68,0.3)' }}>
              <AlertTriangle style={{ width: 22, height: 22, color: '#ef4444' }} />
            </div>
            <div>
              <div style={{ fontSize: 11, letterSpacing: 2, textTransform: 'uppercase', color: '#6b7280', fontFamily: 'Rajdhani, sans-serif' }}>Threat Level</div>
              <div style={{ fontSize: 18, fontWeight: 700, color: alerts.length > 0 ? '#ef4444' : '#00ff88', fontFamily: 'Oxanium, sans-serif' }}>{alerts.length > 0 ? 'ELEVATED' : 'CLEAR'}</div>
            </div>
          </div>
          <div style={{ color: '#9ca3af', fontSize: 12 }}>
            {alerts.length > 0 ? (
              <div style={{ color: '#ef4444' }}>⚠ {alerts.length} active alerts</div>
            ) : (
              <div style={{ color: '#00ff88' }}>✓ No active threats</div>
            )}
          </div>
        </div>

        <div style={{ borderRadius: 16, border: '1px solid rgba(168,85,247,0.15)', background: 'linear-gradient(135deg, rgba(168,85,247,0.08) 0%, rgba(0,0,0,0) 100%)', padding: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
            <div style={{ padding: 10, borderRadius: 12, background: 'rgba(168,85,247,0.15)', border: '1px solid rgba(168,85,247,0.3)' }}>
              <Globe style={{ width: 22, height: 22, color: '#a855f7' }} />
            </div>
            <div>
              <div style={{ fontSize: 11, letterSpacing: 2, textTransform: 'uppercase', color: '#6b7280', fontFamily: 'Rajdhani, sans-serif' }}>Sources</div>
              <div style={{ fontSize: 26, fontWeight: 700, color: '#a855f7', fontFamily: 'Oxanium, sans-serif' }}>{uniqueLogSources.length}</div>
            </div>
          </div>
          <div style={{ color: '#9ca3af', fontSize: 12 }}>
            Connected endpoints
          </div>
        </div>
      </div>

      <div style={{ borderRadius: 16, border: '1px solid rgba(0,255,136,0.15)', background: 'rgba(0,0,0,0.3)', padding: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 12 }}>
          <div>
            <div style={{ fontSize: 11, letterSpacing: 2, textTransform: 'uppercase', color: '#6b7280', fontFamily: 'Rajdhani, sans-serif' }}>Recent Activity</div>
            <div style={{ fontSize: 18, fontWeight: 700, color: '#e0e0e0', fontFamily: 'Oxanium, sans-serif' }}>Live Event Feed</div>
          </div>
          <span style={{ fontSize: 11, color: '#6b7280', fontFamily: 'JetBrains Mono, monospace' }}>{filteredLogs.length} events • Last: {formatRelativeTime(latestLogTime)}</span>
        </div>

        {filteredLogs.length > 0 ? (
          <div style={{ display: 'grid', gap: 8, maxHeight: 400, overflowY: 'auto' }}>
            {filteredLogs.slice(0, 20).map((log, idx) => (
              <div key={log.id || idx} style={{ display: 'grid', gap: 8, padding: 14, borderRadius: 12, background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.04)', position: 'relative' }}>
                <div style={{ position: 'absolute', top: 0, left: 0, bottom: 0, width: 3, borderRadius: '12px 0 0 12px', background: log.level === 'ERROR' ? '#ef4444' : log.level === 'WARNING' ? '#fbbf24' : '#00ff88' }} />
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap', paddingLeft: 8 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    {log.level === 'ERROR' ? (
                      <AlertTriangle style={{ width: 16, height: 16, color: '#ef4444' }} />
                    ) : log.level === 'WARNING' ? (
                      <AlertTriangle style={{ width: 16, height: 16, color: '#fbbf24' }} />
                    ) : (
                      <Zap style={{ width: 16, height: 16, color: '#00ff88' }} />
                    )}
                    <span style={{ fontSize: 14, color: '#e0e0e0', fontFamily: 'JetBrains Mono, monospace' }}>{log.message}</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <span style={{ fontSize: 11, color: log.level === 'ERROR' ? '#ef4444' : log.level === 'WARNING' ? '#fbbf24' : '#00ff88', padding: '2px 8px', borderRadius: 6, background: 'rgba(255,255,255,0.03)', fontFamily: 'Rajdhani, sans-serif', fontWeight: 600, letterSpacing: 1 }}>
                      {log.level}
                    </span>
                    <span style={{ fontSize: 11, color: '#6b7280', fontFamily: 'JetBrains Mono, monospace' }}>
                      {formatRelativeTime(log.timestamp)}
                    </span>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 16, paddingLeft: 8, color: '#6b7280', fontSize: 11 }}>
                  <span><span style={{ color: '#9ca3af' }}>Source:</span> {log.source || 'unknown'}</span>
                  <span><span style={{ color: '#9ca3af' }}>ID:</span> #{log.id}</span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div style={{ textAlign: 'center', padding: 40, color: '#4b5563' }}>
            <Zap style={{ width: 40, height: 40, marginBottom: 12, opacity: 0.5 }} />
            <div style={{ fontSize: 14 }}>No events recorded</div>
            <div style={{ fontSize: 12 }}>Waiting for node connections...</div>
          </div>
        )}
      </div>
    </div>
  )

  const renderLiveFeed = () => (
    <div style={{ display: 'grid', gap: 20 }}>
      <div style={{ borderRadius: 16, border: '1px solid rgba(0,255,136,0.15)', background: 'rgba(0,0,0,0.3)', padding: 20 }}>
        <div style={{ fontSize: 12, letterSpacing: 2, textTransform: 'uppercase', color: '#6b7280', marginBottom: 16, fontFamily: 'Rajdhani, sans-serif' }}>Filter Events</div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 16 }}>
          <div>
            <div style={{ color: '#9ca3af', fontSize: 12, marginBottom: 8 }}>Level</div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {['all', 'INFO', 'WARNING', 'ERROR'].map((level) => (
                <button
                  key={level}
                  onClick={() => setActiveLogLevel(level)}
                  style={{
                    padding: '10px 16px',
                    borderRadius: 10,
                    border: `1px solid ${activeLogLevel === level ? 'rgba(0,255,136,0.4)' : 'rgba(255,255,255,0.08)'}`,
                    background: activeLogLevel === level ? 'rgba(0,255,136,0.15)' : 'rgba(255,255,255,0.03)',
                    color: activeLogLevel === level ? '#00ff88' : '#9ca3af',
                    cursor: 'pointer',
                    fontSize: 12,
                    fontFamily: 'Rajdhani, sans-serif',
                    fontWeight: 600,
                    letterSpacing: 1,
                  }}
                >
                  {level}
                </button>
              ))}
            </div>
          </div>
          <div>
            <div style={{ color: '#9ca3af', fontSize: 12, marginBottom: 8 }}>Source</div>
            <select
              value={activeLogSource}
              onChange={(e) => setActiveLogSource(e.target.value)}
              style={{
                width: '100%',
                maxWidth: 200,
                borderRadius: 10,
                border: '1px solid rgba(255,255,255,0.1)',
                background: 'rgba(255,255,255,0.04)',
                color: '#e0e0e0',
                padding: '10px 12px',
                outline: 'none',
                fontFamily: 'JetBrains Mono, monospace',
                fontSize: 12,
              }}
            >
              <option value="all">All Sources</option>
              {uniqueLogSources.map((source) => (
                <option key={source} value={source}>{source}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div style={{ borderRadius: 16, border: '1px solid rgba(0,255,136,0.15)', background: 'rgba(0,0,0,0.3)', padding: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 12 }}>
          <div>
            <div style={{ fontSize: 11, letterSpacing: 2, textTransform: 'uppercase', color: '#6b7280', fontFamily: 'Rajdhani, sans-serif' }}>Event Stream</div>
            <div style={{ fontSize: 18, fontWeight: 700, color: '#e0e0e0', fontFamily: 'Oxanium, sans-serif' }}>Full Log Audit ({filteredLogs.length})</div>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <span style={{ fontSize: 11, color: '#00ff88' }}>● {logCounts.info}</span>
            <span style={{ fontSize: 11, color: '#fbbf24' }}>● {logCounts.warning}</span>
            <span style={{ fontSize: 11, color: '#ef4444' }}>● {logCounts.error}</span>
          </div>
        </div>

        {filteredLogs.length > 0 ? (
          <div style={{ display: 'grid', gap: 6, maxHeight: 600, overflowY: 'auto' }}>
            {filteredLogs.map((log, idx) => (
              <div key={log.id || idx} style={{ display: 'grid', gap: 6, padding: 12, borderRadius: 10, background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.03)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    {log.level === 'ERROR' ? (
                      <AlertTriangle style={{ width: 14, height: 14, color: '#ef4444' }} />
                    ) : log.level === 'WARNING' ? (
                      <AlertTriangle style={{ width: 14, height: 14, color: '#fbbf24' }} />
                    ) : (
                      <Zap style={{ width: 14, height: 14, color: '#00ff88' }} />
                    )}
                    <span style={{ fontSize: 13, color: '#e0e0e0', fontFamily: 'JetBrains Mono, monospace' }}>{log.message}</span>
                  </div>
                  <span style={{ fontSize: 10, color: log.level === 'ERROR' ? '#ef4444' : log.level === 'WARNING' ? '#fbbf24' : '#a7f3d0', padding: '2px 8px', borderRadius: 6, background: 'rgba(255,255,255,0.03)', fontFamily: 'Rajdhani, sans-serif', fontWeight: 600 }}>
                    {log.level}
                  </span>
                </div>
                <div style={{ display: 'flex', gap: 20, color: '#6b7280', fontSize: 11, fontFamily: 'JetBrains Mono, monospace' }}>
                  <span><span style={{ color: '#9ca3af' }}>Source:</span> {log.source || 'unknown'}</span>
                  <span><span style={{ color: '#9ca3af' }}>Time:</span> {formatTime(log.timestamp)}</span>
                  <span><span style={{ color: '#9ca3af' }}>ID:</span> {log.id}</span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div style={{ textAlign: 'center', padding: 40, color: '#4b5563' }}>
            <FileText style={{ width: 40, height: 40, marginBottom: 12, opacity: 0.5 }} />
            <div style={{ fontSize: 14 }}>No events match filters</div>
          </div>
        )}
      </div>
    </div>
  )

  const renderConnections = () => (
    <div style={{ display: 'grid', gap: 20 }}>
      <div style={{ borderRadius: 16, border: '1px solid rgba(0,255,136,0.15)', background: 'rgba(0,0,0,0.3)', padding: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 12 }}>
          <div>
            <div style={{ fontSize: 11, letterSpacing: 2, textTransform: 'uppercase', color: '#6b7280', fontFamily: 'Rajdhani, sans-serif' }}>Network Nodes</div>
            <div style={{ fontSize: 18, fontWeight: 700, color: '#e0e0e0', fontFamily: 'Oxanium, sans-serif' }}>Active Endpoints ({connections.length})</div>
          </div>
        </div>

        {connections.length > 0 ? (
          <div style={{ display: 'grid', gap: 12 }}>
            {connections.map((connection, idx) => (
              <div key={connection.client_id || idx} style={{ display: 'grid', gap: 12, padding: 20, borderRadius: 14, background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.05)', position: 'relative' }}>
                <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 2, background: connection.status === 'active' ? 'linear-gradient(90deg, #00ff88, transparent)' : 'linear-gradient(90deg, #ef4444, transparent)' }} />
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                    <div style={{ padding: 10, borderRadius: 12, background: connection.status === 'active' ? 'rgba(0,255,136,0.1)' : 'rgba(239,68,68,0.1)', border: `1px solid ${connection.status === 'active' ? 'rgba(0,255,136,0.3)' : 'rgba(239,68,68,0.3)'}` }}>
                      <Terminal style={{ width: 22, height: 22, color: connection.status === 'active' ? '#00ff88' : '#ef4444' }} />
                    </div>
                    <div>
                      <div style={{ fontSize: 16, fontWeight: 600, color: '#e0e0e0', fontFamily: 'JetBrains Mono, monospace' }}>{connection.client_id}</div>
                      <div style={{ fontSize: 12, color: '#6b7280' }}>IP: {connection.ip}</div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 16px', borderRadius: 10, background: connection.status === 'active' ? 'rgba(0,255,136,0.1)' : 'rgba(239,68,68,0.1)' }}>
                    <div style={{ width: 8, height: 8, borderRadius: '50%', background: connection.status === 'active' ? '#00ff88' : '#ef4444', boxShadow: connection.status === 'active' ? '0 0 10px #00ff88' : '0 0 10px #ef4444' }} />
                    <span style={{ color: connection.status === 'active' ? '#00ff88' : '#ef4444', fontWeight: 600, fontSize: 12, fontFamily: 'Rajdhani, sans-serif', letterSpacing: 1 }}>
                      {connection.status?.toUpperCase() || 'UNKNOWN'}
                    </span>
                  </div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 16, color: '#6b7280', fontSize: 12, marginTop: 8, borderTop: '1px solid rgba(255,255,255,0.04)', paddingTop: 12 }}>
                  <div>
                    <div style={{ color: '#9ca3af', fontSize: 10, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 4 }}>Connected</div>
                    <div style={{ color: '#e0e0e0', fontFamily: 'JetBrains Mono, monospace' }}>{formatTime(connection.connection_time)}</div>
                  </div>
                  <div>
                    <div style={{ color: '#9ca3af', fontSize: 10, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 4 }}>Last Seen</div>
                    <div style={{ color: '#e0e0e0', fontFamily: 'JetBrains Mono, monospace' }}>{connection.last_seen ? formatTime(new Date(connection.last_seen * 1000).toISOString()) : '-'}</div>
                  </div>
                  <div>
                    <div style={{ color: '#9ca3af', fontSize: 10, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 4 }}>Node ID</div>
                    <div style={{ color: '#e0e0e0', fontFamily: 'JetBrains Mono, monospace', fontSize: 11 }}>{connection.client_id}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div style={{ textAlign: 'center', padding: 60, color: '#4b5563' }}>
            <Terminal style={{ width: 48, height: 48, marginBottom: 16, opacity: 0.5 }} />
            <div style={{ fontSize: 16, marginBottom: 8, color: '#9ca3af' }}>No nodes discovered</div>
            <div style={{ fontSize: 12 }}>Connect client nodes using the client script</div>
          </div>
        )}
      </div>
    </div>
  )

  const renderThreats = () => (
    <div style={{ display: 'grid', gap: 20 }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 16 }}>
        <div style={{ borderRadius: 16, border: '1px solid rgba(239,68,68,0.2)', background: 'rgba(239,68,68,0.08)', padding: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ padding: 12, borderRadius: 14, background: 'rgba(239,68,68,0.2)', border: '1px solid rgba(239,68,68,0.4)' }}>
              <AlertTriangle style={{ width: 24, height: 24, color: '#ef4444' }} />
            </div>
            <div>
              <div style={{ fontSize: 10, letterSpacing: 2, textTransform: 'uppercase', color: '#9ca3af', fontFamily: 'Rajdhani, sans-serif' }}>Critical</div>
              <div style={{ fontSize: 32, fontWeight: 700, color: '#ef4444', fontFamily: 'Oxanium, sans-serif' }}>{logCounts.error}</div>
            </div>
          </div>
        </div>

        <div style={{ borderRadius: 16, border: '1px solid rgba(251,191,36,0.2)', background: 'rgba(251,191,36,0.08)', padding: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ padding: 12, borderRadius: 14, background: 'rgba(251,191,36,0.2)', border: '1px solid rgba(251,191,36,0.4)' }}>
              <AlertTriangle style={{ width: 24, height: 24, color: '#fbbf24' }} />
            </div>
            <div>
              <div style={{ fontSize: 10, letterSpacing: 2, textTransform: 'uppercase', color: '#9ca3af', fontFamily: 'Rajdhani, sans-serif' }}>Warnings</div>
              <div style={{ fontSize: 32, fontWeight: 700, color: '#fbbf24', fontFamily: 'Oxanium, sans-serif' }}>{logCounts.warning}</div>
            </div>
          </div>
        </div>

        <div style={{ borderRadius: 16, border: '1px solid rgba(0,255,136,0.2)', background: 'rgba(0,255,136,0.08)', padding: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ padding: 12, borderRadius: 14, background: 'rgba(0,255,136,0.2)', border: '1px solid rgba(0,255,136,0.4)' }}>
              <Shield style={{ width: 24, height: 24, color: '#00ff88' }} />
            </div>
            <div>
              <div style={{ fontSize: 10, letterSpacing: 2, textTransform: 'uppercase', color: '#9ca3af', fontFamily: 'Rajdhani, sans-serif' }}>Secured</div>
              <div style={{ fontSize: 32, fontWeight: 700, color: '#00ff88', fontFamily: 'Oxanium, sans-serif' }}>{logCounts.info}</div>
            </div>
          </div>
        </div>
      </div>

      <div style={{ borderRadius: 16, border: alerts.length > 0 ? '1px solid rgba(239,68,68,0.2)' : '1px solid rgba(0,255,136,0.15)', background: 'rgba(0,0,0,0.3)', padding: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
          <Lock style={{ width: 22, height: 22, color: alerts.length > 0 ? '#ef4444' : '#00ff88' }} />
          <div>
            <div style={{ fontSize: 11, letterSpacing: 2, textTransform: 'uppercase', color: '#6b7280', fontFamily: 'Rajdhani, sans-serif' }}>Threat Detection</div>
            <div style={{ fontSize: 18, fontWeight: 700, color: alerts.length > 0 ? '#ef4444' : '#00ff88', fontFamily: 'Oxanium, sans-serif' }}>
              {alerts.length > 0 ? `${alerts.length} Active Alerts` : 'All Clear'}
            </div>
          </div>
        </div>

        {alerts.length > 0 ? (
          <div style={{ display: 'grid', gap: 10 }}>
            {alerts.map((log, idx) => (
              <div key={log.id || idx} style={{ display: 'grid', gap: 10, padding: 16, borderRadius: 14, background: 'rgba(239,68,68,0.05)', border: '1px solid rgba(239,68,68,0.15)', borderLeft: '4px solid #ef4444' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <AlertTriangle style={{ width: 18, height: 18, color: log.level === 'ERROR' ? '#ef4444' : '#fbbf24' }} />
                    <strong style={{ fontSize: 14, color: '#e0e0e0' }}>{log.message}</strong>
                  </div>
                  <span style={{ fontSize: 11, color: log.level === 'ERROR' ? '#fca5a5' : '#fcd34d', padding: '4px 10px', borderRadius: 8, background: log.level === 'ERROR' ? 'rgba(239,68,68,0.15)' : 'rgba(251,191,36,0.15)', fontFamily: 'Rajdhani, sans-serif', fontWeight: 600 }}>
                    {log.level}
                  </span>
                </div>
                <div style={{ display: 'flex', gap: 20, color: '#9ca3af', fontSize: 12 }}>
                  <span><span style={{ color: '#9ca3af' }}>Source:</span> {log.source || 'unknown'}</span>
                  <span><span style={{ color: '#9ca3af' }}>Timestamp:</span> {formatTime(log.timestamp)}</span>
                  <span><span style={{ color: '#9ca3af' }}>Log ID:</span> {log.id}</span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div style={{ textAlign: 'center', padding: 60, color: '#4b5563' }}>
            <Shield style={{ width: 56, height: 56, marginBottom: 16, color: '#00ff88', opacity: 0.6 }} />
            <div style={{ fontSize: 18, marginBottom: 8, color: '#00ff88' }}>System Secure</div>
            <div style={{ fontSize: 13 }}>No threats or warnings detected. All systems nominal.</div>
          </div>
        )}
      </div>
    </div>
  )

  const renderContent = () => {
    switch (selectedSection) {
      case SECTIONS.OVERVIEW:
        return renderOverview()
      case SECTIONS.LIVE:
        return renderLiveFeed()
      case SECTIONS.CONNECTIONS:
        return renderConnections()
      case SECTIONS.THREATS:
        return renderThreats()
      default:
        return renderOverview()
    }
  }

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', backgroundColor: '#050a0f', color: '#e0e0e0', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'Oxanium, sans-serif' }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ width: 60, height: 60, border: '2px solid rgba(0,255,136,0.2)', borderTop: '2px solid #00ff88', borderRadius: '50%', animation: 'spin 1s linear infinite', margin: '0 auto 20px' }} />
          <div style={{ fontSize: 14, letterSpacing: 3, color: '#00ff88' }}>INITIALIZING SENTINEL...</div>
        </div>
        <style>{`@keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }`}</style>
      </div>
    )
  }

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#050a0f', color: '#e0e0e0', fontFamily: 'Rajdhani, sans-serif', padding: 24 }}>
      <style>{`
        @keyframes scanline {
          0% { top: 0; }
          100% { top: 100%; }
        }
        ::-webkit-scrollbar { width: 6px; height: 6px; }
        ::-webkit-scrollbar-track { background: rgba(0,0,0,0.3); }
        ::-webkit-scrollbar-thumb { background: rgba(0,255,136,0.3); border-radius: 3px; }
        ::-webkit-scrollbar-thumb:hover { background: rgba(0,255,136,0.5); }
      `}</style>
      
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16, flexWrap: 'wrap', marginBottom: 24 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <div style={{ padding: 12, borderRadius: 14, background: 'linear-gradient(135deg, rgba(0,255,136,0.15) 0%, rgba(0,0,0,0) 100%)', border: '1px solid rgba(0,255,136,0.3)' }}>
            <Eye style={{ width: 32, height: 32, color: '#00ff88' }} />
          </div>
          <div>
            <h1 style={{ margin: 0, fontSize: 28, fontFamily: 'Oxanium, sans-serif', fontWeight: 700, letterSpacing: 4, color: '#e0e0e0' }}>
              SENTINEL
            </h1>
            <p style={{ margin: '4px 0 0', color: '#6b7280', fontSize: 12, letterSpacing: 3, textTransform: 'uppercase' }}>Threat Operations Center</p>
          </div>
        </div>
        
        <div style={{ display: 'flex', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 14px', borderRadius: 10, background: wsConnected ? 'rgba(0,255,136,0.1)' : 'rgba(239,68,68,0.1)', border: `1px solid ${wsConnected ? 'rgba(0,255,136,0.3)' : 'rgba(239,68,68,0.3)'}` }}>
            {wsConnected ? <Wifi style={{ width: 16, height: 16, color: '#00ff88' }} /> : <WifiOff style={{ width: 16, height: 16, color: '#ef4444' }} />}
            <span style={{ fontSize: 12, color: wsConnected ? '#00ff88' : '#ef4444', fontFamily: 'Rajdhani, sans-serif', fontWeight: 600, letterSpacing: 1 }}>{wsConnected ? 'LIVE' : 'OFFLINE'}</span>
          </div>
          <button onClick={refreshNow} style={{ display: 'inline-flex', alignItems: 'center', gap: 8, border: '1px solid rgba(255,255,255,0.1)', background: 'rgba(255,255,255,0.03)', color: '#e0e0e0', borderRadius: 10, padding: '10px 16px', cursor: 'pointer', fontFamily: 'Rajdhani, sans-serif', fontSize: 13, fontWeight: 600, letterSpacing: 1 }}>
            <RefreshCw style={{ width: 16, height: 16 }} /> REFRESH
          </button>
        </div>
      </div>

      {error && (
        <div style={{ marginBottom: 20, padding: 14, borderRadius: 12, backgroundColor: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', color: '#fca5a5', display: 'flex', alignItems: 'center', gap: 10 }}>
          <AlertTriangle style={{ width: 18, height: 18 }} /> {error}
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '260px minmax(0, 1fr)', gap: 20 }}>
        {renderSidebar()}
        {renderContent()}
      </div>

      <div style={{ marginTop: 24, textAlign: 'center', color: '#4b5563', fontSize: 11, letterSpacing: 2 }}>
        SENTINEL v2.0 // THREAT OPERATIONS CENTER // CLASSIFIED
      </div>
    </div>
  )
}

export default App