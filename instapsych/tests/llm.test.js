import assert from 'node:assert/strict';
import test from 'node:test';
import { acceptModelSummary, detectProvider, summarizeAbstract } from '../src/llm.js';

const abstract = `${'People who sleep poorly remember fewer new names the next day. '.repeat(4)}A second study found the same pattern in older adults. Sleep made the difference.`;

test('provider detection follows keys and an explicit override', () => {
  assert.equal(detectProvider({}), null);
  assert.equal(detectProvider({ OPENAI_API_KEY: 'sk-test' }), 'openai');
  assert.equal(detectProvider({ ANTHROPIC_API_KEY: 'sk-ant' }), 'anthropic');
  assert.equal(
    detectProvider({ SUMMARY_PROVIDER: 'groq', GROQ_API_KEY: 'gsk', OPENAI_API_KEY: 'sk-test' }),
    'groq',
  );
  assert.equal(detectProvider({ SUMMARY_PROVIDER: 'none', OPENAI_API_KEY: 'sk-test' }), null);
  assert.equal(detectProvider({ SUMMARY_PROVIDER: 'openai' }), null);
});

test('model text is kept only when it is two or three sentences', () => {
  assert.equal(acceptModelSummary('Too short.'), null);
  assert.match(
    acceptModelSummary('Sleep loss made new names harder to recall. The same pattern showed up in older adults.'),
    /Sleep loss/,
  );
  assert.equal(acceptModelSummary('Sorry, I cannot help with that request in this form at all.'), null);
});

test('a configured model is used, and a failed call falls back', async () => {
  const env = { OPENAI_API_KEY: 'sk-test', OPENAI_MODEL: 'gpt-4o-mini' };
  const ok = await summarizeAbstract({
    title: 'Sleep and names',
    abstract,
    env,
    fetchImpl: async () => ({
      ok: true,
      json: async () => ({
        choices: [{
          message: {
            content: 'Poor sleep made it harder to remember new names the next day. The same thing happened with older adults.',
          },
        }],
      }),
    }),
  });
  assert.equal(ok.summaryMode, 'llm');
  assert.equal(ok.provider, 'openai');
  assert.match(ok.summary, /Poor sleep/);

  const failed = await summarizeAbstract({
    title: 'Sleep and names',
    abstract,
    env,
    fetchImpl: async () => ({
      ok: false,
      text: async () => 'nope',
    }),
  });
  assert.equal(failed.summaryMode, 'extractive');
  assert.match(failed.summary, /sleep/i);
});
