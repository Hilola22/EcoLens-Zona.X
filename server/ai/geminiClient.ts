import { GoogleGenAI, Type } from '@google/genai';

export const AI_SERVER_CONFIG = {
  defaultModel: 'gemini-4-hydrogen',
  maxChatHistoryMessages: 12,
  maxPromptChars: 16000,
} as const;

export interface GeminiErrorInfo {
  status: number;
  code: 'MISSING_API_KEY' | 'INVALID_KEY' | 'QUOTA_EXCEEDED' | 'NOT_FOUND' | 'UPSTREAM_ERROR';
  message: string;
}

export function isGeminiConfigured(): boolean {
  const key = process.env.GEMINI_API_KEY?.trim();
  return Boolean(key && key !== 'MY_GEMINI_API_KEY');
}

export function createGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('MISSING_API_KEY');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export function classifyGeminiError(err: unknown): GeminiErrorInfo {
  const raw = err instanceof Error ? err.message : String(err);
  const lower = raw.toLowerCase();

  if (raw === 'MISSING_API_KEY' || lower.includes('missing_api_key')) {
    return {
      status: 503,
      code: 'MISSING_API_KEY',
      message:
        'GEMINI_API_KEY is not configured in server environment secrets. Add it in Settings > Secrets to enable Gemini AI synthesis.',
    };
  }
  if (lower.includes('api_key_invalid') || lower.includes('permission_denied') || lower.includes('403') || lower.includes('400')) {
    return {
      status: 400,
      code: 'INVALID_KEY',
      message:
        'Gemini API key was rejected or lacks permission. Please verify GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (lower.includes('resource_exhausted') || lower.includes('429') || lower.includes('quota')) {
    return {
      status: 429,
      code: 'QUOTA_EXCEEDED',
      message:
        'Gemini API rate limit or quota exceeded. Please try again shortly or verify quota in Settings > Secrets.',
    };
  }
  if (lower.includes('not_found') || lower.includes('404')) {
    return {
      status: 404,
      code: 'NOT_FOUND',
      message: `Requested Gemini model (${AI_SERVER_CONFIG.defaultModel}) was not found.`,
    };
  }
  return {
    status: 502,
    code: 'UPSTREAM_ERROR',
    message: `Gemini service error: ${raw.slice(0, 220)}`,
  };
}

export async function withRetry<T>(fn: () => Promise<T>, maxAttempts = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      const info = classifyGeminiError(err);
      if (info.code === 'MISSING_API_KEY' || info.code === 'INVALID_KEY' || info.code === 'NOT_FOUND') {
        throw err;
      }
      if (attempt < maxAttempts) {
        await new Promise((r) => setTimeout(r, 450 * attempt));
      }
    }
  }
  throw lastError;
}

export { Type };
