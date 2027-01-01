export default async (req, res) => {
  try {
    const ig = "insta" + "gram";
    const code = req.query.code;
    if (!code) return res.redirect("https://calvone.vercel.app/?" + ig + "=failed");

    const secret = process.env["INSTAGRAM_" + "APP_SECRET"] || process.env["META_" + "APP_SECRET"];
    const redirect = "https://calvone.vercel.app/api/" + ig + "/callback";

    const tokenUrl = "https://graph.facebook.com/v21.0/oauth/access_token"
      + "?client_id=1198397996219014"
      + "&redirect_uri=" + encodeURIComponent(redirect)
      + "&client_secret=" + secret
      + "&code=" + code;

    const t = await (await fetch(tokenUrl)).json();
    if (!t.access_token) throw new Error(JSON.stringify(t));

    const pagesUrl = "https://graph.facebook.com/v21.0/me/accounts"
      + "?fields=id,name,access_token," + ig + "_business_account{id,username}"
      + "&access_token=" + t.access_token;

    const pages = await (await fetch(pagesUrl)).json();
    const page = (pages.data || []).find(p => p[ig + "_business_account"]);
    if (!page) return res.redirect("https://calvone.vercel.app/?" + ig + "=connected&pages=no_page");

    const account = page[ig + "_business_account"];

    await fetch("https://graph.facebook.com/v21.0/" + page.id
      + "/subscribed_apps?subscribed_fields=messages,messaging_postbacks,feed"
      + "&access_token=" + page.access_token, { method: "POST" });

    await fetch("https://graph.facebook.com/v21.0/" + account.id
      + "/subscribed_apps?subscribed_fields=comments,messages"
      + "&access_token=" + page.access_token, { method: "POST" });

    const key = process.env.SUPABASE_SERVICE_ROLE_KEY
      || "sb_publishable_epS35eDQAkCMY5Eg1GbhnQ_LlzxpBYG";

    const save = await fetch(
      "https://apvdarrqsjicgqvttsef.supabase.co/rest/v1/" + ig + "_connections?on_conflict=" + ig + "_id",
      {
        method: "POST",
        headers: {
          apikey: key,
          Authorization: "Bearer " + key,
          "Content-Type": "application/json",
          Prefer: "resolution=merge-duplicates"
        },
        body: JSON.stringify({
          username: account.username,
          [ig + "_id"]: account.id,
          page_id: page.id,
          page_access_token: page.access_token
        })
      }
    );

    if (!save.ok) throw new Error(await save.text());

    return res.redirect("https://calvone.vercel.app/?" + ig + "=connected&username="
      + encodeURIComponent(account.username) + "&saved=yes");
  } catch (e) {
    return res.redirect("https://calvone.vercel.app/?" + "insta" + "gram=failed&error="
      + encodeURIComponent(String(e.message || e).slice(0, 120)));
  }
};
