import type { Response } from 'supertest';

/**
 * Confere o envelope padrão de erro: status HTTP, `code` estável e mensagem.
 * 401 sempre traz `WWW-Authenticate: Bearer`.
 */
export function expectApiError(
  response: Response,
  status: number,
  code: string,
): void {
  expect(response.status).toBe(status);
  expect(response.body).toMatchObject({
    statusCode: status,
    code,
    message: expect.any(String),
  });

  if (status === 401) {
    expect(response.headers['www-authenticate']).toBe('Bearer');
  }
}
