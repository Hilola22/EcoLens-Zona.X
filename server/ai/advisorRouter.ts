import express from 'express';
import {
  AI_SERVER_CONFIG,
  classifyGeminiError,
  createGeminiClient,
  isGeminiConfigured,
  withRetry,
} from './geminiClient.ts';
import { ADVISOR_ANALYSIS_SCHEMA } from './schemas.ts';

interface AnalyzeRequestBody {
  language?: 'uz' | 'en' | 'ru';
  contextPayload?: Record<string, unknown>;
}

interface ChatMessageInput {
  role: 'user' | 'assistant';
  content: string;
}

interface ChatRequestBody {
  language?: 'uz' | 'en' | 'ru';
  message?: string;
  history?: ChatMessageInput[];
  contextPayload?: Record<string, unknown>;
}

function getLanguageInstruction(lang: 'uz' | 'en' | 'ru'): string {
  if (lang === 'uz') {
    return 'Respond strictly in Uzbek (O‘zbek tili, Latin script). Keep terminology clear, concise, and accessible for non-technical district forestry officials.';
  }
  if (lang === 'ru') {
    return 'Respond strictly in Russian (Русский язык). Keep terminology clear, concise, and accessible for non-technical district forestry officials.';
  }
  return 'Respond strictly in English. Keep terminology clear, concise, and accessible for non-technical district forestry officials.';
}

function buildAdvisorSystemInstruction(lang: 'uz' | 'en' | 'ru'): string {
  return [
    'You are EcoLens AI Advisor for Bostanlyk District (Bo‘stonliq tumani), Tashkent Region, Uzbekistan.',
    getLanguageInstruction(lang),
    'HONESTY & SCIENTIFIC INTEGRITY RULES (MANDATORY):',
    '1. Base all facts strictly on the JSON context provided by the application. Never invent coordinates, areas, water bodies, soil measurements, slope angles, NDVI values, prices, or validation accuracy percentages.',
    '2. If a field in the context is marked null, "Unavailable", or "Coming Soon" (such as Sentinel-2 10m NDVI, Copernicus DEM slope, local soil profile, or unmapped seasonal springs), explicitly state that it is unavailable and requires field or upcoming satellite verification.',
    '3. Historical Hansen GFC v1.13 (~30 m) observations are NOT proof of recent or illegal deforestation.',
    '4. Do NOT treat every cleared or open area as automatically suitable for tree planting. Always require ecological, soil, slope, and land-tenure verification before recommending physical planting.',
    '5. Do NOT invent or alter the programmatic UZS budget numbers or seedling quantities; refer to the programmatically calculated estimates in the context if needed.',
  ].join('\n');
}

export function createAiRouter(): express.Router {
  const router = express.Router();

  router.get('/health', (_req, res) => {
    res.json({
      geminiConfigured: isGeminiConfigured(),
      model: AI_SERVER_CONFIG.defaultModel,
      capabilities: ['advisor_analyze', 'advisor_chat'],
    });
  });

  router.post('/advisor/analyze', async (req, res) => {
    try {
      const body = (req.body || {}) as AnalyzeRequestBody;
      const lang: 'uz' | 'en' | 'ru' =
        body.language === 'en' || body.language === 'ru' ? body.language : 'uz';

      if (!body.contextPayload || typeof body.contextPayload !== 'object') {
        res.status(400).json({ error: 'Missing contextPayload object.' });
        return;
      }

      const serializedContext = JSON.stringify(body.contextPayload);
      if (serializedContext.length > AI_SERVER_CONFIG.maxPromptChars) {
        res.status(400).json({ error: 'Context payload exceeds maximum allowed size.' });
        return;
      }

      const ai = createGeminiClient();
      const prompt = [
        'Analyze the following verified Bostanlyk District forestry context and produce structured, honest, location-specific recommendations.',
        'Context JSON:',
        serializedContext,
      ].join('\n\n');

      const response = await withRetry(() =>
        ai.models.generateContent({
          model: AI_SERVER_CONFIG.defaultModel,
          contents: prompt,
          config: {
            systemInstruction: buildAdvisorSystemInstruction(lang),
            responseMimeType: 'application/json',
            responseSchema: ADVISOR_ANALYSIS_SCHEMA,
          },
        })
      );

      const rawText = (response.text || '').trim();
      if (!rawText) {
        res.status(502).json({ error: 'Empty response received from Gemini.' });
        return;
      }

      const parsed = JSON.parse(rawText);
      res.json({
        provider: 'gemini',
        model: AI_SERVER_CONFIG.defaultModel,
        generatedAt: new Date().toISOString(),
        recommendation: parsed,
      });
    } catch (err) {
      const info = classifyGeminiError(err);
      res.status(info.status).json({
        error: info.message,
        code: info.code,
      });
    }
  });

  router.post('/advisor/chat', async (req, res) => {
    try {
      const body = (req.body || {}) as ChatRequestBody;
      const lang: 'uz' | 'en' | 'ru' =
        body.language === 'en' || body.language === 'ru' ? body.language : 'uz';
      const userMessage = typeof body.message === 'string' ? body.message.trim() : '';

      if (!userMessage) {
        res.status(400).json({ error: 'Message cannot be empty.' });
        return;
      }
      if (userMessage.length > 2000) {
        res.status(400).json({ error: 'Message exceeds 2000 character limit.' });
        return;
      }
      if (!body.contextPayload || typeof body.contextPayload !== 'object') {
        res.status(400).json({ error: 'Missing contextPayload object.' });
        return;
      }

      const serializedContext = JSON.stringify(body.contextPayload).slice(
        0,
        AI_SERVER_CONFIG.maxPromptChars
      );

      const history = Array.isArray(body.history)
        ? body.history
            .filter(
              (h): h is ChatMessageInput =>
                Boolean(h) &&
                (h.role === 'user' || h.role === 'assistant') &&
                typeof h.content === 'string' &&
                h.content.trim().length > 0
            )
            .slice(-AI_SERVER_CONFIG.maxChatHistoryMessages)
        : [];

      const conversationLines = history.map(
        (h) => `${h.role === 'user' ? 'User' : 'Advisor'}: ${h.content.trim().slice(0, 1200)}`
      );

      const fullPrompt = [
        'Selected Bostanlyk Area Context (Verified Facts, Programmatic Calculations, and Missing Data):',
        serializedContext,
        conversationLines.length > 0 ? 'Recent Conversation:\n' + conversationLines.join('\n') : '',
        `Current User Question: ${userMessage}`,
        'Provide a concise, practical, honest answer (3-6 sentences or brief bullet points) grounded strictly in the context above. Clearly distinguish verified facts, programmatic calculations, AI advice, and missing data requiring field verification.',
      ]
        .filter(Boolean)
        .join('\n\n');

      const ai = createGeminiClient();
      const response = await withRetry(() =>
        ai.models.generateContent({
          model: AI_SERVER_CONFIG.defaultModel,
          contents: fullPrompt,
          config: {
            systemInstruction: buildAdvisorSystemInstruction(lang),
          },
        })
      );

      const replyText = (response.text || '').trim();
      if (!replyText) {
        res.status(502).json({ error: 'Empty reply received from Gemini.' });
        return;
      }

      res.json({
        provider: 'gemini',
        model: AI_SERVER_CONFIG.defaultModel,
        generatedAt: new Date().toISOString(),
        reply: replyText,
      });
    } catch (err) {
      const info = classifyGeminiError(err);
      res.status(info.status).json({
        error: info.message,
        code: info.code,
      });
    }
  });

  return router;
}
