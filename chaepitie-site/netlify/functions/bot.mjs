// Мост между сайтом (https) и ботом (http, нестандартный порт).
// Браузер ходит на адреса /api/..., а эта функция на сервере Netlify забирает данные у бота.

const BOT_URL = (process.env.BOT_URL || 'http://78.154.103.26:15926').replace(/\/$/, '');

// Сколько секунд Netlify может держать ответ в кэше, чтобы не дёргать бота на каждый визит
const CACHE_SECONDS = { '/now-playing': 5, '/server': 300, '/myths': 60, '/activity': 30 };

export default async (req) => {
  const url = new URL(req.url);
  const route = url.pathname.replace(/^\/api/, '');

  if (!(route in CACHE_SECONDS)) {
    return new Response('Not found', { status: 404 });
  }

  try {
    const upstream = await fetch(BOT_URL + route + url.search, { signal: AbortSignal.timeout(6000) });
    const body = await upstream.text();
    // Запоминаем только удачные ответы: «бот ещё запускается» или ошибку кэшировать нельзя
    const headers = { 'Content-Type': 'application/json; charset=utf-8' };
    if (upstream.status === 200) {
      headers['Cache-Control'] = 'public, max-age=0, must-revalidate';
      headers['Netlify-CDN-Cache-Control'] = `public, s-maxage=${CACHE_SECONDS[route]}, stale-while-revalidate=30`;
    } else {
      headers['Cache-Control'] = 'no-store';
    }
    return new Response(body, { status: upstream.status, headers });
  } catch {
    return new Response(JSON.stringify({ error: 'bot_unavailable' }), {
      status: 502,
      headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
    });
  }
};

export const config = { path: ['/api/now-playing', '/api/server', '/api/myths', '/api/activity'] };
