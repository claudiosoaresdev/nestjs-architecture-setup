import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

import { Encrypter } from '@/core/cryptography/encrypter.js';

/**
 * Emite o access token (RS256). Algoritmo, chave e prazo vêm das opções do
 * `JwtModule` registrado no `AuthModule` — este adapter é fino de propósito.
 */
@Injectable()
export class JwtEncrypter implements Encrypter {
  constructor(private readonly jwtService: JwtService) {}

  encrypt(payload: Record<string, unknown>): Promise<string> {
    return this.jwtService.signAsync(payload);
  }
}
