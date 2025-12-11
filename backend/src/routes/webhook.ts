import { Router, Request, Response } from 'express'
import { handleDialogflowWebhook } from '../handlers/dialogflowHandler'

const router = Router()

// Google Home / Dialogflow webhook endpoint
router.post('/dialogflow', async (req: Request, res: Response) => {
  try {
    const result = await handleDialogflowWebhook(req.body)
    res.json(result)
  } catch (error) {
    console.error('Webhook error:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
})

// Test endpoint
router.get('/test', (req: Request, res: Response) => {
  res.json({ message: 'Webhook endpoint is working' })
})

export default router

