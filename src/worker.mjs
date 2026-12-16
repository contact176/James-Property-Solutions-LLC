// Website Worker: static pages come from ./dist; only /api/* reaches this code (run_worker_first).
import { handleQuote } from './quote-api.mjs';

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname === '/api/quote') return handleQuote(request, env, ctx);
    if (url.pathname.startsWith('/api/')) {
      return new Response(JSON.stringify({ ok: false, error: 'Not found' }), {
        status: 404, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' }
      });
    }
    return env.ASSETS.fetch(request);
  }
};
