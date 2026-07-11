/**
 * Canonical CRM lead-status enum for GrowEasy.
 *
 * Keep this list as the single source of truth. It is consumed by the Zod
 * validators, the LLM system prompt, and the OpenAPI docs so that the enum can
 * never drift between the AI instructions and the runtime validation.
 */
export const CRM_STATUS_VALUES = [
  'GOOD_LEAD_FOLLOW_UP',
  'DID_NOT_CONNECT',
  'BAD_LEAD',
  'SALE_DONE',
] as const;

export type CrmStatus = (typeof CRM_STATUS_VALUES)[number];

/**
 * An empty string is an allowed "unset" value: not every incoming lead carries
 * a recognisable status, and forcing a bucket would corrupt the data.
 */
export const CRM_STATUS_WITH_EMPTY = ['', ...CRM_STATUS_VALUES] as const;

export function isCrmStatus(value: string): value is CrmStatus {
  return (CRM_STATUS_VALUES as readonly string[]).includes(value);
}
