export default function handler(req, res) {
  const url = "https://www.facebook.com/dialog/oauth?client_id=1198397996219014&config_id=1655998202940729&display=popup&override_default_response_type=true&redirect_uri=https%3A%2F%2Fcalvone.vercel.app%2Fapi%2Finstagram%2Fcallback&response_type=code&state=calvone";
  res.writeHead(302, { Location: url });
  res.end();
}
