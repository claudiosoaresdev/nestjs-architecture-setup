import { Module } from '@nestjs/common';

import { AuthModule } from './infrastructure/auth/auth.module.js';
import { CacheModule } from './infrastructure/cache/cache.module.js';
import { EnvModule } from './infrastructure/env/env.module.js';
import { EventsModule } from './infrastructure/events/events.module.js';
import { HttpModule } from './infrastructure/http/http.module.js';
import { MailerModule } from './infrastructure/mailer/mailer.module.js';
import { StorageModule } from './infrastructure/storage/storage.module.js';

@Module({
  imports: [
    EnvModule,
    AuthModule,
    CacheModule,
    MailerModule,
    StorageModule,
    EventsModule,
    HttpModule,
  ],
})
export class AppModule {}
