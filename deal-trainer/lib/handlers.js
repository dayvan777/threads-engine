// Framework-neutral request handlers shared by the Vercel functions and the local server.
import Anthropic from '@anthropic-ai/sdk';
import { parseInput, counterpartTurn, debrief, InputError } from './coach.js';
import { publicScenarios, LANGS } from './scenarios.js';
import { mockTurn, mockDebrief } from './mock.js';

const MOCK = process.env.TRAINER_MOCK === '1';

export function scenariosHandler(query) {
  const lang = LANGS.includes(query?.lang) ? query.lang : 'de';
  return { status: 200, json: { scenarios: publicScenarios(lang), mock: MOCK } };
}

async function guarded(fn) {
  try {
    return { status: 200, json: await fn() };
  } catch (err) {
    if (err instanceof InputError) return { status: 400, json: { error: err.message } };
    if (err instanceof Anthropic.AuthenticationError) return { status: 503, json: { error: 'no_key' } };
    if (err instanceof Anthropic.RateLimitError) return { status: 429, json: { error: 'busy' } };
    if (err instanceof Anthropic.APIConnectionError) return { status: 502, json: { error: 'unreachable' } };
    if (err instanceof Anthropic.APIError) {
      console.error('Claude API error', err.status, err.message);
      return { status: 502, json: { error: 'ai_error' } };
    }
    if (err?.code === 'refusal') return { status: 422, json: { error: 'refusal' } };
    if (err?.message?.includes('Could not resolve authentication method')) return { status: 503, json: { error: 'no_key' } };
    console.error(err);
    return { status: 500, json: { error: 'server_error' } };
  }
}

export function turnHandler(body) {
  return guarded(async () => {
    const input = parseInput(body);
    return MOCK ? mockTurn(input) : counterpartTurn(input);
  });
}

export function debriefHandler(body) {
  return guarded(async () => {
    const input = parseInput(body);
    if (MOCK) return mockDebrief(input);
    return debrief(input);
  });
}
