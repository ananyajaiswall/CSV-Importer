import { CRM_STATUS_VALUES, type CrmStatus } from '../config/crmStatus';
import { DATA_SOURCE_VALUES, type DataSource } from '../config/dataSources';
import { emptyCrmRecord, type CrmRecord } from '../schemas/crmRecord';
import { onlyDigits } from '../utils/contact';

/**
 * Deterministic, network-free heuristic mapper used when LLM_PROVIDER=mock.
 *
 * This is NOT a replacement for the LLM — it exists so the entire pipeline
 * (upload -> clean -> batch -> map -> validate -> skip-rule -> response) is
 * fully runnable and testable offline and in CI without an API key. It mirrors
 * the field rules described in the system prompt using simple header heuristics.
 */

const includesAny = (haystack: string, needles: string[]): boolean =>
  needles.some((n) => haystack.includes(n));

function classifyHeader(rawKey: string): keyof CrmRecord | 'note' | null {
  const k = rawKey.toLowerCase().replace(/[\s_-]+/g, '');

  if (includesAny(k, ['createdat', 'date', 'timestamp', 'createdon', 'leaddate'])) return 'created_at';
  if (includesAny(k, ['fullname', 'name', 'contactname', 'leadname', 'customer'])) return 'name';
  if (includesAny(k, ['email', 'mail', 'emailid'])) return 'email';
  if (includesAny(k, ['countrycode', 'dialcode', 'isd'])) return 'country_code';
  if (includesAny(k, ['mobile', 'phone', 'contactnumber', 'contactno', 'cell', 'whatsapp', 'number'])) return 'mobile_without_country_code';
  if (includesAny(k, ['company', 'organisation', 'organization', 'firm', 'builder'])) return 'company';
  if (includesAny(k, ['city', 'town'])) return 'city';
  if (includesAny(k, ['state', 'province', 'region'])) return 'state';
  if (includesAny(k, ['country', 'nation'])) return 'country';
  if (includesAny(k, ['owner', 'assignedto', 'salesagent', 'agent', 'salesperson', 'assignee'])) return 'lead_owner';
  if (includesAny(k, ['status', 'stage', 'disposition', 'leadstatus'])) return 'crm_status';
  if (includesAny(k, ['source', 'campaign', 'project', 'datasource'])) return 'data_source';
  if (includesAny(k, ['possession', 'handover', 'movein'])) return 'possession_time';
  if (includesAny(k, ['description', 'requirement', 'message', 'query', 'enquiry', 'inquiry', 'comment', 'remark', 'note'])) return 'description';
  return 'note';
}

function mapStatus(value: string): CrmStatus | '' {
  const v = value.toLowerCase();
  if (includesAny(v, ['won', 'sale', 'closed won', 'converted', 'booked'])) return 'SALE_DONE';
  if (includesAny(v, ['no answer', 'not reachable', 'no response', 'unreachable', 'not connect', 'busy'])) return 'DID_NOT_CONNECT';
  if (includesAny(v, ['junk', 'bad', 'spam', 'invalid', 'lost', 'not interested'])) return 'BAD_LEAD';
  if (includesAny(v, ['follow', 'interested', 'warm', 'hot', 'good', 'qualified'])) return 'GOOD_LEAD_FOLLOW_UP';
  const upper = value.trim().toUpperCase().replace(/[\s-]+/g, '_');
  return (CRM_STATUS_VALUES as readonly string[]).includes(upper) ? (upper as CrmStatus) : '';
}

function mapSource(value: string): DataSource {
  const v = value.toLowerCase().replace(/[\s-]+/g, '_');
  const direct = (DATA_SOURCE_VALUES as readonly string[]).find((s) => s !== '' && v.includes(s));
  if (direct) return direct as DataSource;
  if (v.includes('meridian')) return 'meridian_tower';
  if (v.includes('eden')) return 'eden_park';
  if (v.includes('varah')) return 'varah_swamy';
  if (v.includes('sarjapur')) return 'sarjapur_plots';
  if (includesAny(v, ['leads_on_demand', 'lod', 'on_demand', 'facebook', 'google', 'ads'])) return 'leads_on_demand';
  return '';
}

function splitPhone(raw: string, existingCode: string): { code: string; local: string } {
  const trimmed = raw.trim();
  const digits = onlyDigits(trimmed);
  let code = onlyDigits(existingCode);
  let local = digits;

  if (trimmed.startsWith('+') && digits.length > 10) {
    // Assume 1–3 digit country code prefix on a long international number.
    const cc = digits.slice(0, digits.length - 10);
    if (cc.length >= 1 && cc.length <= 4) {
      code = code || cc;
      local = digits.slice(-10);
    }
  }
  return { code, local };
}

export function mockMapRow(row: Record<string, string>): CrmRecord {
  const record = emptyCrmRecord();
  const notes: string[] = [];
  const extraEmails: string[] = [];
  const extraPhones: string[] = [];

  for (const [key, rawValue] of Object.entries(row)) {
    const value = (rawValue ?? '').trim();
    if (!value) continue;
    const target = classifyHeader(key);

    switch (target) {
      case 'email': {
        // A single cell may hold several emails separated by ; , / or whitespace.
        const emails = value
          .split(/[;,/\s]+/)
          .map((e) => e.trim().toLowerCase())
          .filter(Boolean);
        for (const e of emails) {
          if (!record.email) record.email = e;
          else extraEmails.push(e);
        }
        break;
      }
      case 'mobile_without_country_code': {
        const { code, local } = splitPhone(value, record.country_code);
        if (!record.mobile_without_country_code) {
          record.mobile_without_country_code = local;
          if (code) record.country_code = code;
        } else {
          extraPhones.push(value);
        }
        break;
      }
      case 'country_code':
        record.country_code = onlyDigits(value) || record.country_code;
        break;
      case 'crm_status':
        record.crm_status = mapStatus(value);
        break;
      case 'data_source':
        record.data_source = mapSource(value);
        break;
      case 'note':
        notes.push(`${key}: ${value}`);
        break;
      case null:
        break;
      default:
        if (record[target] === '') record[target] = value;
        else notes.push(`${key}: ${value}`);
    }
  }

  if (extraEmails.length) notes.unshift(`Other emails: ${extraEmails.join(', ')}`);
  if (extraPhones.length) notes.unshift(`Other phones: ${extraPhones.join(', ')}`);
  record.crm_note = notes.join(' | ');

  return record;
}

export function mockMapRows(rows: Array<Record<string, string>>): CrmRecord[] {
  return rows.map(mockMapRow);
}
