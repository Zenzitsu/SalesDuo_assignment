import Groq from 'groq-sdk';
import { env } from '../../config/env.js';
import { AppError } from '../../utils/AppError.js';
import { logger } from '../../utils/logger.js';
import { OPTIMIZED_LISTING_JSON_SCHEMA } from './schema.js';
import {
  PROMPT_VERSION,
  SYSTEM_PROMPT_V1,
  buildRepairPrompt,
  buildUserPrompt,
} from './prompt.js';
import { validateAndCheckCompliance } from './compliance.js';

const AI_TIMEOUT_MS = 45000;

function getClient() {
  if (!env.GROQ_API_KEY) {
    throw new AppError(
      'AI_UNAVAILABLE',
      'GROQ_API_KEY is not configured on the server.',
      503,
      false
    );
  }
  return new Groq({
    apiKey: env.GROQ_API_KEY,
    timeout: AI_TIMEOUT_MS,
  });
}

function classifyGroqError(err) {
  const status = err?.status || err?.statusCode;
  const message = err?.message || 'Groq API request failed.';

  if (status === 429) {
    return new AppError(
      'RATE_LIMITED',
      'AI rate limit reached on both primary and fallback models. Please wait a minute and retry.',
      429,
      true
    );
  }

  if (status === 401 || status === 403) {
    return new AppError(
      'AI_UNAVAILABLE',
      'AI authentication failed. Check the server GROQ_API_KEY configuration.',
      503,
      false
    );
  }

  return new AppError(
    'AI_UNAVAILABLE',
    `AI service is temporarily unavailable: ${message}`,
    503,
    true
  );
}

async function callGroqModel(client, modelName, userPrompt) {
  const completion = await client.chat.completions.create({
    model: modelName,
    temperature: 0.4,
    max_completion_tokens: 2500,
    reasoning_effort: 'low',
    stream: false,
    response_format: {
      type: 'json_schema',
      json_schema: {
        name: 'amazon_listing_optimization',
        strict: true,
        schema: OPTIMIZED_LISTING_JSON_SCHEMA,
      },
    },
    messages: [
      { role: 'system', content: SYSTEM_PROMPT_V1 },
      { role: 'user', content: userPrompt },
    ],
  });

  const choice = completion?.choices?.[0];
  if (!choice) {
    throw new AppError('AI_INVALID_OUTPUT', 'AI returned no completion choices.', 502, true);
  }

  if (choice.finish_reason === 'length') {
    throw new AppError(
      'AI_INVALID_OUTPUT',
      'AI response was truncated before completing the JSON output.',
      502,
      true
    );
  }

  const content = choice.message?.content;
  if (!content) {
    throw new AppError('AI_INVALID_OUTPUT', 'AI returned an empty message.', 502, true);
  }

  try {
    return JSON.parse(content);
  } catch {
    throw new AppError('AI_INVALID_OUTPUT', 'AI returned malformed JSON.', 502, true);
  }
}

/**
 * Generates an optimized Amazon listing via Groq with automatic 429 fallback and one compliance repair retry.
 * @param {object} product
 * @returns {Promise<{ optimized: object, warnings: string[], modelName: string, promptVersion: string }>}
 */
export async function generateOptimizedListing(product) {
  const client = getClient();
  const userPrompt = buildUserPrompt(product);

  let usedModel = env.GROQ_MODEL;
  let rawOutput;

  try {
    rawOutput = await callGroqModel(client, usedModel, userPrompt);
  } catch (err) {
    const status = err?.status || err?.statusCode;
    if (status === 429 || (err instanceof AppError && err.code === 'AI_INVALID_OUTPUT')) {
      logger.warn('Primary Groq model failed or rate-limited; trying fallback model', {
        primaryModel: env.GROQ_MODEL,
        fallbackModel: env.GROQ_FALLBACK_MODEL,
        reason: err.message,
      });
      usedModel = env.GROQ_FALLBACK_MODEL;
      try {
        rawOutput = await callGroqModel(client, usedModel, userPrompt);
      } catch (fallbackErr) {
        if (fallbackErr instanceof AppError) throw fallbackErr;
        throw classifyGroqError(fallbackErr);
      }
    } else {
      if (err instanceof AppError) throw err;
      throw classifyGroqError(err);
    }
  }

  let check = validateAndCheckCompliance(rawOutput, product);

  // One repair retry on fallback model if any hard or soft violations are found
  const allViolations = [...check.hardErrors, ...check.softWarnings];
  if (allViolations.length > 0) {
    logger.info('Sending single compliance repair request to fallback model', {
      model: env.GROQ_FALLBACK_MODEL,
      violations: allViolations,
    });

    try {
      const repairPrompt = buildRepairPrompt(product, rawOutput, allViolations);
      const repairedOutput = await callGroqModel(client, env.GROQ_FALLBACK_MODEL, repairPrompt);
      const repairedCheck = validateAndCheckCompliance(repairedOutput, product);

      if (repairedCheck.validShape && repairedCheck.hardErrors.length === 0) {
        check = repairedCheck;
        usedModel = env.GROQ_FALLBACK_MODEL;
      } else if (check.validShape && check.hardErrors.length === 0) {
        // Keep original structurally valid output if repair broke hard constraints
        logger.warn('Repair attempt introduced hard errors; keeping original valid output');
      } else {
        check = repairedCheck;
        usedModel = env.GROQ_FALLBACK_MODEL;
      }
    } catch (repairErr) {
      logger.warn('Repair attempt failed', { error: repairErr.message });
      if (!check.validShape || check.hardErrors.length > 0) {
        if (repairErr instanceof AppError) throw repairErr;
        throw classifyGroqError(repairErr);
      }
    }
  }

  if (!check.validShape || check.hardErrors.length > 0) {
    throw new AppError(
      'AI_INVALID_OUTPUT',
      `AI output failed validation after retry: ${check.hardErrors.join(' ')}`,
      502,
      true
    );
  }

  return {
    optimized: check.data,
    warnings: check.softWarnings,
    modelName: usedModel,
    promptVersion: PROMPT_VERSION,
  };
}
