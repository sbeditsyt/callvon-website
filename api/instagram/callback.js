export default async function handler(req,res){
 const code=req.query.code;
 if(!code) return res.redirect('https://calvone.vercel.app/?instagram=failed');
 const secret=process.env.INSTAGRAM_APP_SECRET||process.env.META_APP_SECRET;
 const redirect='https://calvone.vercel.app/api/instagram/callback';
 try{
  const t=await (await fetch(`https://graph.facebook.com/v21.0/oauth/access_token?client_id=1198397996219014&redirect_uri=${encodeURIComponent(redirect)}&client_secret=${secret}&code=${code}`)).json();
  if(!t.access_token) throw new Error(JSON.stringify(t));
  const pages=await (await fetch(`https://graph.facebook.com/v21.0/me/accounts?fields=id,name,access_token,instagram_business_account{id,username}&access_token=${t.access_token}`)).json();
  const page=(pages.data||[]).find(p=>p.instagram_business_account);
  if(!page) return res.redirect('https://calvone.vercel.app/?instagram=connected&pages=no_page');
  const ig=page.instagram_business_account;
  await fetch(`https://graph.facebook.com/v21.0/${page.id}/subscribed_apps?subscribed_fields=messages,messaging_postbacks,feed&access_token=${page.access_token}`,{method:'POST'});
  await fetch(`https://graph.facebook.com/v21.0/${ig.id}/subscribed_apps?subscribed_fields=comments,messages&access_token=${page.access_token}`,{method:'POST'});
  const key=process.env.SUPABASE_SERVICE_ROLE_KEY||'sb_publishable_epS35eDQAkCMY5EglGbhnQ_LlzxpBYG';
  const save=await fetch('https://apvdarrqsjicgqvttsef.supabase.co/rest/v1/instagram_connections?on_conflict=instagram_id',{
   method:'POST',
   headers:{apikey:key,Authorization:`Bearer ${key}`,'Content-Type':'application/json',Prefer:'resolution=merge-duplicates'},
   body:JSON.stringify({username:ig.username,instagram_id:ig.id,page_id:page.id,page_access_token:page.access_token})
  });
  if(!save.ok) throw new Error(await save.text());
  return res.redirect(`https://calvone.vercel.app/?instagram=connected&username=${encodeURIComponent(ig.username)}&saved=yes`);
 }catch(e){
  return res.redirect('https://calvone.vercel.app/?instagram=failed&error='+encodeURIComponent(String(e.message||e).slice(0,120)));
 }
