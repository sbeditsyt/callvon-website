export default async function handler(req, res) {
  if (req.method === 'GET') {
    return res.status(200).send(req.query['hub.challenge'] || 'ok');
  }
  if (req.method !== 'POST') return res.status(200).send('ok');

  const SUPABASE_URL = 'https://apvdarrqsjicgqvttsef.supabase.co';
  const SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || 'sb_publishable_epS35eDQAkCMY5Eg1GbhnQ_LlzxpBYG';
  const headers = {
    apikey: SUPABASE_KEY,
    Authorization: `Bearer ${SUPABASE_KEY}`,
    'Content-Type': 'application/json'
  };

  async function log(body) {
    try {
      await fetch(`${SUPABASE_URL}/rest/v1/webhook_logs`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ body })
      });
    } catch (e) {}
  }

  try {
    const entry = req.body?.entry?.[0];
    const change = entry?.changes?.[0];
    const value = change?.value || req.body?.sample?.value || {};
    const text = (value.text || '').toLowerCase();
    const commentId = value.id;
    const fromId = value.from?.id;

    if (!commentId || !text.includes('link')) {
      await log({ type: 'ignored', entry_id: entry?.id || null, text: value.text || null });
      return res.status(200).send('ok');
    }

    if (entry && String(fromId) === String(entry.id)) {
      return res.status(200).send('ok');
    }

    const r = await fetch(
      `${SUPABASE_URL}/rest/v1/instagram_connections?select=*&limit=1`,
      { headers }
    );
    const rows = await r.json();
    const conn = Array.isArray(rows) ? rows[0] : null;

    if (!conn) {
      await log({ type: 'no_connection_row', entry_id: entry?.id || null, status: r.status, rows });
      return res.status(200).send('ok');
    }

    const token = conn.page_access_token || conn.access_token || conn.token;
    const igId = conn.instagram_id || entry?.id;

    const msg = {
      recipient: { comment_id: commentId },
      message: { text: 'Hi! Here is your link: https://calvone.vercel.app' }
    };

    let sent = await fetch(
      `https://graph.facebook.com/v21.0/${igId}/messages?access_token=${token}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(msg)
      }
    );
    let out = await sent.text();

    if (!sent.ok) {
      sent = await fetch(
        `https://graph.facebook.com/v21.0/me/messages?access_token=${token}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(msg)
        }
      );
      out = await sent.text();
    }

    await log({
      type: sent.ok ? 'dm_sent' : 'dm_error',
      entry_id: entry?.id || null,
      comment_id: commentId,
      response: out.slice(0, 500)
    });
  } catch (e) {
    await log({ type: 'error', message: e.message });
  }

  return res.status(200).send('ok');
}
