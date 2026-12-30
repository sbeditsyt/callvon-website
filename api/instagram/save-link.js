module.exports = async (req,res)=>{
 if(req.method!=='POST') return res.json({error:'POST only'});
 try{
  const {instagram_id,media_id,link,message}=req.body||{};
  if(!instagram_id||!media_id||!link) return res.json({error:'instagram_id, media_id and link required'});
  const key='sb_publishable_epS35eDQAkCMY5EglGbhnQ_LlzxpBYG';
  const save=await fetch('https://apvdarrqsjicgqvttsef.supabase.co/rest/v1/post_links?on_conflict=instagram_id,media_id,keyword',{
   method:'POST',
   headers:{apikey:key,Authorization:'Bearer '+key,'Content-Type':'application/json',Prefer:'resolution=merge-duplicates'},
   body:JSON.stringify({instagram_id,media_id,keyword:'LINK',link,message:message||'Hi! Here is your link:'})
  });
  if(!save.ok) return res.json({error:await save.text()});
  return res.json({saved:true});
 }catch(e){
  return res.json({error:String(e.message||e)});
 }
};
