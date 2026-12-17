import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import type { Env } from './env.js';

/**
 * Facade tipada sobre o ambiente já validado. Nenhum consumidor lê
 * `process.env`: chave inexistente é erro de compilação.
 */
@Injectable()
export class EnvService {
  constructor(private readonly configService: ConfigService<Env, true>) {}

  get<K extends keyof Env>(key: K): Env[K] {
    return this.configService.get(key, { infer: true });
  }
}
