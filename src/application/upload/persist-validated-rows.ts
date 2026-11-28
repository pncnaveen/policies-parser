import type { PolicyFileRow } from '../../domain/policy-file/canonical-columns.js';
import { parseCalendarDate } from '../../domain/policy-file/parse-dates.js';
import { isRowSkippable } from '../../domain/policy-file/validate-rows.js';
import type { PolicyUploadPersistencePort } from '../ports/outbound/policy-upload-persistence.port.js';

const optional = (value: string): string | null => {
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
};

export const persistValidatedRows = async (
  rows: PolicyFileRow[],
  repo: PolicyUploadPersistencePort,
): Promise<number> => {
  let inserted = 0;
  for (const row of rows) {
    if (isRowSkippable(row)) {
      continue;
    }
    const policyNumber = row.policy_number.trim();
    if (await repo.policyExists(policyNumber)) {
      continue;
    }

    const agentId = await repo.findOrCreateAgent(row.agent.trim());
    const accountId = await repo.findOrCreateAccount(row.account_name.trim());
    const categoryId = await repo.findOrCreateCategory(row.category_name.trim());
    const carrierId = await repo.findOrCreateCarrier(row.company_name.trim());

    const firstname = row.firstname.trim();
    let userId = await repo.findUserIdByFirstname(firstname);
    if (!userId) {
      userId = await repo.createUser({
        firstname,
        dob: parseCalendarDate(row.dob)!,
        address: optional(row.address),
        phoneNumber: optional(row.phone),
        state: optional(row.state),
        zipCode: optional(row.zip),
        email: optional(row.email),
        gender: optional(row.gender),
        userType: optional(row.userType),
        agentId,
        accountId,
      });
    }

    await repo.createPolicy({
      policyNumber,
      policyStartDate: parseCalendarDate(row.policy_start_date)!,
      policyEndDate: parseCalendarDate(row.policy_end_date)!,
      userId,
      policyCategoryId: categoryId,
      policyCarrierId: carrierId,
    });
    inserted += 1;
  }
  return inserted;
};