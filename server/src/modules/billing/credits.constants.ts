/** Billable AI action → credit cost. Keep in sync with docs + client Billing page. */
export const CREDIT_COSTS = {
  document_ingest: 1,
  chat: 1,
  chat_regenerate: 1,
  compare: 1,
  playbook_run: 2,
  campaign_compose: 2,
  campaign_image: 1,
  insights: 1,
  glossary: 1,
  sensitivity: 1,
  red_flags: 1,
  auto_tag: 1,
  semantic_search: 1,
} as const;

export type CreditAction = keyof typeof CREDIT_COSTS;

export const PLAN_INCLUDED = {
  BASIC: 3,
  PREMIUM: 15,
} as const;

export const TOPUP_PACKS = {
  BASIC: 3,
  PREMIUM: 15,
} as const;

export const LEDGER_REASON = {
  SIGNUP_GRANT: "SIGNUP_GRANT",
  PLAN_GRANT: "PLAN_GRANT",
  TOPUP: "TOPUP",
  CONSUME: "CONSUME",
  REFUND: "REFUND",
  ADMIN_ADJUST: "ADMIN_ADJUST",
} as const;
