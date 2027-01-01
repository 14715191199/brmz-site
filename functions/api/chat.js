// Private chat API for the site owner only.
// Password + Supabase secret live in Cloudflare Pages env vars:
// CHAT_PASSWORD, CHAT_SECRET, SUPABASE_ANON_KEY
const SUPABASE_URL = 'https://vedieukujrxebchgrbiq.supabase.co';

function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });
}

function authed(request, env) {
  const pw = request.headers.get('x-chat-password') || '';
  return env.CHAT_PASSWORD && pw === env.CHAT_PASSWORD;
}

function sbHeaders(env) {
  return {
    'apikey': env.SUPABASE_ANON_KEY,
    'Authorization': `Bearer ${env.SUPABASE_ANON_KEY}`,
    'x-chat-secret': env.CHAT_SECRET,
    'Content-Type': 'application/json',
  };
}

export async function onRequestGet(context) {
  const { request, env } = context;
  if (!authed(request, env)) return json({ ok: false, error: '密碼錯誤' }, 401);
  const url = new URL(request.url);
  const after = parseInt(url.searchParams.get('after') || '0', 10) || 0;
  const res = await fetch(
    `${SUPABASE_URL}/rest/v1/private_chat?select=id,role,content,created_at&id=gt.${after}&order=id.asc&limit=100`,
    { headers: sbHeaders(env) }
  );
  if (!res.ok) return json({ ok: false, error: '讀取失敗' }, 502);
  return json({ ok: true, messages: await res.json() });
}

export async function onRequestPost(context) {
  const { request, env } = context;
  if (!authed(request, env)) return json({ ok: false, error: '密碼錯誤' }, 401);
  let body;
  try { body = await request.json(); } catch { return json({ ok: false, error: '格式錯誤' }, 400); }
  const content = String(body.content || '').trim();
  if (!content) return json({ ok: false, error: '內容不能為空' }, 400);
  if (content.length > 5000) return json({ ok: false, error: '最多 5000 字' }, 400);
  const res = await fetch(`${SUPABASE_URL}/rest/v1/private_chat`, {
    method: 'POST',
    headers: { ...sbHeaders(env), 'Prefer': 'return=representation' },
    body: JSON.stringify({ role: 'user', content }),
  });
  if (!res.ok) return json({ ok: false, error: '發送失敗' }, 502);
  const rows = await res.json();
  return json({ ok: true, message: rows[0] });
}
