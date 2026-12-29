import { Router } from 'express'
import { checkInTicket, listEventRegistrations } from '../controllers/checkInController.js'
import { allowRoles, requireAuth } from '../middleware/auth.js'

const router = Router()

router.use(requireAuth, allowRoles('organizer'))
router.post('/check-in', checkInTicket)
router.get('/events/:eventId/registrations', listEventRegistrations)

export default router
