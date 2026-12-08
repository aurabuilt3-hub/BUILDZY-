import type { IncomingMessage, ServerResponse } from 'http';
import { GeminiScopeInterpreter, type ChatRequestInput } from '../../server/geminiService.ts';

const gemini = new GeminiScopeInterpreter();

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return;
  }

  if (req.method !== 'POST') {
    res.statusCode = 405;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: 'Method not allowed', allowed: ['POST'] }));
    return;
  }

  let body = '';
  req.on('data', (chunk) => {
    body += chunk;
    if (body.length > 1e6) {
      req.destroy();
    }
  });

  req.on('end', async () => {
    try {
      const parsed = JSON.parse(body || '{}') as ChatRequestInput;
      if (!parsed.message || typeof parsed.message !== 'string' || !parsed.message.trim()) {
        res.statusCode = 400;
        res.setHeader('Content-Type', 'application/json');
        res.end(
          JSON.stringify({
            error: 'Message is required and cannot be empty.',
          })
        );
        return;
      }

      const result = await gemini.chatWithAssistant(parsed);

      res.statusCode = 200;
      res.setHeader('Content-Type', 'application/json');
      res.end(
        JSON.stringify({
          success: true,
          ...result,
          timestamp: new Date().toISOString(),
        })
      );
    } catch (err) {
      res.statusCode = 500;
      res.setHeader('Content-Type', 'application/json');
      res.end(
        JSON.stringify({
          error: 'Server error processing chat request',
          message: (err as Error).message,
        })
      );
    }
  });
}
