export type NewUserRecord = {
  firstname: string;
  dob: Date;
  address: string | null;
  phoneNumber: string | null;
  state: string | null;
  zipCode: string | null;
  email: string | null;
  gender: string | null;
  userType: string | null;
  agentId: string;
  accountId: string;
};

export type NewPolicyRecord = {
  policyNumber: string;
  policyStartDate: Date;
  policyEndDate: Date;
  userId: string;
  policyCategoryId: string;
  policyCarrierId: string;
};

/** Worker-scoped upload writes and lookups (AD-3 / AD-8). */
export interface PolicyUploadPersistencePort {
  policyExists(policyNumber: string): Promise<boolean>;
  findUserIdByFirstname(firstname: string): Promise<string | null>;
  findOrCreateAgent(name: string): Promise<string>;
  findOrCreateAccount(name: string): Promise<string>;
  findOrCreateCategory(name: string): Promise<string>;
  findOrCreateCarrier(name: string): Promise<string>;
  createUser(record: NewUserRecord): Promise<string>;
  createPolicy(record: NewPolicyRecord): Promise<void>;
}