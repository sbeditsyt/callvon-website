export default async function handler(req, res) {
  const code = req.query.code;
  if (!code) return res.status(400).send("No code received");
  const params = new URLSearchParams({
    client_id: process.env.INSTAGRAM_APP_ID,
    client_secret: process.env.INSTAGRAM_APP_SECRET,
    redirect_uri: "https://calvone.vercel.app/api/instagram/callback",
    code: code,
  });
  const r = await fetch("https://graph.facebook.com/v21.0/oauth/access_token?" + params);
  const data = await r.json();
  if (!data.access_token) {
    console.log("Token error:", JSON.stringify(data));
    return res.status(400).send("Connection failed. Please try again.");
  }
  console.log("Instagram connected, token received");
  return res.status(200).send("Instagram connected successfully. You can close this tab.");
}
