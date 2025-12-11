# Complete Google Dialogflow Setup Guide

This guide will walk you through setting up Google Dialogflow to control your portfolio website with voice commands.

## Prerequisites

1. Google Cloud Platform (GCP) account - [Sign up here](https://cloud.google.com/)
2. Google Actions Console access
3. Your backend server running and accessible via HTTPS (for webhook)

## Step 1: Create Google Cloud Project

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Click **"Select a project"** → **"New Project"**
3. Enter project name: `Portfolio Voice Control`
4. Click **"Create"**
5. Wait for project creation, then select it

## Step 2: Enable Required APIs

1. In Google Cloud Console, go to **"APIs & Services"** → **"Library"**
2. Search and enable these APIs:
   - **Dialogflow API**
   - **Actions API**
3. Wait for APIs to enable (may take a few minutes)

## Step 3: Create Dialogflow Agent

1. Go to [Dialogflow Console](https://dialogflow.cloud.google.com/)
2. Click **"Create Agent"** (top left)
3. Fill in the details:
   - **Agent Name**: `Portfolio Voice Control`
   - **Default Language**: English (en)
   - **Default Time Zone**: Your timezone (e.g., America/Los_Angeles)
   - **Google Project**: Select the project you created in Step 1
4. Click **"Create"**

## Step 4: Create Intents

You need to create the following intents. For each intent:

### Intent 1: Show Projects

1. Click **"Create Intent"** (left sidebar)
2. **Intent Name**: `show-projects`
3. **Training Phrases** (add these one by one):
   ```
   Show my projects
   Display my projects
   What projects do I have
   Show projects
   List my projects
   What are my projects
   Show all projects
   Display all projects
   ```
4. Scroll down to **"Fulfillment"** section
5. Enable **"Enable webhook call for this intent"**
6. Click **"Save"**

### Intent 2: Filter Projects by Technology

1. Click **"Create Intent"**
2. **Intent Name**: `filter-projects`
3. **Training Phrases**:
   ```
   Show my Python projects
   Display React projects
   What Django projects do I have
   Show me TypeScript projects
   Display Flask projects
   Show AWS projects
   What Node.js projects do I have
   Show MongoDB projects
   Display Java projects
   Show Neo4j projects
   ```
4. **Parameters** section:
   - Click **"Add Parameter"**
   - **Parameter Name**: `technology`
   - **Entity**: `@sys.any` (or create custom entity - see below)
   - **Required**: ✅ Check this
   - **Value**: `$technology` (auto-filled)
5. **Fulfillment**: Enable **"Enable webhook call for this intent"**
6. Click **"Save"**

### Intent 3: Show Skills

1. Click **"Create Intent"**
2. **Intent Name**: `show-skills`
3. **Training Phrases**:
   ```
   Show my skills
   What skills do I have
   Display my skills
   List my skills
   Show all skills
   What are my skills
   ```
4. **Parameters** (optional):
   - **Parameter Name**: `category`
   - **Entity**: `@sys.any`
   - **Required**: ❌ Unchecked
5. **Fulfillment**: Enable **"Enable webhook call for this intent"**
6. Click **"Save"**

### Intent 4: Show Skills by Category

1. Click **"Create Intent"**
2. **Intent Name**: `show-skills-category`
3. **Training Phrases**:
   ```
   Show frontend skills
   Display backend skills
   What programming skills do I have
   Show cloud technologies
   Display database skills
   What tools do I use
   Show server technologies
   Display client technologies
   ```
4. **Parameters**:
   - **Parameter Name**: `category`
   - **Entity**: `@sys.any`
   - **Required**: ✅ Checked
5. **Fulfillment**: Enable **"Enable webhook call for this intent"**
6. Click **"Save"**

### Intent 5: Show About

1. Click **"Create Intent"**
2. **Intent Name**: `show-about`
3. **Training Phrases**:
   ```
   Tell me about yourself
   Show about section
   Who are you
   Display about
   Tell me about you
   What is your background
   Show your background
   ```
4. **Fulfillment**: Enable **"Enable webhook call for this intent"**
5. Click **"Save"**

### Intent 6: Show Contact

1. Click **"Create Intent"**
2. **Intent Name**: `show-contact`
3. **Training Phrases**:
   ```
   Show contact information
   How can I contact you
   Display contact
   Show your contact
   What is your contact
   Show contact details
   How to reach you
   ```
4. **Fulfillment**: Enable **"Enable webhook call for this intent"**
5. Click **"Save"**

### Intent 7: Go Home (Optional)

1. Click **"Create Intent"**
2. **Intent Name**: `show-home`
3. **Training Phrases**:
   ```
   Go home
   Take me home
   Show home
   Go to home page
   Display home
   ```
4. **Fulfillment**: Enable **"Enable webhook call for this intent"**
5. Click **"Save"**

## Step 5: Create Custom Entity (Optional but Recommended)

For better technology recognition:

1. Click **"Entities"** (left sidebar)
2. Click **"Create Entity"**
3. **Entity Name**: `Technology`
4. **Add entries**:
   ```
   Python
   React
   Node.js
   JavaScript
   TypeScript
   Django
   Flask
   MySQL
   MongoDB
   AWS
   Angular
   PHP
   Java
   Neo4j
   Vue.js
   Next.js
   ```
5. Click **"Save"**

Then update the `filter-projects` intent to use `@Technology` instead of `@sys.any` for the technology parameter.

## Step 6: Configure Webhook Fulfillment

### For Local Testing (using ngrok):

1. Install ngrok: [https://ngrok.com/download](https://ngrok.com/download)
2. Start your backend: `make up` or `docker compose up -d`
3. Run ngrok: `ngrok http 3001`
4. Copy the HTTPS URL (e.g., `https://abc123.ngrok.io`)

### Configure in Dialogflow:

1. In Dialogflow, go to **"Fulfillment"** (left sidebar)
2. Enable **"Webhook"**
3. Enter **URL**: `https://your-ngrok-url.ngrok.io/api/webhook/dialogflow`
   - Replace with your actual ngrok URL
4. Click **"Save"**

### For Production:

1. Use your production backend URL
2. Enter **URL**: `https://your-backend-domain.com/api/webhook/dialogflow`
3. Ensure your backend has SSL certificate (HTTPS)
4. Click **"Save"**

## Step 7: Enable Webhook for Each Intent

For each intent you created (show-projects, filter-projects, show-skills, etc.):

1. Open the intent
2. Scroll to **"Fulfillment"** section
3. Enable **"Enable webhook call for this intent"**
4. Click **"Save"**

## Step 8: Set Up Google Assistant Integration

1. In Dialogflow, go to **"Integrations"** (left sidebar)
2. Find **"Google Assistant"** and click it
3. Click **"Test"** button
4. This opens **Google Actions Console**

### In Google Actions Console:

1. **Project Settings**:
   - Fill in **Project Name**: Portfolio Voice Control
   - **Default language**: English (United States)

2. **Invocation**:
   - **Display Name**: My Portfolio (or any name you prefer)
   - This is what users say: "Hey Google, talk to My Portfolio"

3. **Privacy Policy** (required):
   - Add a privacy policy URL (can be a simple page on your website)

4. **Account Linking** (optional):
   - Skip for now unless you need user authentication

5. Click **"Save"** and **"Submit"**

## Step 9: Test in Dialogflow Console

1. In Dialogflow, go to **"Try it now"** (right panel)
2. Type or say: "Show my projects"
3. You should see:
   - Intent recognized: `show-projects`
   - Response from webhook
   - Check the **"Fulfillment"** tab to see webhook response

## Step 10: Test with Google Assistant

### On Your Phone:

1. Open **Google Assistant** app
2. Say: **"Hey Google, talk to [Your Invocation Name]"**
   - Example: "Hey Google, talk to My Portfolio"
3. Wait for confirmation
4. Then try commands:
   - "Show my projects"
   - "Display my Python projects"
   - "What skills do I have"

### On Google Home Device:

1. Say: **"Hey Google, talk to [Your Invocation Name]"**
2. Wait for confirmation
3. Try voice commands

## Step 11: Verify Webhook is Working

1. Check your backend logs:
   ```bash
   docker compose logs -f backend
   ```
2. You should see webhook requests when testing
3. Check your website - it should update when commands are received

## Intent Summary

Here's a quick reference of all intents:

| Intent Name | Purpose | Key Phrases |
|------------|---------|-------------|
| `show-projects` | Show all projects | "Show my projects" |
| `filter-projects` | Filter by technology | "Show Python projects" |
| `show-skills` | Show all skills | "What skills do I have" |
| `show-skills-category` | Filter skills by category | "Show backend skills" |
| `show-about` | Show about section | "Tell me about yourself" |
| `show-contact` | Show contact info | "Show contact information" |
| `show-home` | Go to home | "Go home" |

## Troubleshooting

### Webhook Not Receiving Requests

1. **Check URL is correct**: Must be HTTPS in production
2. **Verify backend is running**: `curl http://localhost:3001/health`
3. **Check CORS settings**: Backend should allow Dialogflow origin
4. **View backend logs**: `docker compose logs backend`

### Intent Not Recognized

1. **Add more training phrases**: More phrases = better recognition
2. **Check spelling**: Ensure phrases match common speech patterns
3. **Test in Dialogflow console first**: Use "Try it now" panel

### Voice Commands Not Updating Website

1. **Check WebSocket connection**: Look for connection indicator on website
2. **Verify webhook is enabled**: Check fulfillment settings for each intent
3. **Check backend logs**: Look for webhook calls and WebSocket emissions
4. **Test webhook manually**:
   ```bash
   curl -X POST http://localhost:3001/api/webhook/test
   ```

### Google Assistant Not Responding

1. **Wait 5-10 minutes**: Changes can take time to propagate
2. **Clear Google Assistant cache**: Restart the app
3. **Check Actions Console**: Ensure project is properly configured
4. **Verify invocation name**: Say it exactly as configured

## Production Deployment

### Update Webhook URL

1. Deploy your backend with HTTPS
2. Update Dialogflow fulfillment URL to production URL
3. Test all intents again

### Security Considerations

1. **Add webhook authentication** (recommended):
   - Add secret token verification in backend
   - Configure in Dialogflow fulfillment headers

2. **Rate limiting**: Consider adding rate limits to webhook endpoint

3. **SSL Certificate**: Must use HTTPS for production

## Quick Test Commands

Once set up, try these:

- "Hey Google, talk to My Portfolio"
- "Show my projects"
- "Display my Python projects"
- "What skills do I have"
- "Show backend skills"
- "Tell me about yourself"
- "Show contact information"

## Next Steps

1. Test all intents thoroughly
2. Add more training phrases for better recognition
3. Monitor backend logs for webhook calls
4. Update website content as needed
5. Share your voice-controlled portfolio!

---

**Need Help?** Check backend logs: `docker compose logs -f backend`

