export default async function handler(req, res) {
  const code = req.query.code;
  if (!code) return res.status(400).send("No code received");
  const p = new URLSearchParams({
    client_id: process.env.INSTAGRAM_APP_ID,
    client_secret: process.env.INSTAGRAM_APP_SECRET,
    redirect_uri: "https://calvone.vercel.app/api/instagram/callback",
    code: code,
  });
  const r = await fetch("https://graph.facebook.com/v21.0/oauth/access_token?" + p);
  const data = await r.json();
  if (!data.access_token) {
    console.log("Token error:", JSON.stringify(data));
    return res.status(400).send("Connection failed. Please try again.");
  }
  const p2 = new URLSearchParams({
    grant_type: "fb_exchange_token",
    client_id: process.env.INSTAGRAM_APP_ID,
    client_secret: process.env.INSTAGRAM_APP_SECRET,
    fb_exchange_token: data.access_token,
  });
  const r2 = await fetch("https://graph.facebook.com/v21.0/oauth/access_token?" + p2);
  const longData = await r2.json();
  const userToken = longData.access_token || data.access_token;
  const fields = "id,name,access_token,instagram_business_account{id,username}";
  const r3 = await fetch("https://graph.facebook.com/v21.0/me/accounts?fields=" + encodeURIComponent(fields) + "&access_token=" + userToken);
  const pages = await r3.json();
  const page = (pages.data || []).find(x => x.instagram_business_account);
  if (!page) {
    console.log("No Instagram page:", JSON.stringify(pages));
    return res.status(400).send("No Instagram professional account found linked to a Facebook Page.");
  }
  const ig = page.instagram_business_account;
  const save = await fetch(process.env.SUPABASE_URL + "/rest/v1/instagram_connections?on_conflict=ig_user_id", {
    method: "POST",
    headers: {
      apikey: process.env.SUPABASE_SERVICE_ROLE_KEY,
      Authorization: "Bearer " + process.env.SUPABASE_SERVICE_ROLE_KEY,
      "Content-Type": "application/json",
      Prefer: "resolution=merge-duplicates",
    },
    body: JSON.stringify({
      ig_user_id: ig.id,
      username: ig.username,
      page_id: page.id,
      access_token: page.access_token,
    }),
  });
  if (!save.ok) {
    console.log("Save error:", await save.text());
    return res.status(500).send("Connected, but saving failed. Please try again.");
  }
  return res.status(200).send("Instagram connected successfully: @" + ig.username + ". You can close this tab.");
}
