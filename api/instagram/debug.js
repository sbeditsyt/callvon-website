export default async function handler(req,res){
 const key='sb_publishable_epS35eDQAkCMY5EglGbhnQ_LlzxpBYG';
 const rows=await (await fetch('https://apvdarrqsjicgqvttsef.supabase.co/rest/v1/instagram_connections?select=*&limit=1',{headers:{apikey:key,Authorization:`Bearer ${key}`}})).json();
 const conn=rows&&rows[0];
 if(!conn) return res.json({error:'no connection'});
 const pageSub=await (await fetch(`https://graph.facebook.com/v21.0/${conn.page_id}/subscribed_apps?access_token=${conn.page_access_token}`)).json();
 const igSub=await (await fetch(`https://graph.facebook.com/v21.0/${conn.instagram_id}/subscribed_apps?access_token=${conn.page_access_token}`)).json();
 const igInfo=await (await fetch(`https://graph.facebook.com/v21.0/${conn.instagram_id}?fields=id,username&access_token=${conn.page_access_token}`)).json();
 return res.json({username:conn.username,instagram_id:conn.instagram_id,page_id:conn.page_id,page_subscribed:pageSub,ig_subscribed:igSub,ig_info:igInfo});
