/** Verifies MongoDB reachability via the persistence adapter (story 1). */
export interface PersistenceConnectionPort {
  verifyConnection(): Promise<void>;
}