import { Injectable } from '@nestjs/common';
import type { UserPersistencePort } from '../../../../../application/ports/outbound/user-persistence.port.js';
import type { AggregateUsersPageQuery } from '../../../../../application/read-models/aggregate-page.js';
import type { UserAggregateBundlePage } from '../../../../../application/read-models/user-for-aggregate-read.js';
import type { User } from '../../../../../domain/entities/user.js';
import { db } from '../../../../../prisma/db.js';
import { buildUserAggregateLookupPipeline } from '../user-aggregate.pipeline.js';
import { mapUser, mapUserAggregateBundleFromRaw } from '../mappers.js';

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

  async findByFirstname(firstname: string): Promise<User | null> {
    const row = await db.orm.users.where({ firstname }).first();
    return row ? mapUser(row) : null;
  }

  private async countUsersInStore(): Promise<number> {
    const plan = db.raw
      .collection('users')
      .aggregate([{ $count: 'total' }])
      .build();
    const runtime = await db.runtime();
    const rows = (await runtime.query(plan)) as { total: number }[];
    return rows[0]?.total ?? 0;
  }

  async findAllForAggregate(
    query: AggregateUsersPageQuery,
  ): Promise<UserAggregateBundlePage> {
    const skip = (query.page - 1) * query.limit;
    const pipeline = buildUserAggregateLookupPipeline(skip, query.limit);
    const dataPlan = db.raw.collection('users').aggregate(pipeline).build();
    const runtime = await db.runtime();

    const [total, rows] = await Promise.all([
      this.countUsersInStore(),
      runtime.query(dataPlan),
    ]);

    const typedRows = rows as Parameters<typeof mapUserAggregateBundleFromRaw>[0][];

    return {
      items: typedRows.map(mapUserAggregateBundleFromRaw),
      page: query.page,
      limit: query.limit,
      total,
    };
  }
}