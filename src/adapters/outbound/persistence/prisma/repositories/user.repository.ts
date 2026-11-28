import { Injectable } from '@nestjs/common';
import type { UserPersistencePort } from '../../../../../application/ports/outbound/user-persistence.port.js';
import type { User } from '../../../../../domain/entities/user.js';
import { db } from '../../../../../prisma/db.js';
import { mapUser } from '../mappers.js';

@Injectable()
export class PrismaUserRepository implements UserPersistencePort {
  readonly ready = true as const;

  async count(): Promise<number> {
    return (await db.orm.users.all()).length;
  }

  async findAll(): Promise<User[]> {
    const rows = await db.orm.users.all();
    return rows.map(mapUser);
  }
}