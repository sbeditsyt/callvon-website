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
export default async function handler(req, res) {
  const code = req.query.code;
  if (!code) return res.status(400).send("No code received");
  const p = new URLSearchParams({
    client_id: process.env.【entity-INSTAGRAM_APP_ID¦canonical_name=Instagram】,
    client_secret: process.env.【entity-INSTAGRAM_APP_SECRET¦canonical_name=Instagram】,
    redirect_uri: "https://calvone.vercel.app/api/instagram/callback",
    code: code,
  });
  const r = await fetch("https://graph.facebook.com/v21.0/oauth/access_token?" + p);
  const data = await r.json();
  if (!data.access_token) {
    await log("Token error: " + JSON.stringify(data));
    return res.status(400).send("Connection failed. Please try again.");
  }
  const token = data.access_token;
  const appToken = process.env.【entity-INSTAGRAM_APP_ID¦canonical_name=Instagram】 + "|" + process.env.【entity-INSTAGRAM_APP_SECRET¦canonical_name=Instagram】;
  const dbg = await (await fetch("https://graph.facebook.com/v21.0/debug_token?input_token=" + token + "&access_token=" + appToken)).json();
  await log("Debug: " + JSON.stringify(dbg));
  let igId = null;
  const scopes = (dbg.data && dbg.data.granular_scopes) || [];
  for (const s of scopes) {
    if (s.scope && s.scope.indexOf("instagram") === 0 && s.target_ids && s.target_ids.length) {
      igId = s.target_ids[0];
      break;
    }
  }
  if (!igId) {
    const me = await (await fetch("https://graph.facebook.com/v21.0/me?fields=id,name&access_token=" + token)).json();
    await log("Me: " + JSON.stringify(me));
    return res.status(400).send("Instagram account not found. Please try again.");
  }
  const ig = await (await fetch("https://graph.facebook.com/v21.0/" + igId + "?fields=username&access_token=" + token)).json();
  await log("IG: " + JSON.stringify(ig));
  const headers = {
    apikey: process.env.SUPABASE_SERVICE_ROLE_KEY,
    Authorization: "Bearer " + process.env.SUPABASE_SERVICE_ROLE_KEY,
    "Content-Type": "application/json",
  };
  await fetch(process.env.SUPABASE_URL + "/rest/v1/instagram_connections?ig_user_id=eq." + igId, {
    method: "DELETE",
    headers: headers,
  });
  const save = await fetch(process.env.SUPABASE_URL + "/rest/v1/instagram_connections", {
    method: "POST",
    headers: headers,
    body: JSON.stringify({
      ig_user_id: igId,
      instagram_username: ig.username || "",
      facebook_page_id: igId,
      access_token: token,
    }),
  });
  if (!save.ok) {
    await log("Save error: " + (await save.text()));
    return res.status(500).send("Connected, but saving failed. Please try again.");
  }
  const s2 = await fetch("https://graph.facebook.com/v21.0/" + igId + "/subscribed_apps?subscribed_fields=comments,messages&access_token=" + token, { method: "POST" });
  await log("IG subscribe: " + s2.status + " " + (await s2.text()));
  return res.status(200).send("Instagram connected successfully: @" + (ig.username || "") + ". You can close this tab.");
}
