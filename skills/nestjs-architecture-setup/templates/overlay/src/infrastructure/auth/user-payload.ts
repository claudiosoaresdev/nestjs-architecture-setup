import { z } from 'zod';

/**
 * Forma do payload do access token. Validada a cada request pela
 * `JwtStrategy`: payload fora de forma é 401, nunca 500.
 */
export const userPayloadSchema = z.object({
  sub: z.string().min(1),
});

export type UserPayload = z.infer<typeof userPayloadSchema>;
