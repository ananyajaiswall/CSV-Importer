import OpenAI from 'openai';
import { env } from '../config/env';
import { logger } from '../utils/logger';
import { AppError } from '../utils/AppError';
import { SYSTEM_PROMPT, buildUserMessage } from '../prompts/systemPrompt';
import { mockMapRows } from './mockMapper';

/**
 * Provider-agnostic mapping client.
 *
 * `mapBatch` takes a cleaned array of rows and returns the RAW JSON value the
 * model produced (an object or array). Zod validation happens one layer up in
 * aiMappingService so the retry loop owns validation + backoff.
 */
export interface LlmClient {
  readonly provider: string;
  mapBatch(rows: Array<Record<string, string>>): Promise<unknown>;
}

class OpenAiClient implements LlmClient {
  public readonly provider = 'openai';
  private readonly client: OpenAI;

  constructor() {
    this.client = new OpenAI({
      apiKey: env.OPENAI_API_KEY,
      baseURL: env.OPENAI_BASE_URL,
      timeout: env.LLM_TIMEOUT_MS,
      maxRetries: 0, // our own retry layer owns backoff + validation
    });
  }

  async mapBatch(rows: Array<Record<string, string>>): Promise<unknown> {
    const completion = await this.client.chat.completions.create({
      model: env.OPENAI_MODEL,
      temperature: 0, // deterministic mapping
      response_format: { type: 'json_object' },
      messages: [
        // The system prompt is a frozen singleton — reused every call, never
        // rebuilt per row — which keeps provider-side prompt caching effective.
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: buildUserMessage(rows) },
      ],
    });

    const content = completion.choices[0]?.message?.content;
    if (!content) {
      throw AppError.aiFailure('LLM returned an empty response.');
    }

    try {
      return JSON.parse(content);
    } catch (error) {
      throw AppError.aiFailure('LLM returned non-JSON content.', {
        cause: (error as Error).message,
      });
    }
  }
}

class MockClient implements LlmClient {
  public readonly provider = 'mock';

  async mapBatch(rows: Array<Record<string, string>>): Promise<unknown> {
    // Deterministic, synchronous heuristic — wrapped in a resolved promise so
    // it is a drop-in for the async network client.
    return { records: mockMapRows(rows) };
  }
}

let singleton: LlmClient | null = null;

/** Lazily instantiate and cache the configured provider client. */
export function getLlmClient(): LlmClient {
  if (singleton) return singleton;
  singleton =
    env.LLM_PROVIDER === 'openai' ? new OpenAiClient() : new MockClient();
  logger.info({ provider: singleton.provider, model: env.OPENAI_MODEL }, 'LLM client initialised');
  return singleton;
}

/** Test hook: force a specific client (or reset with null). */
export function __setLlmClientForTests(client: LlmClient | null): void {
  singleton = client;
}
