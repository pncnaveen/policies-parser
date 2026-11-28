/** Shared dimension entities keyed by canonical name (Agent, Account, LOB, Carrier). */

export type Agent = {
  id: string;
  name: string;
};

export type Account = {
  id: string;
  name: string;
};

export type PolicyCategory = {
  id: string;
  name: string;
};

export type PolicyCarrier = {
  id: string;
  name: string;
};