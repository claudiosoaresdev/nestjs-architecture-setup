import type { Encrypter } from '@/core/cryptography/encrypter.js';

/** "Token" legível para assertar o payload em testes unitários. */
export class FakeEncrypter implements Encrypter {
  encrypt(payload: Record<string, unknown>): Promise<string> {
    return Promise.resolve(JSON.stringify(payload));
  }
}
