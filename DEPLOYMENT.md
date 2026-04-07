# Deployment Guide - Server Monitor

This guide covers multiple deployment options for your Server Monitor application.

## Table of Contents
1. [Local Production Build](#local-production-build)
2. [Docker Deployment](#docker-deployment)
3. [Cloud Deployment](#cloud-deployment)
4. [Environment Configuration](#environment-configuration)

---

## Local Production Build

### Backend Production Setup

1. **Install Production Dependencies**
   ```bash
   cd backend
   pip install -r requirements.txt
   pip install gunicorn python-dotenv
   ```

2. **Create `.env` file** in `backend/`
   ```
   ENVIRONMENT=production
   API_HOST=0.0.0.0
   API_PORT=8000
   FRONTEND_URL=your-frontend-domain.com
   ```

3. **Run with Gunicorn**
   ```bash
   gunicorn -w 4 -k uvicorn.workers.UvicornWorker main:app --bind 0.0.0.0:8000
   ```
   Or use Supervisor for process management:
   ```bash
   [program:server-monitor-api]
   command=/path/to/venv/bin/gunicorn -w 4 -k uvicorn.workers.UvicornWorker main:app --bind 0.0.0.0:8000
   directory=/path/to/backend
   autostart=true
   autorestart=true
   ```

### Frontend Production Build

1. **Build the frontend**
   ```bash
   cd frontend
   npm install
   npm run build
   ```
   This creates optimized files in `frontend/dist/`

2. **Serve with Nginx or Apache**
   ```nginx
   server {
       listen 80;
       server_name your-domain.com;
       root /path/to/frontend/dist;
       
       location / {
           try_files $uri /index.html;
       }
       
       location /api {
           proxy_pass http://localhost:8000;
       }
       
       location /ws {
           proxy_pass http://localhost:8000;
           proxy_http_version 1.1;
           proxy_set_header Upgrade $http_upgrade;
           proxy_set_header Connection "Upgrade";
       }
   }
   ```

---

## Docker Deployment

### 1. Create Backend Dockerfile

Create `backend/Dockerfile`:
```dockerfile
FROM python:3.11-slim

WORKDIR /app

# Copy requirements
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt gunicorn

# Copy application
COPY main.py .

# Expose port
EXPOSE 8000

# Run with gunicorn
CMD ["gunicorn", "-w", "4", "-k", "uvicorn.workers.UvicornWorker", "main:app", "--bind", "0.0.0.0:8000"]
```

### 2. Create Frontend Dockerfile

Create `frontend/Dockerfile`:
```dockerfile
# Build stage
FROM node:18-alpine as builder

WORKDIR /app
COPY package*.json ./
RUN npm install

COPY . .
RUN npm run build

# Production stage
FROM node:18-alpine

WORKDIR /app
RUN npm install -g serve

COPY --from=builder /app/dist ./dist

EXPOSE 3000

CMD ["serve", "-s", "dist", "-l", "3000"]
```

### 3. Docker Compose Setup

Create `docker-compose.yml` in root:
```yaml
version: '3.8'

services:
  backend:
    build: ./backend
    ports:
      - "8000:8000"
    environment:
      - ENVIRONMENT=production
      - API_HOST=0.0.0.0
      - API_PORT=8000
    restart: unless-stopped
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:8000/ping"]
      interval: 30s
      timeout: 10s
      retries: 3

  frontend:
    build: ./frontend
    ports:
      - "3000:3000"
    depends_on:
      - backend
    environment:
      - VITE_API_URL=http://localhost:8000
    restart: unless-stopped

  nginx:
    image: nginx:alpine
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx.conf:/etc/nginx/nginx.conf:ro
      - ./certs:/etc/nginx/certs:ro
    depends_on:
      - backend
      - frontend
    restart: unless-stopped
```

### 4. Deploy with Docker

```bash
# Build images
docker-compose build

# Start containers
docker-compose up -d

# View logs
docker-compose logs -f

# Stop containers
docker-compose down
```

---

## Cloud Deployment

### Option 1: Railway (Recommended - Easiest)

1. **Sign up** at [railway.app](https://railway.app)

2. **Deploy Backend**
   ```bash
   # Install Railway CLI
   npm i -g @railway/cli
   
   # Login
   railway login
   
   # Create project
   railway init
   
   # Deploy
   railway up
   ```

3. **Deploy Frontend to Vercel**
   ```bash
   npm i -g vercel
   cd frontend
   vercel
   ```

4. **Update Frontend URL in app**
   - Set `API_URL` environment variable to your Railway backend URL

### Option 2: Render.com

1. **Backend Deployment**
   - Connect GitHub repo
   - New > Web Service
   - Runtime: Python
   - Build Command: `pip install -r requirements.txt`
   - Start Command: `gunicorn -w 4 -k uvicorn.workers.UvicornWorker main:app --bind 0.0.0.0:8000`

2. **Frontend to Vercel or Netlify**
   - Connect GitHub repo
   - Build Command: `npm run build`
   - Publish Directory: `dist`

### Option 3: Heroku (Legacy but stable)

1. **Install Heroku CLI**
   ```bash
   # Windows: Download installer or use winget
   winget install heroku-cli
   ```

2. **Deploy Backend**
   ```bash
   cd backend
   heroku create your-app-name
   git push heroku main
   ```

3. **Deploy Frontend**
   - Use Vercel/Netlify (recommended)
   - Or create separate Heroku app

### Option 4: AWS EC2 / DigitalOcean

1. **Launch instance**
   - Ubuntu 22.04 LTS recommended
   - Minimum: 1GB RAM, 10GB storage

2. **Setup Server**
   ```bash
   sudo apt update && sudo apt upgrade -y
   sudo apt install -y python3-pip python3-venv nodejs npm nginx git curl
   
   # Clone your repo
   git clone <your-repo-url>
   cd lateral\ movement\ 1
   
   # Setup backend
   cd backend
   python3 -m venv venv
   source venv/bin/activate
   pip install -r requirements.txt
   pip install gunicorn
   
   # Setup frontend
   cd ../frontend
   npm install
   npm run build
   ```

3. **Configure Nginx** (reverse proxy)
   ```bash
   sudo nano /etc/nginx/sites-available/default
   ```
   Use the Nginx config from "Local Production Build" section

4. **Setup Systemd Service**
   ```bash
   sudo nano /etc/systemd/system/server-monitor.service
   ```
   ```ini
   [Unit]
   Description=Server Monitor API
   After=network.target
   
   [Service]
   Type=notify
   User=www-data
   WorkingDirectory=/home/ubuntu/lateral\ movement\ 1/backend
   ExecStart=/home/ubuntu/lateral\ movement\ 1/backend/venv/bin/gunicorn -w 4 -k uvicorn.workers.UvicornWorker main:app --bind 127.0.0.1:8000
   Restart=always
   
   [Install]
   WantedBy=multi-user.target
   ```
   
   ```bash
   sudo systemctl enable server-monitor
   sudo systemctl start server-monitor
   ```

---

## Environment Configuration

### Backend Environment Variables

Create `.env` in `backend/`:
```
# Environment
ENVIRONMENT=production

# Server
API_HOST=0.0.0.0
API_PORT=8000

# CORS
ALLOWED_ORIGINS=https://your-frontend.com,https://www.your-frontend.com

# Frontend URL (for WebSocket connections)
FRONTEND_URL=https://your-frontend.com

# Optional: Security
SECRET_KEY=your-secret-key-here
```

### Frontend Environment Variables

Create `.env` in `frontend/`:
```
VITE_API_URL=https://your-backend-api.com
VITE_WS_URL=wss://your-backend-api.com/ws
```

Update `frontend/src/App.jsx` to use these:
```javascript
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000'
const WS_URL = import.meta.env.VITE_WS_URL || 'ws://localhost:8000/ws'
```

### Update CORS in Backend

Update `backend/main.py`:
```python
import os
from dotenv import load_dotenv

load_dotenv()

allowed_origins = os.getenv("ALLOWED_ORIGINS", "http://localhost:3000").split(",")

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
```

---

## SSL/HTTPS Setup

### Using Let's Encrypt (Free)

```bash
# Install Certbot
sudo apt install certbot python3-certbot-nginx

# Get certificate
sudo certbot certonly --nginx -d your-domain.com

# Auto-renew
sudo systemctl enable certbot.timer
sudo systemctl start certbot.timer
```

### Nginx with SSL

```nginx
server {
    listen 443 ssl http2;
    server_name your-domain.com;
    
    ssl_certificate /etc/letsencrypt/live/your-domain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/your-domain.com/privkey.pem;
    
    root /path/to/frontend/dist;
    
    location / {
        try_files $uri /index.html;
    }
    
    location /api {
        proxy_pass http://localhost:8000;
    }
    
    location /ws {
        proxy_pass http://localhost:8000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "Upgrade";
    }
}

# Redirect HTTP to HTTPS
server {
    listen 80;
    server_name your-domain.com;
    return 301 https://$server_name$request_uri;
}
```

---

## Deployment Checklist

- [ ] Create `.env` files with production settings
- [ ] Update API URLs in frontend for production domain
- [ ] Test WebSocket connections work with production domain
- [ ] Setup SSL/HTTPS certificate
- [ ] Configure CORS properly (don't use `*` in production)
- [ ] Enable gzip compression in Nginx
- [ ] Set up monitoring/logging
- [ ] Configure backups for any persistent data
- [ ] Test all features in production
- [ ] Setup auto-renewal for SSL certificates
- [ ] Configure firewall rules
- [ ] Setup CDN for static assets (optional)

---

## Quick Start: Recommended Path

**For beginners:**
1. Use Railway for backend (easiest)
2. Use Vercel for frontend
3. Connect them with environment variables

**For more control:**
1. Use DigitalOcean droplet
2. Follow EC2/DigitalOcean setup above
3. Use Nginx for reverse proxy

**For scaling:**
1. Use Docker + docker-compose
2. Deploy to AWS ECS or Kubernetes
3. Use RDS for databases (if upgraded)
