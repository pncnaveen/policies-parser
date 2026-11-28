import { Controller, Get, Inject } from '@nestjs/common';
import type { PersistenceConnectionPort } from '../../../../application/ports/outbound/persistence-connection.port.js';
import { PERSISTENCE_CONNECTION } from '../../../../application/ports/outbound/persistence.tokens.js';

@Controller()
export class HealthController {
  constructor(
    @Inject(PERSISTENCE_CONNECTION)
    private readonly persistence: PersistenceConnectionPort,
  ) {}

  @Get('health')
  async health(): Promise<{ status: string }> {
    await this.persistence.verifyConnection();
    return { status: 'ok' };
  }
}