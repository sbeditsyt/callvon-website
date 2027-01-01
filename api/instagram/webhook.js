export default async function handler(req, res) {
  if (req.method === 'GET') {
    return res.status(200).send(req.query['hub.challenge'] || 'ok');
  }
  if (req.method !== 'POST') return res.status(200).send('ok');

  const SUPABASE_URL = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const headers = { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}`, 'Content-Type': 'application/json' };

  async function log(message) {
    try { await fetch(`${SUPABASE_URL}/rest/v1/webhook_logs`, { method: 'POST', headers, body: JSON.stringify({ message }) }); } catch (e) {}
  }

  try {
    const entry = req.body?.entry?.[0];
    const change = entry?.changes?.[0];
    const value = change?.value || {};
    const text = (value.text || '').toLowerCase();
    const commentId = value.id;
    const fromId = value.from?.id;

    if (!commentId || !text.includes('link')) {
      await log('ignored:' + JSON.stringify(req.body).slice(0, 400));
      return res.status(200).send('ok');
    }
    if (String(fromId) === String(entry.id)) return res.status(200).send('ok');

    const r = await fetch(`${SUPABASE_URL}/rest/v1/instagram_connections?select=*&limit=1`, { headers });
    const rows = await r.json();
    const conn = Array.isArray(rows) ? rows[0] : null;
    if (!conn) { await log('no_connection_row'); return res.status(200).send('ok'); }

    const token = conn.page_access_token || conn.access_token || conn.token;
    const igId = conn.instagram_id || entry.id;
    const msg = { recipient: { comment_id: commentId }, message: { text: 'Hi! Here is your link: https://calvone.vercel.app' } };

    let sent = await fetch(`https://graph.facebook.com/v21.0/${igId}/messages?access_token=${token}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(msg)
    });
    let out = await sent.text();
    if (!sent.ok) {
      sent = await fetch(`https://graph.facebook.com/v21.0/me/messages?access_token=${token}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(msg)
      });
      out = await sent.text();
    }
    await log((sent.ok ? 'dm_sent:' : 'dm_error:') + out.slice(0, 400));
  } catch (e) {
    await log('error:' + e.message);
  }
  return res.status(200).send('ok');
}
