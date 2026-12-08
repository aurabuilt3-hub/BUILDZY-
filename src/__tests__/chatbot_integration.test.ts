import { describe, it, expect, vi } from 'vitest';
import { GeminiScopeInterpreter } from '../../server/geminiService';
import chatHandler from '../../api/ai/chat';
import { aiEstimationService } from '../lib/pricing/aiEstimationService';
import { EventEmitter } from 'events';

class MockReq extends EventEmitter {
  method: string;
  url: string;
  headers: Record<string, string>;
  constructor(method: string, url: string) {
    super();
    this.method = method;
    this.url = url;
    this.headers = {};
  }
}

class MockRes {
  statusCode = 200;
  headers: Record<string, string> = {};
  body = '';
  setHeader(k: string, v: string) {
    this.headers[k] = v;
  }
  end(d?: string) {
    if (d) this.body = d;
  }
}

describe('Buildzy AI Chatbot Architecture & Error Resilience', () => {
  it('returns genuine mocked Gemini AI response with project context & multi-turn history', async () => {
    const spyGenerate = vi.fn(async () => ({
      text: 'For your 3,000 sq. ft. Ground + 2 home in Visakhapatnam, a realistic timeline is ~16-18 months including 14-day RCC slab curing.',
    }));

    const interpreter = new GeminiScopeInterpreter('fake_live_key_for_unit_test', 'gemini-2.5-flash', {
      generateFn: spyGenerate,
    });

    const result = await interpreter.chatWithAssistant({
      message: 'How long will my house take?',
      history: [
        { role: 'user', text: 'I want to build in Vizag.' },
        { role: 'model', text: 'Sure, Visakhapatnam regional benchmark is active.' },
      ],
      projectContext: {
        title: 'Vizag Coastal Villa',
        category: 'New Home Construction',
        cityName: 'Visakhapatnam',
        locality: 'Madhurawada',
        builtUpAreaSqFt: 3000,
        floorConfigLabel: 'Ground + 2 Floors',
        tier: 'Standard',
        estimatedBudgetINR: 7916370,
      },
    });

    expect(result.isAiGenerated).toBe(true);
    expect(result.provider).toBe('gemini');
    expect(result.reply).toContain('Visakhapatnam');
    expect(spyGenerate).toHaveBeenCalledTimes(1);

    const callArg = (spyGenerate.mock.calls as any[][])[0][0];
    expect(callArg.contents.length).toBe(3); // 2 history turns + 1 current message
    expect(callArg.config.systemInstruction).toContain('Visakhapatnam');
    expect(callArg.config.systemInstruction).toContain('3,000 sq. ft.');
  });

  it('rejects empty messages explicitly', async () => {
    const interpreter = new GeminiScopeInterpreter('fake_key', 'gemini-2.5-flash');
    await expect(interpreter.chatWithAssistant({ message: '   ' })).rejects.toThrow('EMPTY_MESSAGE');
    await expect(aiEstimationService.chatWithAssistantAsync('   ')).rejects.toThrow(/enter a question/);
  });

  it('POST /api/ai/chat rejects empty message with HTTP 400', async () => {
    const req = new MockReq('POST', '/api/ai/chat');
    const res = new MockRes();

    const p = chatHandler(req as any, res as any);
    req.emit('data', JSON.stringify({ message: '' }));
    req.emit('end');
    await p;
    await new Promise((r) => setTimeout(r, 20));

    expect(res.statusCode).toBe(400);
    expect(JSON.parse(res.body).error).toContain('empty');
  });

  it('reports missing API key honestly instead of faking live AI', async () => {
    const prevKey = process.env.GEMINI_API_KEY;
    delete process.env.GEMINI_API_KEY;

    const interpreter = new GeminiScopeInterpreter('', 'gemini-2.5-flash');
    const res = await interpreter.chatWithAssistant({
      message: 'What is the cost in Visakhapatnam?',
      projectContext: { cityName: 'Visakhapatnam', builtUpAreaSqFt: 3000 },
    });

    expect(res.isAiGenerated).toBe(false);
    expect(res.hasApiKey).toBe(false);
    expect(res.provider).toBe('deterministic_fallback');
    expect(res.fallbackReason).toBe('missing_api_key');
    expect(res.reply).toContain('₹');

    if (prevKey !== undefined) process.env.GEMINI_API_KEY = prevKey;
  });

  it('handles API failure and empty AI text response cleanly via fallback', async () => {
    const failingInterpreter = new GeminiScopeInterpreter('fake_key', 'gemini-2.5-flash', {
      generateFn: async () => {
        throw new Error('Upstream Gemini 503 failure');
      },
    });

    const failRes = await failingInterpreter.chatWithAssistant({ message: 'Explain steel rebar grades' });
    expect(failRes.isAiGenerated).toBe(false);
    expect(failRes.fallbackReason).toBe('api_error');
    expect(failRes.reply).toContain('Fe-500D');

    const emptyInterpreter = new GeminiScopeInterpreter('fake_key', 'gemini-2.5-flash', {
      generateFn: async () => ({ text: '   ' }),
    });
    const emptyRes = await emptyInterpreter.chatWithAssistant({ message: 'Explain cement bags' });
    expect(emptyRes.isAiGenerated).toBe(false);
    expect(emptyRes.fallbackReason).toBe('api_error');
  });

  it('handles API timeouts cleanly without hanging', async () => {
    const slowInterpreter = new GeminiScopeInterpreter('fake_key', 'gemini-2.5-flash', {
      timeoutMs: 30,
      generateFn: () => new Promise((resolve) => setTimeout(() => resolve({ text: 'Too late' }), 200)),
    });

    const res = await slowInterpreter.chatWithAssistant({ message: 'Tell me about milestones' });
    expect(res.isAiGenerated).toBe(false);
    expect(res.fallbackReason).toBe('timeout');
  });

  it('detects 429 rate-limit errors cleanly', async () => {
    const rateLimitedInterpreter = new GeminiScopeInterpreter('fake_key', 'gemini-2.5-flash', {
      generateFn: async () => {
        throw new Error('HTTP 429: Resource quota exceeded');
      },
    });

    const res = await rateLimitedInterpreter.chatWithAssistant({ message: 'Tell me about Vizag contractors' });
    expect(res.isAiGenerated).toBe(false);
    expect(res.fallbackReason).toBe('rate_limit');
  });
});
