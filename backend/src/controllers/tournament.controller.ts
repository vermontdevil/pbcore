import { FastifyRequest, FastifyReply } from 'fastify'
import {
  createTournament,
  createTournamentEvent,
  DuplicateEventKindError,
  getOwnedTournament,
  TournamentAccessError
} from '../services/tournament.service'
import { CreateEventSchema, TournamentIdSchema, TournamentSchema } from '../schemas/tournament.schema'
import { z } from 'zod'

export async function createTournamentHandler(
  request: FastifyRequest,
  reply: FastifyReply
) {
  try {
    if (!request.user) {
      return reply.status(401).send({ error: 'Unauthorized' })
    }

    const body = TournamentSchema.parse(request.body)

    const tournament = await createTournament({
      ...body,
      createdBy: request.user.id
    })

    return reply.status(201).send(tournament)
  } catch (error) {
    if (error instanceof z.ZodError) {
      return reply.status(400).send({ error: error.issues })
    }
    request.log.error(error)
    return reply.status(500).send({ error: 'Failed to create tournament' })
  }
}

export async function getTournamentsHandler(
  request: FastifyRequest,
  reply: FastifyReply
) {
  try {
    if (!request.user) {
      return reply.status(401).send({ error: 'Unauthorized' })
    }

    // Get tournaments created by this user
    const tournaments = await (await import('../db/prisma')).prisma.tournament.findMany({
      where: {
        createdBy: request.user.id
      }
    })

    return reply.send(tournaments)
  } catch (error) {
    request.log.error(error)
    return reply.status(500).send({ error: 'Failed to fetch tournaments' })
  }
}

export async function getTournamentHandler(
  request: FastifyRequest,
  reply: FastifyReply
) {
  try {
    if (!request.user) {
      return reply.status(401).send({ error: 'Unauthorized' })
    }

    const params = TournamentIdSchema.parse(request.params)
    const tournament = await getOwnedTournament(params.id, request.user.id)
    return reply.send(tournament)
  } catch (error) {
    if (error instanceof z.ZodError) {
      return reply.status(400).send({ error: error.issues })
    }
    if (error instanceof TournamentAccessError) {
      return reply.status(error.statusCode).send({ error: error.message })
    }
    request.log.error(error)
    return reply.status(500).send({ error: 'Failed to fetch tournament' })
  }
}

export async function createEventHandler(
  request: FastifyRequest,
  reply: FastifyReply
) {
  try {
    if (!request.user) {
      return reply.status(401).send({ error: 'Unauthorized' })
    }

    const params = TournamentIdSchema.parse(request.params)
    const body = CreateEventSchema.parse(request.body)
    const event = await createTournamentEvent(params.id, request.user.id, body.kind)
    return reply.status(201).send(event)
  } catch (error) {
    if (error instanceof z.ZodError) {
      return reply.status(400).send({ error: error.issues })
    }
    if (error instanceof TournamentAccessError) {
      return reply.status(error.statusCode).send({ error: error.message })
    }
    if (error instanceof DuplicateEventKindError) {
      return reply.status(400).send({ error: error.message })
    }
    request.log.error(error)
    return reply.status(500).send({ error: 'Failed to create event' })
  }
}
