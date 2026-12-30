export default async function handler(req,res){
 if(req.method==='GET'){
  if(req.query['hub.verify_token']==='calvone_verify_123')
   return res.status(200).send(req.query['hub.challenge']);
  return res.status(403).send('bad token');
 }
 const body=req.body||{};
 const key='sb_publishable_epS35eDQAkCMY5EglGbhnQ_LlzxpBYG';
 const log=async(data)=>{
  try{await fetch('https://apvdarrqsjicgqvttsef.supabase.co/rest/v1/webhook_logs',{
   method:'POST',headers:{apikey:key,Authorization:`Bearer ${key}`,'Content-Type':'application/json'},
   body:JSON.stringify({body:data})
  });}catch(e){}
 };
 await log({type:'webhook',body});
 try{
  for(const entry of body.entry||[]){
   let rows=await (await fetch(`https://apvdarrqsjicgqvttsef.supabase.co/rest/v1/instagram_connections?instagram_id=eq.${entry.id}&select=*`,{headers:{apikey:key,Authorization:`Bearer ${key}`}})).json();
   if(!rows||!rows[0]){
    rows=await (await fetch(`https://apvdarrqsjicgqvttsef.supabase.co/rest/v1/instagram_connections?select=*&limit=1`,{headers:{apikey:key,Authorization:`Bearer ${key}`}})).json();
   }
   const conn=rows&&rows[0];
   if(!conn){await log({type:'no_connection',entry_id:entry.id});continue;}
   for(const change of entry.changes||[]){
    const v=change.value||{};
    const text=(v.text||'').trim().toUpperCase();
    if(change.field==='comments'&&text.includes('LINK')){
     const r=await fetch(`https://graph.facebook.com/v21.0/${conn.page_id}/messages?access_token=${conn.page_access_token}`,{
      method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({recipient:{comment_id:v.id},message:{text:'Hi! Here is your booking link: https://calvone.vercel.app'}})
     });
     await log({type:'dm_result',status:r.status,result:await r.text()});
    }
   }
   for(const msg of entry.messaging||[]){
    if(msg.message&&msg.message.text&&!msg.message.is_echo){
     const r=await fetch(`https://graph.facebook.com/v21.0/${conn.page_id}/messages?access_token=${conn.page_access_token}`,{
      method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({recipient:{id:msg.sender.id},message:{text:'Hi! Thanks for messaging us. Book here: https://calvone.vercel.app'}})
     });
     await log({type:'dm_result',status:r.status,result:await r.text()});
    }
   }
  }
 }catch(e){await log({type:'error',error:String(e)});}
 return res.status(200).send('ok');
}
