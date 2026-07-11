/**
 * Canonical `data_source` enum for GrowEasy leads.
 *
 * The empty string is a first-class member: when the AI cannot confidently
 * attribute a lead to a known campaign/source it must emit "" rather than
 * guessing. Keeping "" in the union means the Zod schema accepts it without a
 * special-case `.or(z.literal(''))`.
 */
export const DATA_SOURCE_VALUES = [
  'leads_on_demand',
  'meridian_tower',
  'eden_park',
  'varah_swamy',
  'sarjapur_plots',
  '',
] as const;

export type DataSource = (typeof DATA_SOURCE_VALUES)[number];

/** Non-empty sources — useful for docs / prompt examples. */
export const KNOWN_DATA_SOURCES = DATA_SOURCE_VALUES.filter(
  (value): value is Exclude<DataSource, ''> => value !== ''
);

export function isDataSource(value: string): value is DataSource {
  return (DATA_SOURCE_VALUES as readonly string[]).includes(value);
}
