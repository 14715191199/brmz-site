export async function onRequestPost(context) {
  const { request, env } = context;
  const json = (obj, status = 200) => new Response(JSON.stringify(obj), { status, headers: { 'Content-Type': 'application/json' } });
  let body;
  try { body = await request.json(); } catch { return json({ ok: false, error: '格式錯誤' }, 400); }
  const name = String(body.name || '匿名').slice(0, 50);
  const contact = String(body.contact || '未留').slice(0, 100);
  const content = String(body.content || '').trim();
  if (!content) return json({ ok: false, error: '內容不能為空' }, 400);
  if (content.length > 20000) return json({ ok: false, error: '內容最多 20000 字' }, 400);
  if (!env.RESEND_API_KEY) return json({ ok: false, error: '服務未配置' }, 500);
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: '本然明照反饋 <onboarding@resend.dev>',
      to: ['wu108168@gmail.com'],
      subject: '本然明照意見反饋',
      text: `暱稱：${name}\n聯繫方式：${contact}\n\n內容：\n${content}`
    })
  });
  if (!res.ok) return json({ ok: false, error: '發送失敗，請稍後再試' }, 502);
  return json({ ok: true });
}
