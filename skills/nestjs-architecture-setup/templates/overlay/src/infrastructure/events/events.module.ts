import { Module } from '@nestjs/common';

import { DatabaseModule } from '@/infrastructure/database/database.module.js';

/**
 * Fiação dos subscribers de domain events.
 *
 * Subscriber que NÃO está nesta lista nunca é instanciado, nunca chama
 * `setupSubscriptions()` e falha em SILÊNCIO — o barramento simplesmente não
 * acha handler. Todo subscriber novo entra aqui:
 *
 *   const SUBSCRIBERS = [OnUserCreated];
 *
 * Não exporta nada: ninguém injeta subscriber; eles existem pelo efeito da
 * instanciação.
 */
export const SUBSCRIBERS = [];

@Module({
  imports: [DatabaseModule],
  providers: [...SUBSCRIBERS],
})
export class EventsModule {}
