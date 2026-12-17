import { Module } from '@nestjs/common';

import { Encrypter } from '@/core/cryptography/encrypter.js';
import { HashComparer } from '@/core/cryptography/hash-comparer.js';
import { HashGenerator } from '@/core/cryptography/hash-generator.js';
import { EnvService } from '@/infrastructure/env/env.service.js';

import { createHasher } from './create-hasher.js';
import { JwtEncrypter } from './jwt-encrypter.js';

/**
 * Liga as ports de criptografia aos adapters. `HashComparer` usa
 * `useExisting`: é a MESMA instância do `HashGenerator`, então gerar e
 * comparar nunca divergem de algoritmo/custo.
 *
 * Exporta só as ports — o resto da aplicação nunca alcança `bcrypt` ou o
 * `JwtService` diretamente. O `JwtService` vem do `AuthModule` (global).
 */
@Module({
  providers: [
    { provide: HashGenerator, inject: [EnvService], useFactory: createHasher },
    { provide: HashComparer, useExisting: HashGenerator },
    { provide: Encrypter, useClass: JwtEncrypter },
  ],
  exports: [HashGenerator, HashComparer, Encrypter],
})
export class CryptographyModule {}
