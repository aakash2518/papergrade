# VPS Backend Deployment Guide

## Essential Files to Copy to VPS

Copy these files from the `Data` folder to your VPS:

```
evaluation_server.py
firebase_config.py
evaluator.py
requirements.txt
deploy.sh
pariksh-yantra.service
```

## Quick Deployment Commands

### 1. Copy files to VPS
```bash
# From your local machine
scp -r Data root@YOUR_VPS_IP:/root/papergrade-backend/
```

### 2. SSH into VPS and deploy
```bash
ssh root@YOUR_VPS_IP
cd /root/papergrade-backend/Data

# Make deploy script executable
chmod +x deploy.sh

# Run the deploy script
./deploy.sh
```

### 3. Configure Environment Variables

Edit the service file with your actual API keys:
```bash
sudo nano /etc/systemd/system/pariksh-yantra.service

# Update these lines with your actual values:
# Environment="GOOGLE_API_KEY=your_gemini_api_key"
# Environment="SUPABASE_URL=your_supabase_url"
# Environment="SUPABASE_ANON_KEY=your_supabase_anon_key"
```

### 4. Start the Service
```bash
sudo systemctl daemon-reload
sudo systemctl enable pariksh-yantra
sudo systemctl start pariksh-yantra

# Check status
sudo systemctl status pariksh-yantra
```

### 5. Configure Firewall (if needed)
```bash
sudo ufw allow 5000
```

## Frontend Configuration (Vercel)

Add this environment variable in Vercel:
```
PYTHON_EVAL_SERVER_URL=http://YOUR_VPS_IP:5000
```

Or for HTTPS (recommended):
```
PYTHON_EVAL_SERVER_URL=https://your-domain.com:5000
```

## Test the Server
```bash
curl http://YOUR_VPS_IP:5000/health
```

Should return: `{"service": "pariksh-yantra-evaluation", "status": "healthy"}`
