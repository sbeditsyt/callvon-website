export default async function handler(req, res) {
  try {
    const code = req.query.code;
    if (!code) return res.redirect("/?instagram=error_no_code");
    const secret = process.env.INSTAGRAM_APP_SECRET || process.env.META_APP_SECRET;
    if (!secret) return res.redirect("/?instagram=error_no_secret");
    const p = new URLSearchParams({
      client_id: "1198397996219014",
      client_secret: secret,
      redirect_uri: "https://calvone.vercel.app/api/instagram/callback",
      code: code
    });
    const r = await fetch("https://graph.facebook.com/v21.0/oauth/access_token?" + p.toString());
    const data = await r.json();
    if (!data.access_token) return res.redirect("/?instagram=error_token");
    const r2 = await fetch("https://graph.facebook.com/v21.0/me/accounts?fields=name,access_token,instagram_business_account{id,username}&access_token=" + data.access_token);
    const pages = await r2.json();
    const list = pages.data || [];
    const page = list.find(x => x.instagram_business_account);
    if (page) return res.redirect("/?instagram=connected&username=" + encodeURIComponent(page.instagram_business_account.username));
    const names = list.map(x => x.name).join(",") || "no_page";
    return res.redirect("/?instagram=connected&pages=" + encodeURIComponent(names));
  } catch (e) {
    return res.redirect("/?instagram=error_crash");
  }
}
