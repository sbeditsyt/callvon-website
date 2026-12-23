async function log(msg) {
  try {
    await fetch(process.env.SUPABASE_URL + "/rest/v1/webhook_logs", {
      method: "POST",
      headers: {
        apikey: process.env.SUPABASE_SERVICE_ROLE_KEY,
        Authorization: "Bearer " + process.env.SUPABASE_SERVICE_ROLE_KEY,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ message: String(msg).slice(0, 900) }),
    });
  } catch (e) {}
}
async function sendDM(igId, token, commentId, fromId, text) {
  let r = await fetch("https://graph.facebook.com/v21.0/" + igId + "/messages", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      recipient: { comment_id: commentId },
      message: { text: text },
      access_token: token,
    }),
  });
  await log("Private reply: " + r.status + " " + (await r.text()));
}
async function getConnection(igId) {
  const url = process.env.SUPABASE_URL + "/rest/v1/instagram_connections?ig_user_id=eq." + igId + "&select=*";
  const r = await fetch(url, {
    headers: {
      apikey: process.env.SUPABASE_SERVICE_ROLE_KEY,
      Authorization: "Bearer " + process.env.SUPABASE_SERVICE_ROLE_KEY,
    },
  });
  const rows = await r.json();
  await log("Connection rows: " + (Array.isArray(rows) ? rows.length : JSON.stringify(rows)));
  return Array.isArray(rows) ? rows[0] || null : null;
}
export default async function handler(req, res) {
  if (req.method === "GET") {
    const mode = req.query["hub.mode"];
    const token = req.query["hub.verify_token"];
    const challenge = req.query["hub.challenge"];
    if (mode === "subscribe" && token === process.env.META_VERIFY_TOKEN) {
      return res.status(200).send(challenge);
    }
    return res.status(403).send("Forbidden");
  }
  if (req.method === "POST") {
    await log("Webhook body: " + JSON.stringify(req.body));
    const entries = (req.body && req.body.entry) || [];
    for (const entry of entries) {
      const changes = entry.changes || [];
      for (const change of changes) {
        if (change.field !== "comments") continue;
        const v = change.value || {};
        const text = (v.text || "").toLowerCase();
        const fromId = v.from && v.from.id;
        await log("Comment: " + text + " from: " + fromId + " entry: " + entry.id);
        if (!fromId || fromId === entry.id) continue;
        if (!text.includes("link")) continue;
        const conn = await getConnection(entry.id);
        if (!conn) { await log("No connection for " + entry.id); continue; }
        await sendDM(entry.id, conn.access_token, v.id, fromId, "Hi! Here is your link: https://calvone.vercel.app");
      }
    }
    return res.status(200).send("EVENT_RECEIVED");
  }
  return res.status(405).send("Method not allowed");
}
