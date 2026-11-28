import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import type { PersistenceConnectionPort } from '../../../../application/ports/outbound/persistence-connection.port.js';
import { db } from '../../../../prisma/db.js';

@Injectable()
export class PrismaConnectionService
  implements PersistenceConnectionPort, OnModuleInit, OnModuleDestroy
{
  private readonly logger = new Logger(PrismaConnectionService.name);

  async onModuleInit(): Promise<void> {
    await this.verifyConnection();
    this.logger.log('MongoDB connection verified');
  }

  async onModuleDestroy(): Promise<void> {
    await db.close();
  }

  async verifyConnection(): Promise<void> {
    if (!process.env.MONGODB_URL) {
      throw new Error('MONGODB_URL is required');
    }
    await db.orm.agents.all();
  }
}