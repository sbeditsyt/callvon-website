export default async function handler(req, res) {
  const url = process.env.SUPABASE_URL + "/rest/v1/instagram_connections?select=*&order=created_at.desc&limit=1";
  const r = await fetch(url, {
    headers: {
      apikey: process.env.SUPABASE_SERVICE_ROLE_KEY,
      Authorization: "Bearer " + process.env.SUPABASE_SERVICE_ROLE_KEY,
    },
  });
  const rows = await r.json();
  const conn = rows[0];
  if (!conn) return res.status(404).send("No connection saved");
  const out = { username: conn.username, ig_user_id: conn.ig_user_id, page_id: conn.page_id };
  const calls = [
    ["ig_subscribe", "POST", "https://graph.facebook.com/v21.0/" + conn.ig_user_id + "/subscribed_apps?subscribed_fields=comments,messages&access_token=" + conn.access_token],
    ["page_subscribe", "POST", "https://graph.facebook.com/v21.0/" + conn.page_id + "/subscribed_apps?subscribed_fields=feed,messages&access_token=" + conn.access_token],
    ["ig_check", "GET", "https://graph.facebook.com/v21.0/" + conn.ig_user_id + "/subscribed_apps?access_token=" + conn.access_token],
    ["page_check", "GET", "https://graph.facebook.com/v21.0/" + conn.page_id + "/subscribed_apps?access_token=" + conn.access_token],
  ];
  for (const [name, method, u] of calls) {
    const x = await fetch(u, { method: method });
    out[name] = await x.text();
  }
  return res.status(200).send(JSON.stringify(out, null, 2));
}
