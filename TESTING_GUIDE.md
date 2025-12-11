# Testing Guide - Development Version

This guide explains how to test your voice-controlled portfolio website in development mode.

## 🚀 Quick Start

### Option 1: Using Docker (Recommended)

```bash
# Build and start containers
make build
make up

# Or use the script
./scripts/docker-start.sh
```

**Access:**
- Frontend: http://localhost:3000
- Backend: http://localhost:3001
- Health Check: http://localhost:3001/health

### Option 2: Without Docker

```bash
# Install dependencies
make install
# or
npm run install:all

# Terminal 1 - Backend
cd backend
npm run dev

# Terminal 2 - Frontend
cd frontend
npm run dev
```

## ✅ Basic Functionality Tests

### 1. Check Services Are Running

```bash
# Check Docker containers
docker compose ps

# Or check processes
curl http://localhost:3001/health
curl http://localhost:3000
```

**Expected Results:**
- Backend health: `{"status":"ok","timestamp":"..."}`
- Frontend: Should load the portfolio website

### 2. Test Frontend

1. **Open browser**: http://localhost:3000
2. **Check for:**
   - ✅ Website loads without errors
   - ✅ Voice connection indicator (top right) shows "Voice Active" (green)
   - ✅ All sections visible (Hero, Voice Demo, About, Projects, Skills, Contact)
   - ✅ Animations work smoothly
   - ✅ Navigation works

### 3. Test Backend API

```bash
# Health check
curl http://localhost:3001/health

# Test webhook endpoint
curl -X POST http://localhost:3001/api/webhook/test

# Check WebSocket (in browser console)
# Should see: "Connected to WebSocket server"
```

## 🎤 Testing Voice Commands (Local)

### Step 1: Set Up ngrok for Local Testing

1. **Install ngrok**: [https://ngrok.com/download](https://ngrok.com/download)

2. **Start ngrok**:
   ```bash
   ngrok http 3001
   ```

3. **Copy the HTTPS URL** (e.g., `https://abc123.ngrok.io`)

### Step 2: Configure Dialogflow Webhook

1. Go to [Dialogflow Console](https://dialogflow.cloud.google.com/)
2. Open your agent
3. Go to **Fulfillment**
4. Set webhook URL: `https://your-ngrok-url.ngrok.io/api/webhook/dialogflow`
5. Click **Save**

### Step 3: Test Voice Commands

#### Method 1: Dialogflow Console (Easiest)

1. In Dialogflow, click **"Try it now"** (right panel)
2. Type: `Show my projects`
3. Check:
   - ✅ Intent recognized
   - ✅ Webhook called (check Fulfillment tab)
   - ✅ Website updates in real-time

#### Method 2: Google Assistant App

1. Open Google Assistant on your phone
2. Say: "Hey Google, talk to [your invocation name]"
3. Try commands:
   - "Show my projects"
   - "Display my Python projects"
   - "What skills do I have"

#### Method 3: Simulate Webhook (Quick Test)

```bash
# Simulate a voice command
curl -X POST http://localhost:3001/api/webhook/dialogflow \
  -H "Content-Type: application/json" \
  -d '{
    "queryResult": {
      "intent": {
        "displayName": "show-projects"
      },
      "queryText": "Show my projects"
    }
  }'
```

**Expected:** Website should scroll to projects section

## 🔍 Detailed Testing Checklist

### Frontend Tests

- [ ] **Page Loads**: http://localhost:3000 loads correctly
- [ ] **WebSocket Connection**: Top-right indicator shows "Voice Active"
- [ ] **Navigation**: All nav links work (Home, Voice Demo, About, Projects, Skills, Contact)
- [ ] **Hero Section**: Name, title, and animations display
- [ ] **Voice Demo Section**: Interactive microphone and command buttons work
- [ ] **Projects Section**: All projects display, filters work
- [ ] **Skills Section**: Skills display with progress bars
- [ ] **About Section**: Content displays correctly
- [ ] **Contact Section**: Form and social links work
- [ ] **Responsive**: Test on mobile/tablet sizes

### Backend Tests

- [ ] **Health Endpoint**: `curl http://localhost:3001/health` returns OK
- [ ] **WebSocket Server**: Logs show "WebSocket server initialized"
- [ ] **CORS**: Frontend can connect to backend
- [ ] **Webhook Endpoint**: Responds to POST requests

### Voice Command Tests

Test each intent:

- [ ] **Show Projects**: "Show my projects" → Scrolls to projects
- [ ] **Filter Projects**: "Show Python projects" → Filters and highlights
- [ ] **Show Skills**: "What skills do I have" → Scrolls to skills
- [ ] **Filter Skills**: "Show backend skills" → Filters skills
- [ ] **Show About**: "Tell me about yourself" → Scrolls to about
- [ ] **Show Contact**: "Show contact information" → Scrolls to contact

### WebSocket Tests

1. **Open browser console** (F12)
2. **Check connection**:
   ```javascript
   // Should see in console:
   // "Connected to WebSocket server"
   ```
3. **Send test command** (via Dialogflow or curl)
4. **Verify**:
   - Console shows: "Content update received"
   - Website updates visually
   - Command indicator shows last command

## 🐛 Debugging

### View Logs

```bash
# All services
make logs

# Backend only
docker compose logs -f backend

# Frontend only
docker compose logs -f frontend
```

### Common Issues

#### WebSocket Not Connecting

**Symptoms:** Indicator shows "Disconnected" (red)

**Fix:**
1. Check backend is running: `curl http://localhost:3001/health`
2. Check `NEXT_PUBLIC_WS_URL` in `frontend/.env.local`
3. Check browser console for errors
4. Verify CORS settings in backend

#### Voice Commands Not Working

**Symptoms:** Commands don't update website

**Fix:**
1. Check WebSocket connection (must be green)
2. Check backend logs for webhook calls
3. Verify Dialogflow webhook URL is correct
4. Test webhook manually with curl

#### ngrok Connection Issues

**Symptoms:** Dialogflow can't reach webhook

**Fix:**
1. Ensure ngrok is running: `ngrok http 3001`
2. Copy the HTTPS URL (not HTTP)
3. Update Dialogflow fulfillment URL
4. Wait a few seconds for changes to propagate

## 📊 Testing Commands Reference

### Manual Webhook Tests

```bash
# Test show-projects
curl -X POST http://localhost:3001/api/webhook/dialogflow \
  -H "Content-Type: application/json" \
  -d '{
    "queryResult": {
      "intent": {"displayName": "show-projects"},
      "queryText": "Show my projects"
    }
  }'

# Test filter-projects
curl -X POST http://localhost:3001/api/webhook/dialogflow \
  -H "Content-Type: application/json" \
  -d '{
    "queryResult": {
      "intent": {"displayName": "filter-projects"},
      "queryText": "Show Python projects",
      "parameters": {"technology": "Python"}
    }
  }'

# Test show-skills
curl -X POST http://localhost:3001/api/webhook/dialogflow \
  -H "Content-Type: application/json" \
  -d '{
    "queryResult": {
      "intent": {"displayName": "show-skills"},
      "queryText": "What skills do I have"
    }
  }'
```

## 🎯 Expected Behavior

### When Voice Command is Received

1. **Backend receives webhook** → Logs show request
2. **Backend emits WebSocket event** → Logs show "Emitted content-update"
3. **Frontend receives event** → Browser console shows "Content update received"
4. **Website updates**:
   - Scrolls to relevant section
   - Highlights/filters content
   - Shows command in indicator
   - Animations trigger

### Visual Indicators

- **Voice Active** (green) = WebSocket connected
- **Disconnected** (red) = WebSocket not connected
- **Command Display** = Shows last voice command
- **Pulse Effect** = Section being updated
- **Filter Active** = Projects/skills filtered

## 🧪 Automated Testing (Optional)

### Test Script

Create `test.sh`:

```bash
#!/bin/bash
echo "Testing Backend Health..."
curl -f http://localhost:3001/health || exit 1

echo "Testing Frontend..."
curl -f http://localhost:3000 || exit 1

echo "Testing Webhook..."
curl -X POST http://localhost:3001/api/webhook/test || exit 1

echo "✅ All tests passed!"
```

Run: `chmod +x test.sh && ./test.sh`

## 📝 Testing Checklist Summary

**Before Testing:**
- [ ] Services are running (Docker or npm)
- [ ] Frontend accessible at http://localhost:3000
- [ ] Backend accessible at http://localhost:3001
- [ ] WebSocket connection is green

**During Testing:**
- [ ] All sections load correctly
- [ ] Navigation works
- [ ] Voice commands trigger updates
- [ ] Visual feedback appears
- [ ] No console errors

**After Testing:**
- [ ] Check logs for errors
- [ ] Verify all features work
- [ ] Test on different browsers
- [ ] Test responsive design

## 🚨 Quick Troubleshooting

```bash
# Restart everything
make down
make build
make up

# Check what's running
docker compose ps

# View real-time logs
make logs

# Test backend directly
curl http://localhost:3001/health

# Test frontend
open http://localhost:3000
```

---

**Need help?** Check logs: `make logs` or `docker compose logs -f`

