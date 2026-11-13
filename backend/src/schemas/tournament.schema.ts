import { z } from 'zod'

export const EVENT_KINDS = [
  'SINGLES_MEN',
  'SINGLES_WOMEN',
  'DOUBLES_MEN',
  'DOUBLES_WOMEN',
  'MIXED_DOUBLES'
] as const

export type EventKindInput = (typeof EVENT_KINDS)[number]

export const EVENT_KIND_LABELS: Record<EventKindInput, string> = {
  SINGLES_MEN: 'Singles — Men',
  SINGLES_WOMEN: 'Singles — Women',
  DOUBLES_MEN: 'Doubles — Men',
  DOUBLES_WOMEN: 'Doubles — Women',
  MIXED_DOUBLES: 'Mixed doubles'
}

export const TournamentIdSchema = z.object({
  id: z.coerce.number().int().positive()
})

export const CreateEventSchema = z.object({
  kind: z.enum(EVENT_KINDS)
})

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
