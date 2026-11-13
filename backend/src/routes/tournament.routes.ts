import { FastifyInstance } from 'fastify'
import {
  createEventHandler,
  createTournamentHandler,
  getTournamentHandler,
  getTournamentsHandler
} from '../controllers/tournament.controller'
import { verifyAuth } from '../middleware/auth'

async function tournamentRoutes(app: FastifyInstance) {
  app.post('/', async (request, reply) => {
    await verifyAuth(request, reply)
    if (!reply.sent) {
      return createTournamentHandler(request, reply)
    }
  })

  app.get('/', async (request, reply) => {
    await verifyAuth(request, reply)
    if (!reply.sent) {
      return getTournamentsHandler(request, reply)
    }
  })

  app.get('/:id', async (request, reply) => {
    await verifyAuth(request, reply)
    if (!reply.sent) {
      return getTournamentHandler(request, reply)
    }
  })

  app.post('/:id/events', async (request, reply) => {
    await verifyAuth(request, reply)
    if (!reply.sent) {
      return createEventHandler(request, reply)
    }
  })
}

export default tournamentRoutes
