export type User = {
  id: string;
  firstname: string;
  dob: string;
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