export type PolicyResponseItem = {
  policyNumber: string;
  policyStartDate: string;
  policyEndDate: string;
  categoryName: string;
  companyName: string;
  username: string;
};

export type UserAggregateItem = {
  username: string;
  dob: string;
  address: string | null;
  phoneNumber: string | null;
  state: string | null;
  zipCode: string | null;
  email: string | null;
  gender: string | null;
  userType: string | null;
  agentName: string;
  accountName: string;
  count: number;
  policies: PolicyResponseItem[];
};