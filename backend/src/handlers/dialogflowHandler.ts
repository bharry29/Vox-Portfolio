import { getSocketIO } from '../websocket/socketHandler'

interface DialogflowRequest {
  queryResult?: {
    intent?: {
      displayName?: string
    }
    queryText?: string
    parameters?: Record<string, any>
  }
  originalDetectIntentRequest?: {
    source?: string
  }
}

interface DialogflowResponse {
  fulfillmentText?: string
  fulfillmentMessages?: Array<{
    text?: {
      text?: string[]
    }
  }>
}

export async function handleDialogflowWebhook(
  body: DialogflowRequest
): Promise<DialogflowResponse> {
  const io = getSocketIO()
  const intent = body.queryResult?.intent?.displayName || ''
  const queryText = body.queryResult?.queryText || ''
  const parameters = body.queryResult?.parameters || {}

  console.log('Received Dialogflow webhook:', { intent, queryText, parameters })

  let updateType = ''
  let command = queryText
  let payload: any = {}

  // Process different intents
  switch (intent.toLowerCase()) {
    case 'show-projects':
    case 'filter-projects':
      updateType = 'filter-projects'
      const technology = parameters.technology || parameters.tech || ''
      if (technology) {
        payload = { technology: String(technology).toLowerCase() }
      }
      break

    case 'show-skills':
    case 'display-skills':
      updateType = 'show-skills'
      const category = parameters.category || ''
      if (category) {
        payload = { category: String(category).toLowerCase() }
      }
      break

    case 'show-about':
    case 'display-about':
      updateType = 'show-about'
      break

    case 'show-contact':
    case 'display-contact':
      updateType = 'show-contact'
      break

    case 'show-home':
    case 'go-home':
      updateType = 'show-home'
      break

    default:
      // Try to infer from query text
      const lowerQuery = queryText.toLowerCase()
      if (lowerQuery.includes('project')) {
        updateType = 'filter-projects'
        // Extract technology from query
        const techs = ['python', 'react', 'node', 'javascript', 'typescript', 'vue', 'next']
        const foundTech = techs.find((tech) => lowerQuery.includes(tech))
        if (foundTech) {
          payload = { technology: foundTech }
        }
      } else if (lowerQuery.includes('skill')) {
        updateType = 'show-skills'
        if (lowerQuery.includes('frontend')) {
          payload = { category: 'frontend' }
        } else if (lowerQuery.includes('backend')) {
          payload = { category: 'backend' }
        } else if (lowerQuery.includes('tool')) {
          payload = { category: 'tools' }
        }
      } else if (lowerQuery.includes('about')) {
        updateType = 'show-about'
      } else if (lowerQuery.includes('contact')) {
        updateType = 'show-contact'
      }
  }

  // Emit WebSocket event to all connected clients
  if (updateType && io) {
    io.emit('content-update', {
      type: updateType,
      command: command,
      payload: payload,
      timestamp: new Date().toISOString(),
    })

    console.log(`Emitted content-update: ${updateType}`)
  }

  // Return response to Dialogflow
  const responseText = getResponseText(updateType, payload)
  return {
    fulfillmentText: responseText,
    fulfillmentMessages: [
      {
        text: {
          text: [responseText],
        },
      },
    ],
  }
}

function getResponseText(updateType: string, payload: any): string {
  switch (updateType) {
    case 'filter-projects':
      if (payload.technology) {
        return `Showing projects with ${payload.technology}.`
      }
      return 'Showing all projects.'
    case 'show-skills':
      if (payload.category) {
        return `Displaying ${payload.category} skills.`
      }
      return 'Displaying all skills.'
    case 'show-about':
      return 'Showing about section.'
    case 'show-contact':
      return 'Showing contact information.'
    case 'show-home':
      return 'Navigating to home.'
    default:
      return 'Command received and processed.'
  }
}

