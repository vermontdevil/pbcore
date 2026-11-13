import { Prisma } from '@prisma/client'
import { prisma } from '../utils/prisma'
import { EVENT_KIND_LABELS, EventKindInput, TournamentInput } from '../schemas/tournament.schema'

export class TournamentAccessError extends Error {
  statusCode: 403 | 404

  constructor(statusCode: 403 | 404, message: string) {
    super(message)
    this.name = 'TournamentAccessError'
    this.statusCode = statusCode
  }
}

export class DuplicateEventKindError extends Error {
  constructor() {
    super('This event type is already on the tournament')
    this.name = 'DuplicateEventKindError'
  }
}

export async function createTournament(data: TournamentInput & { createdBy: string }) {
  return prisma.$transaction(async (tx) => {
    const tournament = await tx.tournament.create({
      data: {
        name: data.name,
        description: data.description ?? null,
        startDate: new Date(data.startDate),
        endDate: data.endDate ? new Date(data.endDate) : null,
        locationName: data.locationName ?? null,
        address: data.address ?? null,
        city: data.city ?? null,
        state: data.state ?? null,
        postalCode: data.postalCode ?? null,
        numberOfCourts: data.numberOfCourts ?? null,
        entryFee: data.entryFee ?? null,
        tournamentDirectorName: data.tournamentDirectorName ?? null,
        podCaptains: data.podCaptains ?? null,
        sanctioned: data.sanctioned,
        sanctioningOrganization: data.sanctioningOrganization ?? null,
        ratingRequired: data.ratingRequired,
        ratingOrganizations: data.ratingOrganizations,
        reportScores: data.reportScores,
        reportingOrganization: data.reportingOrganization ?? null,
        createdBy: data.createdBy
      }
    })

    const creator = await tx.user.findUnique({ where: { id: data.createdBy } })
    if (creator && !creator.roles.includes('TOURNAMENT_DIRECTOR')) {
      await tx.user.update({
        where: { id: data.createdBy },
        data: { roles: { set: [...creator.roles, 'TOURNAMENT_DIRECTOR'] } }
      })
    }

    return tournament
  })
}

export async function getOwnedTournament(id: number, userId: string) {
  const tournament = await prisma.tournament.findUnique({
    where: { id },
    include: {
      events: {
        orderBy: { createdAt: 'asc' }
      }
    }
  })

  if (!tournament) {
    throw new TournamentAccessError(404, 'Tournament not found')
  }

  if (tournament.createdBy !== userId) {
    throw new TournamentAccessError(403, 'You do not have access to this tournament')
  }

  return tournament
}

export async function createTournamentEvent(tournamentId: number, userId: string, kind: EventKindInput) {
  const tournament = await getOwnedTournament(tournamentId, userId)

  if (tournament.events.some((event) => event.kind === kind)) {
    throw new DuplicateEventKindError()
  }

  try {
    return await prisma.event.create({
      data: {
        tournamentId,
        kind,
        name: EVENT_KIND_LABELS[kind]
      }
    })
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      throw new DuplicateEventKindError()
    }
    throw error
  }
}
