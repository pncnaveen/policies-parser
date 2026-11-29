/** Policy fields for read APIs with category/carrier names resolved at the adapter. */
export type PolicyWithDimensionNames = {
  policyNumber: string;
  policyStartDate: string;
  policyEndDate: string;
  categoryName: string;
  companyName: string;
};
