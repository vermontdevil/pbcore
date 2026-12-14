import { z } from 'zod'

export const EVENT_KINDS = ['SINGLES', 'SKINNY_SINGLES', 'DOUBLES', 'MIXED_DOUBLES'] as const

export type EventKindInput = (typeof EVENT_KINDS)[number]

export const PLAY_TO_OPTIONS = [11, 15, 21] as const
export const WIN_BY_OPTIONS = [1, 2] as const

export const TournamentIdSchema = z.object({
  id: z.coerce.number().int().positive()
})

export const CreateEventSchema = z
  .object({
    name: z.string().trim().min(1, 'Event name is required'),
    kind: z.enum(EVENT_KINDS),

    // Age restriction: minimum age only. Omit for no restriction.
    ageMin: z.number().int().min(0).max(120).optional(),

    // DUPR restriction. One value = a maximum rating. Two values = a range.
    ratingMin: z.number().min(0).max(8).optional(),
    ratingMax: z.number().min(0).max(8).optional(),

    // Omit for unlimited entries.
    maxEntries: z.number().int().min(2).optional(),

    playTo: z
      .number()
      .refine((value) => (PLAY_TO_OPTIONS as readonly number[]).includes(value), 'Play to must be 11, 15, or 21')
      .default(11),
    winBy: z
      .number()
      .refine((value) => (WIN_BY_OPTIONS as readonly number[]).includes(value), 'Win by must be 1 or 2')
      .default(2)
  })
  .refine(
    (data) => data.ratingMin === undefined || data.ratingMax === undefined || data.ratingMin <= data.ratingMax,
    { message: 'The minimum DUPR cannot be higher than the maximum', path: ['ratingMin'] }
  )

export type CreateEventInput = z.infer<typeof CreateEventSchema>

export const TournamentSchema = z
  .object({
    name: z.string().min(1, 'Tournament name is required'),
    description: z.string().optional(),

    startDate: z.string().min(1, 'Start date is required'),
    endDate: z.string().optional(),

    locationName: z.string().optional(),
    address: z.string().optional(),
    city: z.string().optional(),
    state: z.string().optional(),
    postalCode: z.string().optional(),

    numberOfCourts: z.number().int().positive().optional(),
    entryFee: z.number().min(0).optional(),

    tournamentDirectorName: z.string().optional(),
    podCaptains: z.string().optional(),

    sanctioned: z.boolean().default(false),
    sanctioningOrganization: z.enum(['USAPA', 'PPA']).optional(),

    ratingRequired: z.boolean().default(false),
    ratingOrganizations: z.array(z.enum(['DUPR', 'VAIR'])).default([]),

    reportScores: z.boolean().default(false),
    reportingOrganization: z.enum(['DUPR', 'VAIR']).optional()
  })
  .refine((data) => !data.ratingRequired || data.ratingOrganizations.length > 0, {
    message: 'Select at least one rating organization when rating is required',
    path: ['ratingOrganizations']
  })
  .refine((data) => !data.sanctioned || !!data.sanctioningOrganization, {
    message: 'Select a sanctioning organization when the tournament is sanctioned',
    path: ['sanctioningOrganization']
  })
  .refine((data) => !data.reportScores || !!data.reportingOrganization, {
    message: 'Select which organization to report scores to',
    path: ['reportingOrganization']
  })

export type TournamentInput = z.infer<typeof TournamentSchema>
