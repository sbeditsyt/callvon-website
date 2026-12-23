export default async function handler(req, res) {
  const out = {
    has_url: !!process.env.SUPABASE_URL,
    url_start: (process.env.SUPABASE_URL || "").slice(0, 30),
    has_key: !!process.env.SUPABASE_SERVICE_ROLE_KEY,
    key_length: (process.env.SUPABASE_SERVICE_ROLE_KEY || "").length,
  };
  const r = await fetch(process.env.SUPABASE_URL + "/rest/v1/webhook_logs", {
    method: "POST",
    headers: {
      apikey: process.env.SUPABASE_SERVICE_ROLE_KEY,
      Authorization: "Bearer " + process.env.SUPABASE_SERVICE_ROLE_KEY,
      "Content-Type": "application/json",
      Prefer: "return=representation",
    },
    body: JSON.stringify({ message: "test log" }),
  });
  out.status = r.status;
  out.response = await r.text();
  return res.status(200).send(JSON.stringify(out, null, 2));
}
