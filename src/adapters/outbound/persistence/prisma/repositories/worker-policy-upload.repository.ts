import type {
  NewPolicyRecord,
  NewUserRecord,
  PolicyUploadPersistencePort,
} from '../../../../../application/ports/outbound/policy-upload-persistence.port.js';
import type { createDb } from '../../../../../prisma/db.js';

type WorkerDb = ReturnType<typeof createDb>;

export class WorkerPolicyUploadRepository implements PolicyUploadPersistencePort {
  constructor(private readonly workerDb: WorkerDb) {}

  private get orm() {
    return this.workerDb.orm;
  }

  async policyExists(policyNumber: string): Promise<boolean> {
    const row = await this.orm.policies
      .where({ policyNumber })
      .first();
    return row !== null;
  }

  async findUserIdByFirstname(firstname: string): Promise<string | null> {
    const row = await this.orm.users.where({ firstname }).first();
    return row ? String(row.id) : null;
  }

  async findOrCreateAgent(name: string): Promise<string> {
    const row = await this.orm.agents
      .where({ name })
      .upsert({ create: { name }, update: {} });
    return String(row.id);
  }

  async findOrCreateAccount(name: string): Promise<string> {
    const row = await this.orm.accounts
      .where({ name })
      .upsert({ create: { name }, update: {} });
    return String(row.id);
  }

  async findOrCreateCategory(name: string): Promise<string> {
    const row = await this.orm.policy_categories
      .where({ name })
      .upsert({ create: { name }, update: {} });
    return String(row.id);
  }

  async findOrCreateCarrier(name: string): Promise<string> {
    const row = await this.orm.policy_carriers
      .where({ name })
      .upsert({ create: { name }, update: {} });
    return String(row.id);
  }

  async createUser(record: NewUserRecord): Promise<string> {
    const created = await this.orm.users.create({
      firstname: record.firstname,
      dob: record.dob,
      address: record.address,
      phoneNumber: record.phoneNumber,
      state: record.state,
      zipCode: record.zipCode,
      email: record.email,
      gender: record.gender,
      userType: record.userType,
      agentId: record.agentId,
      accountId: record.accountId,
    });
    return String(created.id);
  }

  async createPolicy(record: NewPolicyRecord): Promise<void> {
    await this.orm.policies.create({
      policyNumber: record.policyNumber,
      policyStartDate: record.policyStartDate,
      policyEndDate: record.policyEndDate,
      userId: record.userId,
      policyCategoryId: record.policyCategoryId,
      policyCarrierId: record.policyCarrierId,
    });
  }
}