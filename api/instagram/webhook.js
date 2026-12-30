export default async function handler(req,res){
 if(req.method==='GET'){
  if(req.query['hub.verify_token']==='calvone_verify_123')
   return res.status(200).send(req.query['hub.challenge']);
  return res.status(403).send('bad token');
 }
 const body=req.body||{};
 try{
  for(const entry of body.entry||[]){
   const key='sb_publishable_epS35eDQAkCMY5EglGbhnQ_LlzxpBYG';
   const rows=await (await fetch(`https://apvdarrqsjicgqvttsef.supabase.co/rest/v1/instagram_connections?instagram_id=eq.${entry.id}&select=*`,{headers:{apikey:key,Authorization:`Bearer ${key}`}})).json();
   const conn=rows&&rows[0];
   if(!conn) continue;
   for(const change of entry.changes||[]){
    const v=change.value||{};
    const text=(v.text||'').trim().toUpperCase();
    if(change.field==='comments'&&text.includes('LINK')){
     await fetch(`https://graph.facebook.com/v21.0/${conn.page_id}/messages?access_token=${conn.page_access_token}`,{
      method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({recipient:{comment_id:v.id},message:{text:'Hi! Here is your booking link: https://calvone.vercel.app'}})
     });
    }
   }
   for(const msg of entry.messaging||[]){
    if(msg.message&&msg.message.text&&!msg.message.is_echo){
     await fetch(`https://graph.facebook.com/v21.0/${conn.page_id}/messages?access_token=${conn.page_access_token}`,{
      method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({recipient:{id:msg.sender.id},message:{text:'Hi! Thanks for messaging us. Book here: https://calvone.vercel.app'}})
     });
    }
   }
  }
 }catch(e){}
 return res.status(200).send('ok');
}
