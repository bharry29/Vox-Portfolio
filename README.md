# Vox Portfolio - Voice-Controlled Portfolio Website

A modern, interactive portfolio website that can be controlled via Google Home voice commands. Built with Next.js, Express, Socket.io, and Dialogflow.

## 🚀 Quick Start

### With Docker (Recommended)

```bash
# Build and start
docker compose build
docker compose up -d

# Or use the script
./scripts/docker-start.sh

# View logs
docker compose logs -f

# Stop
docker compose down
```

**Access:**
- Frontend: http://localhost:3000
- Backend: http://localhost:3001
- Health: http://localhost:3001/health

### Without Docker

```bash
# Install dependencies
npm run install:all

# Set up environment (see Environment Setup below)

# Run development servers
npm run dev
```

## 📋 Features

- 🎨 Modern UI with glassmorphism effects and smooth animations
- 🎤 Google Home voice control integration
- ⚡ Real-time content updates via WebSocket
- 📱 Fully responsive design
- 🎯 Interactive project filtering
- 💬 Voice command visual feedback
- 🐳 Docker support for easy deployment

## 🛠 Tech Stack

**Frontend:** Next.js 14, TypeScript, Tailwind CSS, Framer Motion, Socket.io Client  
**Backend:** Node.js, Express, TypeScript, Socket.io  
**Integration:** Dialogflow ES, Google Actions

## 📁 Project Structure

```
vox-portfolio/
├── frontend/          # Next.js portfolio website
│   ├── app/          # Next.js app directory
│   ├── components/   # React components
│   └── hooks/        # Custom React hooks
├── backend/          # Express API + WebSocket server
│   └── src/          # Source code
├── docker-compose.yml        # Docker Compose config
└── README.md         # This file
```

## ⚙️ Environment Setup

### Frontend (`frontend/.env.local`)

```env
NEXT_PUBLIC_WS_URL=http://localhost:3001
NEXT_PUBLIC_API_URL=http://localhost:3001
```

### Backend (`backend/.env`)

```env
PORT=3001
FRONTEND_URL=http://localhost:3000
WEBHOOK_SECRET=your_webhook_secret_here
NODE_ENV=development
```

### Production (`backend/.env.production` & `frontend/.env.production`)

```env
# Backend
NODE_ENV=production
PORT=3001
FRONTEND_URL=https://your-domain.com
WEBHOOK_SECRET=your_secure_webhook_secret

# Frontend
NODE_ENV=production
NEXT_PUBLIC_WS_URL=wss://your-backend-domain.com
NEXT_PUBLIC_API_URL=https://your-backend-domain.com
```

## 🎤 Google Home Setup

**📖 Complete Setup Guide:** See [DIALOGFLOW_SETUP.md](./DIALOGFLOW_SETUP.md) for detailed step-by-step instructions.

### Quick Overview

1. **Create Dialogflow Agent** in [Dialogflow Console](https://dialogflow.cloud.google.com/)
2. **Create Intents** (see DIALOGFLOW_SETUP.md for complete list):
   - `show-projects` - Show all projects
   - `filter-projects` - Filter by technology (Python, React, etc.)
   - `show-skills` - Show all skills
   - `show-skills-category` - Filter skills by category
   - `show-about` - Show about section
   - `show-contact` - Show contact information
3. **Configure Webhook** in Fulfillment section:
   - Local: Use ngrok: `ngrok http 3001`
   - Production: `https://your-backend-domain.com/api/webhook/dialogflow`
4. **Enable Google Assistant** in Integrations
5. **Test** with "Hey Google, talk to [your invocation name]"

**For complete instructions with all intents, training phrases, and troubleshooting, see [DIALOGFLOW_SETUP.md](./DIALOGFLOW_SETUP.md)**

## 🗣 Voice Commands

- "Show my projects" / "Display my projects"
- "Show my Python projects" / "Display React projects"
- "What skills do I have" / "Show backend skills"
- "Tell me about yourself" / "Show about section"
- "Show contact information"

## 🎨 Customization

### Update Content

- **Projects:** Edit `frontend/components/Projects.tsx` - Update `projects` array
- **Skills:** Edit `frontend/components/Skills.tsx` - Update `skills` array
- **About:** Edit `frontend/components/About.tsx` - Update text content
- **Contact:** Edit `frontend/components/Contact.tsx` - Update links and info
- **Hero:** Edit `frontend/components/Hero.tsx` - Update name and titles

### Styling

- Global styles: `frontend/app/globals.css`
- Tailwind config: `frontend/tailwind.config.ts`

## 🐳 Docker Deployment

### Development

```bash
docker compose build
docker compose up -d
```

### Production

1. **Create production env files:**
   ```bash
   cp backend/.env.production.example backend/.env.production
   cp frontend/.env.production.example frontend/.env.production
   # Edit with your production values
   ```

2. **Build and start:**
   ```bash
   docker compose -f docker-compose.prod.yml build
   docker compose -f docker-compose.prod.yml up -d
   ```

3. **View logs:**
   ```bash
   docker compose -f docker-compose.prod.yml logs -f
   ```

### Docker Commands

```bash
# Build images
docker compose build

# Start containers
docker compose up -d

# View logs
docker compose logs -f

# Stop containers
docker compose down

# Rebuild and restart
docker compose up -d --build

# View container status
docker compose ps
```

## 📦 Deployment

### Frontend (Vercel/Netlify)

```bash
cd frontend
npm run build
```

Deploy the `frontend` directory. Update environment variables in your hosting platform.

### Backend (Railway/Heroku/AWS)

1. Build: `cd backend && npm run build`
2. Deploy with environment variables set
3. Update Dialogflow webhook URL to your production backend URL

### Important Notes

- Backend must be accessible via HTTPS for Dialogflow webhook
- WebSocket requires persistent connection (not serverless)
- Use reverse proxy (nginx/Traefik) for HTTPS in production

## 🔧 Development

### Scripts

**Root:**
- `npm run dev` - Run both frontend and backend
- `npm run build` - Build both projects
- `npm run install:all` - Install all dependencies

**Frontend:**
- `npm run dev` - Development server
- `npm run build` - Production build
- `npm run start` - Production server

**Backend:**
- `npm run dev` - Development with watch
- `npm run build` - Build TypeScript
- `npm run start` - Production server

## 🧪 Testing

**📖 Complete Testing Guide:** See [TESTING_GUIDE.md](./TESTING_GUIDE.md) for detailed testing instructions.

### Quick Test

```bash
# Start services
make build && make up

# Check status
docker compose ps
curl http://localhost:3001/health

# Open in browser
open http://localhost:3000
```

### Test Voice Commands Locally

1. **Start ngrok**: `ngrok http 3001`
2. **Update Dialogflow webhook** with ngrok URL
3. **Test in Dialogflow console** or Google Assistant
4. **Watch website update** in real-time

See [TESTING_GUIDE.md](./TESTING_GUIDE.md) for complete testing procedures.

## 🐛 Troubleshooting

### WebSocket Not Connecting

- Check backend is running: `curl http://localhost:3001/health`
- Verify `NEXT_PUBLIC_WS_URL` in frontend `.env.local`
- Check browser console for errors
- Ensure CORS is configured correctly

### Dialogflow Webhook Not Working

- Verify webhook URL is accessible (must be HTTPS)
- Check backend logs: `docker compose logs backend`
- Test endpoint: `curl -X POST http://localhost:3001/api/webhook/test`
- Verify fulfillment is enabled for intents

### Voice Commands Not Working

- Check WebSocket connection indicator (top right of website)
- Verify Dialogflow fulfillment is enabled
- Check backend logs for webhook calls
- Verify intent names match exactly

### Docker Issues

- Check Docker is running: `docker ps`
- View logs: `docker compose logs`
- Rebuild: `docker compose build --no-cache`
- Check ports aren't in use: `lsof -i :3000` or `lsof -i :3001`

## 🏗 Architecture

```
User speaks to Google Home
    ↓
Google Home → Dialogflow
    ↓
Dialogflow processes intent
    ↓
Webhook → Backend API (POST /api/webhook/dialogflow)
    ↓
Backend processes command
    ↓
Backend emits WebSocket event
    ↓
Frontend receives event
    ↓
Website updates in real-time
```

## 📝 Production Checklist

- [ ] Set up production environment variables
- [ ] Configure HTTPS (use reverse proxy)
- [ ] Update Dialogflow webhook URL
- [ ] Test all voice commands
- [ ] Set up monitoring/logging
- [ ] Configure domain DNS
- [ ] Test WebSocket connections
- [ ] Review security settings

## 📄 License

MIT License

## 💬 Support

For issues and questions, please open an issue on GitHub.

---

**Built with ❤️ by Bharath Vadlamannati**
