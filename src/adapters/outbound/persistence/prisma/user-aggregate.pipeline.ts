/** CAP-3: users with agent/account names and nested policies (category/carrier names). */
const userAggregateEnrichmentStages = [
  {
    $lookup: {
      from: 'agents',
      localField: 'agentId',
      foreignField: '_id',
      as: 'agentRows',
    },
  },
  {
    $lookup: {
      from: 'accounts',
      localField: 'accountId',
      foreignField: '_id',
      as: 'accountRows',
    },
  },
  {
    $lookup: {
      from: 'policies',
      localField: '_id',
      foreignField: 'userId',
      as: 'policyRows',
      pipeline: [
        {
          $lookup: {
            from: 'policy_categories',
            localField: 'policyCategoryId',
            foreignField: '_id',
            as: 'categoryRows',
          },
        },
        {
          $lookup: {
            from: 'policy_carriers',
            localField: 'policyCarrierId',
            foreignField: '_id',
            as: 'carrierRows',
          },
        },
        {
          $project: {
            policyNumber: 1,
            policyStartDate: 1,
            policyEndDate: 1,
            categoryName: { $arrayElemAt: ['$categoryRows.name', 0] },
            companyName: { $arrayElemAt: ['$carrierRows.name', 0] },
          },
        },
      ],
    },
  },
  {
    $project: {
      firstname: 1,
      dob: 1,
      address: 1,
      phoneNumber: 1,
      state: 1,
      zipCode: 1,
      email: 1,
      gender: 1,
      userType: 1,
      agentName: { $arrayElemAt: ['$agentRows.name', 0] },
      accountName: { $arrayElemAt: ['$accountRows.name', 0] },
      policies: '$policyRows',
    },
  },
] as const;

/** Paginate on users before enrichment so lookups run on one page only. */
export const buildUserAggregateLookupPipeline = (
  skip: number,
  limit: number,
): Record<string, unknown>[] => [
  { $sort: { firstname: 1, _id: 1 } },
  { $skip: skip },
  { $limit: limit },
  ...userAggregateEnrichmentStages,
];