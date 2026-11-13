import { FastifyRequest, FastifyReply } from 'fastify'
import { prisma } from '../db/prisma'
import { z } from 'zod'

const registerSchema = z.object({
  firstName: z.string().min(1),
  lastName: z.string().min(1)
})

export async function register(request: FastifyRequest, reply: FastifyReply) {
  try {
    if (!request.user) {
      return reply.status(401).send({ error: 'Unauthorized' })
    }

    const body = registerSchema.parse(request.body)
    const { firstName, lastName } = body

    // The Supabase Auth user already exists (created + verified client-side via signUp).
    // This just creates the corresponding application-side profile row.
    const user = await prisma.user.upsert({
      where: { id: request.user.id },
      update: { firstName, lastName },
      create: {
        id: request.user.id,
        email: request.user.email!,
        firstName,
        lastName
      }
    })

    return reply.status(201).send({
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        roles: user.roles
      }
    })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return reply.status(400).send({ error: error.issues })
    }
    return reply.status(500).send({ error: 'Internal server error' })
  }
}

export async function getCurrentUser(request: FastifyRequest, reply: FastifyReply) {
  try {
    if (!request.user) {
      return reply.status(401).send({ error: 'Unauthorized' })
    }

    const user = await prisma.user.findUnique({
      where: { id: request.user.id }
    })

    if (!user) {
      return reply.status(404).send({ error: 'User not found' })
    }

    return reply.send({
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      roles: user.roles
    })
  } catch (error) {
    return reply.status(500).send({ error: 'Internal server error' })
  }
}
