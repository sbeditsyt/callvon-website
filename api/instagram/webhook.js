module.exports = async (req,res)=>{
 if(req.method==='GET'){
  if(req.query['hub.verify_token']==='calvone_verify_123')
   return res.status(200).send(req.query['hub.challenge']);
  return res.status(403).send('bad token');
 }
 const body=req.body||{};
 const key='sb_publishable_epS35eDQAkCMY5EglGbhnQ_LlzxpBYG';
 const headers={apikey:key,Authorization:'Bearer '+key};
 const log=async(data)=>{
  try{await fetch('https://apvdarrqsjicgqvttsef.supabase.co/rest/v1/webhook_logs',{
   method:'POST',headers:{...headers,'Content-Type':'application/json'},
   body:JSON.stringify({body:data})
  });}catch(e){}
 };
 await log({type:'webhook',body});
 try{
  for(const entry of body.entry||[]){
   let rows=await (await fetch('https://apvdarrqsjicgqvttsef.supabase.co/rest/v1/instagram_connections?instagram_id=eq.'+entry.id+'&select=*',{headers})).json();
   if(!rows||!rows[0]){
    rows=await (await fetch('https://apvdarrqsjicgqvttsef.supabase.co/rest/v1/instagram_connections?select=*&limit=1',{headers})).json();
   }
   const conn=rows&&rows[0];
   if(!conn) continue;
   for(const change of entry.changes||[]){
    const v=change.value||{};
    const clean=(v.text||'').toLowerCase().replace(/[^a-z0-9 ]/g,' ');
    const hasLink=/\blink\b/.test(clean);
    if(change.field==='comments'&&hasLink){
     const mediaId=v.media&&v.media.id;
     let text='Hi! Here is your link: https://calvone.vercel.app';
     if(mediaId){
      const links=await (await fetch('https://apvdarrqsjicgqvttsef.supabase.co/rest/v1/post_links?instagram_id=eq.'+conn.instagram_id+'&media_id=eq.'+mediaId+'&select=*&limit=1',{headers})).json();
      if(links&&links[0]) text=(links[0].message||'Hi! Here is your link:')+' '+links[0].link;
     }
     const r=await fetch('https://graph.facebook.com/v21.0/'+conn.page_id+'/messages?access_token='+conn.page_access_token,{
      method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({recipient:{comment_id:v.id},message:{text}})
     });
     await log({type:'dm_result',status:r.status,result:await r.text()});
    }
   }
  }
 }catch(e){await log({type:'error',error:String(e)});}
 return res.status(200).send('ok');
};
