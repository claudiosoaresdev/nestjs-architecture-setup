import {
  Controller,
  Get,
  HttpCode,
  ServiceUnavailableException,
} from '@nestjs/common';

import { Public } from '@/infrastructure/auth/public.decorator.js';
import { PrismaService } from '@/infrastructure/database/prisma/prisma.service.js';

/**
 * Health check do load balancer (Render `healthCheckPath`). Público e barato:
 * só prova que o processo responde e que o banco aceita `SELECT 1`.
 */
@Public()
@Controller('health')
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  @HttpCode(200)
  async check(): Promise<{ status: 'ok' }> {
    try {
      await this.prisma.$queryRaw`SELECT 1`;
    } catch {
      throw new ServiceUnavailableException({ status: 'error' });
    }

    return { status: 'ok' };
  }
}
