# Quick Deployment Guide

## 🚀 3 Recommended Deployment Options

### Option 1: Railway + Vercel (Easiest - 10 minutes)
Perfect for: First-time deployers

1. **Backend on Railway.app**
   - Push code to GitHub
   - Connect Railway to GitHub repo
   - Railway automatically detects Python + deploys
   - Get your backend URL: `https://your-app.railway.app`

2. **Frontend on Vercel**
   - Connect Vercel to GitHub repo
   - Set environment variable:
     ```
     VITE_API_URL=https://your-app.railway.app
     ```
   - Deploy with one click

**Cost**: Free tier available

---

### Option 2: Docker Compose on VPS (Flexible - 20 minutes)
Perfect for: Want more control, or need custom domain

1. **Get a VPS** ($5-10/month)
   - DigitalOcean
   - Linode
   - AWS Lightsail

2. **Run deployment script**
   ```bash
   ssh root@your-vps-ip
   git clone <your-repo>
   cd lateral\ movement\ 1
   docker-compose up -d
   ```

3. **Setup SSL with Let's Encrypt**
   ```bash
   sudo certbot certonly --nginx -d yourdomain.com
   ```

**Cost**: $5-10/month for VPS

---

### Option 3: Heroku + Netlify (Traditional - 15 minutes)
Perfect for: Familiar with Heroku

**Backend on Heroku**
```bash
heroku login
heroku create your-app-name
git push heroku main
```

**Frontend on Netlify**
- Connect GitHub repo
- Set build command: `npm run build`
- Set publish directory: `dist`

**Cost**: Free tier (with limitations)

---

## 🔧 Before Deployment

### 1. Update Backend `.env`
```bash
cd backend
cp .env.example .env
# Edit .env with your settings
```

### 2. Update Frontend `.env.local`
```bash
cd frontend
cp .env.example .env.local
# Set VITE_API_URL to your backend URL
```

### 3. Test Locally First
```bash
# Terminal 1
cd backend
python -m venv venv
source venv/bin/activate  # or venv\Scripts\activate on Windows
pip install -r requirements.txt
uvicorn main:app --reload

# Terminal 2
cd frontend
npm install
npm run dev
```

---

## 📋 Quick Reference: Which Option?

| Option | Setup Time | Cost | Best For |
|--------|-----------|------|----------|
| Railway + Vercel | 10 min | Free | Beginners, quick deploy |
| Docker + VPS | 20 min | $5-10/mo | Full control, custom domain |
| Heroku + Netlify | 15 min | Free/paid | Familiar workflow |
| AWS/GCP/Azure | 30+ min | Variable | Enterprise, scaling |

---

## 🐳 Quick Docker Deploy

### Locally
```bash
# Build and run
docker-compose build
docker-compose up

# Access at http://localhost
```

### On VPS
```bash
# SSH into your server
ssh root@your-ip

# Install Docker
curl -fsSL https://get.docker.com -o get-docker.sh
sh get-docker.sh

# Clone and deploy
git clone <your-repo>
cd lateral\ movement\ 1
docker-compose up -d
```

---

## ⚙️ Key Configuration Files

| File | Purpose |
|------|---------|
| `backend/.env` | Backend settings (CORS, ports) |
| `frontend/.env.local` | Frontend API URL |
| `docker-compose.yml` | Docker orchestration |
| `DEPLOYMENT.md` | Full deployment guide |

---

## 🚨 Common Issues

### "Cannot connect to backend"
- Check `VITE_API_URL` is set correctly in frontend `.env.local`
- Verify backend is running
- Check CORS configuration in backend

### "WebSocket connection fails"
- Use `wss://` for HTTPS URLs
- Check firewall allows WebSocket connections
- Verify `proxy_set_header Upgrade` in Nginx config

### "Module not found errors"
- Run `pip install -r requirements.txt` for backend
- Run `npm install` for frontend
- Check Python/Node versions match requirements

---

## 📞 Need Help?

See **DEPLOYMENT.md** for:
- Detailed step-by-step guides
- SSL/HTTPS setup
- Nginx configuration
- Systemd service setup
- AWS EC2 setup
- Monitoring and logging
