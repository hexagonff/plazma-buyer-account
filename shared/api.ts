import { z } from 'zod'

export const healthResponseSchema = z.strictObject({
  status: z.literal('ok'),
})

export const apiErrorSchema = z.strictObject({
  error: z.strictObject({
    code: z.string().min(1),
    message: z.string().min(1),
  }),
})

export type HealthResponse = z.infer<typeof healthResponseSchema>
export type ApiError = z.infer<typeof apiErrorSchema>
