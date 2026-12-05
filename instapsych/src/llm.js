import { extractiveSummary, splitSentences } from './summary.js';
import { fallbackCard, parseCardRewrite, sharesLongPhrase } from './rewrite.js';

const SYSTEM = 'You explain psychology research in plain English. You never invent results.';

export function detectProvider(env = process.env) {
  const forced = String(env.SUMMARY_PROVIDER || '').trim().toLowerCase();
  if (['none', 'extractive', 'off'].includes(forced)) return null;
  const hasOpenAI = Boolean(env.OPENAI_API_KEY);
  const hasAnthropic = Boolean(env.ANTHROPIC_API_KEY);
  const hasGroq = Boolean(env.GROQ_API_KEY);
  if (forced === 'openai') return hasOpenAI ? 'openai' : null;
  if (forced === 'anthropic') return hasAnthropic ? 'anthropic' : null;
  if (forced === 'groq') return hasGroq ? 'groq' : null;
  if (forced) {
    throw new Error(`Unknown SUMMARY_PROVIDER "${forced}". Use openai, anthropic, groq, or none.`);
  }
  if (hasOpenAI) return 'openai';
  if (hasAnthropic) return 'anthropic';
  if (hasGroq) return 'groq';
  return null;
}

export function buildCardPrompt(title, abstract) {
  return `Rewrite this psychology paper for a general reader. Return only JSON with this shape:
{"headline":"","plainSummary":"","bullets":["","",""],"quickSummary":"","quickPoints":["","",""],"tags":["",""]}

headline: one short finding, under 110 characters, no trailing period, not the paper title. Example: "Anxiety drops after people partner up, rises after break-ups"
plainSummary: 1 or 2 sentences in everyday words. Do not copy 8 or more words in a row from the abstract.
bullets: 3 to 5 short key facts covering the sample, the method, the main result, and why it matters.
quickSummary: 1 or 2 sentences, shorter than plainSummary, and not a copy of it. Do not reuse 8 or more words in a row from plainSummary.
quickPoints: exactly 3 points, each 2 to 12 words and one line. Do not copy a bullet or paste a sentence from plainSummary.
tags: 2 to 4 ids from this list only: attachment, loneliness, development, clinical, cognition, social, wellbeing, emotion, memory, personality, relationships, neuroscience, methods, culture, decision, learning, mental-health, perception, language, motivation, health, stress, bias, identity

Do not invent findings. Do not open with "This paper", "The authors", or "Researchers".

Title: ${title}

Abstract:
${abstract}`;
}

export function buildPrompt(title, abstract) {
  return `Rewrite this psychology paper abstract as 2 or 3 sentences for a curious reader who is not an academic.

Say what the researchers studied, what they found, and why a general reader might care.
Use everyday words. Keep a number only when it is the result, not a sample size or a test statistic.
Do not add findings, limitations, or context that are not in the abstract.
Do not mention that this is a summary or an abstract.
Do not open with "This paper", "The authors", or "Researchers".

Title: ${title}

Abstract:
${abstract}`;
}

export function acceptModelSummary(text) {
  const cleaned = String(text || '').replace(/\s+/g, ' ').trim().replace(/^["']|["']$/g, '');
  if (!cleaned || cleaned.length < 40 || cleaned.length > 900) return null;
  if (/^(sorry|i can't|i cannot|as an ai)\b/i.test(cleaned)) return null;
  const sentences = splitSentences(cleaned).slice(0, 3);
  if (sentences.length < 2) return null;
  return sentences.join(' ');
}

function openAIRequest(env, provider, title, abstract) {
  const isGroq = provider === 'groq';
  const base = isGroq
    ? 'https://api.groq.com/openai/v1'
    : String(env.OPENAI_BASE_URL || 'https://api.openai.com/v1').replace(/\/$/, '');
  const key = isGroq ? env.GROQ_API_KEY : env.OPENAI_API_KEY;
  const model = isGroq
    ? env.GROQ_MODEL || 'llama-3.3-70b-versatile'
    : env.OPENAI_MODEL || 'gpt-4o-mini';
  return {
    url: `${base}/chat/completions`,
    init: {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${key}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        temperature: 0.3,
        messages: [
          { role: 'system', content: SYSTEM },
          { role: 'user', content: buildPrompt(title, abstract) },
        ],
      }),
    },
    read(payload) {
      return payload?.choices?.[0]?.message?.content || '';
    },
  };
}

function anthropicRequest(env, title, abstract) {
  return {
    url: 'https://api.anthropic.com/v1/messages',
    init: {
      method: 'POST',
      headers: {
        'x-api-key': env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: env.ANTHROPIC_MODEL || 'claude-sonnet-4-5',
        max_tokens: 320,
        temperature: 0.3,
        system: SYSTEM,
        messages: [{ role: 'user', content: buildPrompt(title, abstract) }],
      }),
    },
    read(payload) {
      const block = (payload?.content || []).find((item) => item?.type === 'text');
      return block?.text || '';
    },
  };
}

function chatRequest(env, provider, userPrompt, maxTokens) {
  if (provider === 'anthropic') {
    return {
      url: 'https://api.anthropic.com/v1/messages',
      init: {
        method: 'POST',
        headers: {
          'x-api-key': env.ANTHROPIC_API_KEY,
          'anthropic-version': '2023-06-01',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: env.ANTHROPIC_MODEL || 'claude-sonnet-4-5',
          max_tokens: maxTokens,
          temperature: 0.3,
          system: SYSTEM,
          messages: [{ role: 'user', content: userPrompt }],
        }),
      },
      read(payload) {
        const block = (payload?.content || []).find((item) => item?.type === 'text');
        return block?.text || '';
      },
    };
  }
  const isGroq = provider === 'groq';
  const base = isGroq
    ? 'https://api.groq.com/openai/v1'
    : String(env.OPENAI_BASE_URL || 'https://api.openai.com/v1').replace(/\/$/, '');
  const key = isGroq ? env.GROQ_API_KEY : env.OPENAI_API_KEY;
  const model = isGroq
    ? env.GROQ_MODEL || 'llama-3.3-70b-versatile'
    : env.OPENAI_MODEL || 'gpt-4o-mini';
  return {
    url: `${base}/chat/completions`,
    init: {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${key}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        temperature: 0.3,
        max_tokens: maxTokens,
        messages: [
          { role: 'system', content: SYSTEM },
          { role: 'user', content: userPrompt },
        ],
      }),
    },
    read(payload) {
      return payload?.choices?.[0]?.message?.content || '';
    },
  };
}

async function callChat(provider, userPrompt, env, fetchImpl, maxTokens) {
  const request = chatRequest(env, provider, userPrompt, maxTokens);
  const response = await fetchImpl(request.url, {
    ...request.init,
    signal: AbortSignal.timeout(45000),
  });
  if (!response.ok) {
    const detail = await response.text().catch(() => '');
    throw new Error(`${provider} returned ${response.status} ${detail.slice(0, 180)}`);
  }
  const payload = await response.json();
  return request.read(payload);
}

async function callModel(provider, title, abstract, env, fetchImpl) {
  const request = provider === 'anthropic'
    ? anthropicRequest(env, title, abstract)
    : openAIRequest(env, provider, title, abstract);
  const response = await fetchImpl(request.url, {
    ...request.init,
    signal: AbortSignal.timeout(45000),
  });
  if (!response.ok) {
    const detail = await response.text().catch(() => '');
    throw new Error(`${provider} returned ${response.status} ${detail.slice(0, 180)}`);
  }
  const payload = await response.json();
  const summary = acceptModelSummary(request.read(payload));
  if (!summary) throw new Error(`${provider} returned an unusable summary`);
  return summary;
}

/**
 * Uses a configured chat model when a key is present. Any failure, or no
 * key, falls back to the extractive summary so the feed still builds.
 */
export async function summarizeAbstract({ title, abstract, env = process.env, fetchImpl = fetch }) {
  const fallback = () => {
    const summary = extractiveSummary(abstract);
    return summary ? { summary, summaryMode: 'extractive', provider: null } : null;
  };
  const provider = detectProvider(env);
  if (!provider) return fallback();
  try {
    const clipped = String(abstract || '').slice(0, 6000);
    const summary = await callModel(provider, title, clipped, env, fetchImpl);
    return { summary, summaryMode: 'llm', provider };
  } catch (error) {
    console.warn(`Summarizer fallback for "${title.slice(0, 80)}": ${error.message}`);
    return fallback();
  }
}

function sameText(left, right) {
  const norm = (value) => String(value || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  return norm(left) === norm(right);
}

/**
 * Headline, short summary, bullets, and tags. Uses a model when a key is
 * set. A missing key or a rejected reply becomes the extractive card.
 */
export async function rewriteCard({ title, abstract, env = process.env, fetchImpl = fetch }) {
  const provider = detectProvider(env);
  if (!provider) return fallbackCard(title, abstract);
  try {
    const clipped = String(abstract || '').slice(0, 6000);
    const text = await callChat(provider, buildCardPrompt(title, clipped), env, fetchImpl, 800);
    const parsed = parseCardRewrite(text);
    if (!parsed) throw new Error(`${provider} returned an unusable card`);
    if (sameText(parsed.headline, title)) throw new Error('headline copied the title');
    if (sharesLongPhrase(parsed.plainSummary, clipped)) throw new Error('summary copied the abstract');
    return { ...parsed, summaryMode: 'llm', provider };
  } catch (error) {
    console.warn(`Card fallback for "${String(title).slice(0, 80)}": ${error.message}`);
    return fallbackCard(title, abstract);
  }
}
