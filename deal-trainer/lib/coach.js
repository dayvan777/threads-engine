// Claude calls for the trainer: one counterpart turn, and the debrief at the end.
import Anthropic from '@anthropic-ai/sdk';
import { SCENARIOS, LANGS, DIFFICULTIES } from './scenarios.js';

const MODEL = 'claude-opus-5-5';
const LANG_NAME = { de: 'German', en: 'English', ru: 'Russian' };
const MAX_TURNS = 40;
const MAX_CHARS = 1200;

let client;
function getClient() {
  // Reads ANTHROPIC_API_KEY from the environment; never sent to the browser.
  client ??= new Anthropic();
  return client;
}

export class InputError extends Error {}

// Validates and normalises a request body: { scenario, lang, difficulty, history:[{who:'me'|'them', text}] }
export function parseInput(body) {
  const scenario = SCENARIOS[body?.scenario];
  if (!scenario) throw new InputError('unknown scenario');
  const lang = LANGS.includes(body.lang) ? body.lang : 'de';
  const difficulty = DIFFICULTIES.includes(body.difficulty) ? body.difficulty : 'real';
  const history = Array.isArray(body.history) ? body.history : [];
  if (history.length > MAX_TURNS * 2) throw new InputError('conversation too long');
  const clean = history.map((m) => ({
    who: m?.who === 'me' ? 'me' : 'them',
    text: String(m?.text ?? '').slice(0, MAX_CHARS).trim(),
  })).filter((m) => m.text);
  return { scenario, lang, difficulty, history: clean };
}

const DIFFICULTY_TEXT = {
  easy: 'Be fairly open and cooperative. Give the caller second chances.',
  real: 'Behave like a real, busy professional: polite but guarded. Reward good questions, punish vagueness.',
  hard: 'Be tough and impatient. Interrupt rambling, raise sharp objections, and end the call quickly if the caller wastes your time.',
};

function counterpartSystem(scenario, lang, difficulty) {
  const pub = scenario.public[lang];
  return `You are role-playing a phone call inside a sales-training app for intermediaries (brokers who connect suppliers and buyers and earn a commission).
The user is the trainee. You are the counterpart. Stay in character for the whole call.

${scenario.hidden}

What the trainee was told about the situation: ${pub.mission}
You opened the call with: "${pub.opener}"

Difficulty: ${DIFFICULTY_TEXT[difficulty]}

How to speak:
- Speak ${LANG_NAME[lang]} (if the trainee switches language, follow them). This is a phone call: 1–3 short spoken sentences per turn, natural, no lists, no markdown, no stage directions.
- React to exactly what the trainee said. Ask back, object, hesitate, or agree as this person really would.
- Never mention that you are an AI, a role-play or a trainer. Never reveal your private situation as a list; let it surface piece by piece when earned.

Besides your spoken reply, rate the state of the call from your character's point of view:
- trust: 0–100, how much you trust the caller now.
- deal_chance: 0–100, how likely you are to agree to the trainee's goal.
- mood: one word for your current mood.
- call_over: true only if you hang up or the goal is clearly agreed and the call is wrapping up.
- coach_hint: one short tip (max 15 words, in ${LANG_NAME[lang]}) on what the trainee should do next. This is shown only in easy mode.`;
}

const TURN_SCHEMA = {
  type: 'object',
  properties: {
    reply: { type: 'string' },
    trust: { type: 'integer' },
    deal_chance: { type: 'integer' },
    mood: { type: 'string' },
    call_over: { type: 'boolean' },
    coach_hint: { type: 'string' },
  },
  required: ['reply', 'trust', 'deal_chance', 'mood', 'call_over', 'coach_hint'],
  additionalProperties: false,
};

function toMessages(history) {
  // The API needs alternating user/assistant turns starting with the user (the trainee).
  const msgs = [];
  for (const m of history) {
    const role = m.who === 'me' ? 'user' : 'assistant';
    const last = msgs[msgs.length - 1];
    if (last && last.role === role) last.content += `\n${m.text}`;
    else msgs.push({ role, content: m.text });
  }
  while (msgs.length && msgs[0].role !== 'user') msgs.shift();
  return msgs;
}

async function structuredCall({ system, messages, schema, effort, maxTokens }) {
  const response = await getClient().beta.messages.create({
    model: MODEL,
    max_tokens: maxTokens,
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    cache_control: { type: 'ephemeral' },
    output_config: { effort, format: { type: 'json_schema', schema } },
    system,
    messages,
  });
  if (response.stop_reason === 'refusal') {
    const err = new Error('The model declined this request.');
    err.code = 'refusal';
    throw err;
  }
  if (response.stop_reason === 'max_tokens') {
    const err = new Error('The response was cut off.');
    err.code = 'max_tokens';
    throw err;
  }
  const text = response.content.filter((b) => b.type === 'text').map((b) => b.text).join('');
  return JSON.parse(text);
}

const clamp = (n) => Math.max(0, Math.min(100, Math.round(Number(n) || 0)));

export async function counterpartTurn({ scenario, lang, difficulty, history }) {
  const messages = toMessages(history);
  if (!messages.length || messages[messages.length - 1].role !== 'user') {
    throw new InputError('the trainee must speak last');
  }
  const out = await structuredCall({
    system: counterpartSystem(scenario, lang, difficulty),
    messages,
    schema: TURN_SCHEMA,
    effort: 'low', // spoken replies need speed more than depth
    maxTokens: 4000,
  });
  return {
    reply: out.reply,
    trust: clamp(out.trust),
    deal_chance: clamp(out.deal_chance),
    mood: out.mood,
    call_over: Boolean(out.call_over),
    coach_hint: difficulty === 'easy' ? out.coach_hint : '',
  };
}

export const CRITERIA = ['opening', 'discovery', 'value', 'objections', 'commission', 'next_step'];

const DEBRIEF_SCHEMA = {
  type: 'object',
  properties: {
    outcome: { type: 'string', enum: ['won', 'next_step', 'open', 'lost'] },
    headline: { type: 'string' },
    criteria: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string', enum: CRITERIA },
          score: { type: 'integer' },
          comment: { type: 'string' },
        },
        required: ['id', 'score', 'comment'],
        additionalProperties: false,
      },
    },
    strengths: { type: 'array', items: { type: 'string' } },
    improvements: { type: 'array', items: { type: 'string' } },
    rewrite: {
      type: 'object',
      properties: {
        you_said: { type: 'string' },
        better: { type: 'string' },
        why: { type: 'string' },
      },
      required: ['you_said', 'better', 'why'],
      additionalProperties: false,
    },
    hidden_agenda: { type: 'string' },
  },
  required: ['outcome', 'headline', 'criteria', 'strengths', 'improvements', 'rewrite', 'hidden_agenda'],
  additionalProperties: false,
};

function debriefSystem(scenario, lang) {
  const pub = scenario.public[lang];
  return `You are a demanding but fair coach for intermediaries (brokers who connect suppliers and buyers for a commission). You review a trainee's phone call from a role-play.

Scenario given to the trainee: ${pub.mission}
${pub.goal}

The counterpart's private brief (the trainee did not see it):
${scenario.hidden}

Score each criterion from 0 to 10, strictly — 10 is rare, a weak or missing behaviour scores 0–3:
- opening: clear reason for the call, credibility within the first two sentences.
- discovery: asked specific questions that uncovered the counterpart's real situation and motives.
- value: tied the offer to what the counterpart actually cares about, with concrete facts instead of claims.
- objections: handled pushback calmly, with substance, without caving or arguing.
- commission: protected their position (commission agreement, NDA, non-circumvention, payment terms) at the right moment.
- next_step: ended with a concrete, dated next step.

Rules:
- Write everything in ${LANG_NAME[lang]}, addressing the trainee directly ("you"), short and concrete. No generic advice.
- outcome: won = goal reached; next_step = no deal yet but a concrete next step; open = nothing agreed; lost = counterpart ended it or refused.
- headline: one sentence verdict.
- strengths and improvements: 3 each, each tied to a moment in this call.
- rewrite: quote one weak line the trainee said (verbatim) and give a better version they could say, plus why.
- hidden_agenda: 2–3 sentences revealing what the counterpart privately wanted and which signal the trainee missed or caught.
- If the call is very short, score honestly low and say what was missing.`;
}

export async function debrief({ scenario, lang, history }) {
  if (!history.some((m) => m.who === 'me')) throw new InputError('nothing to review');
  const transcript = [
    `${scenario.persona.name}: ${scenario.public[lang].opener}`,
    ...history.map((m) => `${m.who === 'me' ? 'TRAINEE' : scenario.persona.name}: ${m.text}`),
  ].join('\n');
  const out = await structuredCall({
    system: debriefSystem(scenario, lang),
    messages: [{ role: 'user', content: `Transcript of the call:\n\n${transcript}` }],
    schema: DEBRIEF_SCHEMA,
    effort: 'medium',
    maxTokens: 16000,
  });
  const byId = Object.fromEntries(out.criteria.map((c) => [c.id, c]));
  const criteria = CRITERIA.map((id) => ({
    id,
    score: Math.max(0, Math.min(10, Math.round(byId[id]?.score ?? 0))),
    comment: byId[id]?.comment ?? '',
  }));
  const total = Math.round((criteria.reduce((s, c) => s + c.score, 0) / (CRITERIA.length * 10)) * 100);
  return { ...out, criteria, total };
}
