// Private chat API for the site owner only.
// Password + Supabase secret live in Cloudflare Pages env vars:
// CHAT_PASSWORD, CHAT_SECRET, SUPABASE_ANON_KEY
//
// Attachments (lightweight relay): file bytes are stored base64 in a
// private_chat row whose content starts with "[FILEDATA]" + JSON
// {name, mime, size, data}. The visible message is a normal row:
// "[附件] name (size) #file:<dataRowId>". Message listing filters out
// FILEDATA rows. After the owner confirms download, the data row is
// deleted (DELETE requires the anon delete grant + RLS policy on
// private_chat; see chat-bridge README / task report for the SQL).
const SUPABASE_URL = 'https://vedieukujrxebchgrbiq.supabase.co';
const MAX_FILE_BYTES = 8 * 1024 * 1024;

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

async function insertRow(env, role, content) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/private_chat`, {
    method: 'POST',
    headers: { ...sbHeaders(env), 'Prefer': 'return=representation' },
    body: JSON.stringify({ role, content }),
  });
  if (!res.ok) return null;
  const rows = await res.json();
  return rows[0] || null;
}

function fmtSize(n) {
  if (n < 1024) return n + ' B';
  if (n < 1024 * 1024) return (n / 1024).toFixed(1) + ' KB';
  return (n / 1024 / 1024).toFixed(2) + ' MB';
}

export async function onRequestGet(context) {
  const { request, env } = context;
  if (!authed(request, env)) return json({ ok: false, error: '密碼錯誤' }, 401);
  const url = new URL(request.url);

  const fileId = parseInt(url.searchParams.get('file') || '0', 10) || 0;
  if (fileId) {
    const res = await fetch(
      `${SUPABASE_URL}/rest/v1/private_chat?select=id,content&id=eq.${fileId}`,
      { headers: sbHeaders(env) }
    );
    if (!res.ok) return json({ ok: false, error: '讀取失敗' }, 502);
    const rows = await res.json();
    if (!rows.length || !String(rows[0].content).startsWith('[FILEDATA]')) {
      return json({ ok: false, error: '文件不存在或已刪除' }, 404);
    }
    let f;
    try { f = JSON.parse(rows[0].content.slice('[FILEDATA]'.length)); }
    catch { return json({ ok: false, error: '文件損壞' }, 502); }
    return json({ ok: true, name: f.name, mime: f.mime, size: f.size, data_base64: f.data });
  }

  const after = parseInt(url.searchParams.get('after') || '0', 10) || 0;
  const res = await fetch(
    `${SUPABASE_URL}/rest/v1/private_chat?select=id,role,content,created_at&id=gt.${after}&content=not.like.%5BFILEDATA%5D*&order=id.asc&limit=100`,
    { headers: sbHeaders(env) }
  );
  if (!res.ok) return json({ ok: false, error: '讀取失敗' }, 502);
  return json({ ok: true, messages: await res.json() });
}

async function deleteFile(env, id) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/private_chat?id=eq.${id}`, {
    method: 'DELETE',
    headers: { ...sbHeaders(env), 'Prefer': 'return=representation' },
  });
  if (!res.ok) return false;
  const rows = await res.json().catch(() => []);
  return Array.isArray(rows) && rows.length > 0;
}

export async function onRequestDelete(context) {
  const { request, env } = context;
  if (!authed(request, env)) return json({ ok: false, error: '密碼錯誤' }, 401);
  const url = new URL(request.url);
  const id = parseInt(url.searchParams.get('file') || '0', 10) || 0;
  if (!id) return json({ ok: false, error: '缺少文件編號' }, 400);
  const ok = await deleteFile(env, id);
  return ok ? json({ ok: true }) : json({ ok: false, error: '刪除失敗' }, 502);
}

export async function onRequestPost(context) {
  const { request, env } = context;
  if (!authed(request, env)) return json({ ok: false, error: '密碼錯誤' }, 401);
  let body;
  try { body = await request.json(); } catch { return json({ ok: false, error: '格式錯誤' }, 400); }

  if (body.delete_file) {
    const id = parseInt(body.delete_file, 10) || 0;
    if (!id) return json({ ok: false, error: '缺少文件編號' }, 400);
    const ok = await deleteFile(env, id);
    return ok ? json({ ok: true }) : json({ ok: false, error: '刪除失敗' }, 502);
  }

  if (body.file) {
    const name = String(body.file.name || 'file').slice(0, 200);
    const mime = String(body.file.mime || 'application/octet-stream').slice(0, 100);
    const data = String(body.file.data_base64 || '');
    if (!data) return json({ ok: false, error: '文件為空' }, 400);
    const size = Math.floor(data.length * 3 / 4);
    if (size > MAX_FILE_BYTES) return json({ ok: false, error: '文件超過 8MB，請走微信發送' }, 413);
    const dataRow = await insertRow(env, 'muse', '[FILEDATA]' + JSON.stringify({ name, mime, size, data }));
    if (!dataRow) return json({ ok: false, error: '上傳失敗' }, 502);
    const msg = await insertRow(env, 'user', `[附件] ${name} (${fmtSize(size)}) #file:${dataRow.id}`);
    if (!msg) return json({ ok: false, error: '發送失敗' }, 502);
    return json({ ok: true, message: msg, file_id: dataRow.id });
  }

  const content = String(body.content || '').trim();
  if (!content) return json({ ok: false, error: '內容不能為空' }, 400);
  if (content.length > 5000) return json({ ok: false, error: '最多 5000 字' }, 400);
  const row = await insertRow(env, 'user', content);
  if (!row) return json({ ok: false, error: '發送失敗' }, 502);
  return json({ ok: true, message: row });
}
