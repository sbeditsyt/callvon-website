module.exports = async (req,res)=>{
 try{
  const key='sb_publishable_epS35eDQAkCMY5EglGbhnQ_LlzxpBYG';
  const headers={apikey:key,Authorization:'Bearer '+key};
  const username=req.query.username;
  let url='https://apvdarrqsjicgqvttsef.supabase.co/rest/v1/instagram_connections?select=*&limit=1';
  if(username) url='https://apvdarrqsjicgqvttsef.supabase.co/rest/v1/instagram_connections?username=eq.'+encodeURIComponent(username)+'&select=*&limit=1';
  const rows=await (await fetch(url,{headers})).json();
  const conn=rows&&rows[0];
  if(!conn) return res.json({error:'Instagram not connected'});
  const fields='id,caption,media_type,media_url,thumbnail_url,permalink,timestamp';
  const data=await (await fetch('https://graph.facebook.com/v21.0/'+conn.instagram_id+'/media?fields='+fields+'&limit=24&access_token='+conn.page_access_token)).json();
  if(data.error) return res.json({error:data.error.message});
  const links=await (await fetch('https://apvdarrqsjicgqvttsef.supabase.co/rest/v1/post_links?instagram_id=eq.'+conn.instagram_id+'&select=*',{headers})).json();
  const posts=(data.data||[]).map(p=>{
   const saved=(links||[]).find(l=>l.media_id===p.id);
   return {...p,saved_link:saved?saved.link:'',saved_message:saved?saved.message:''};
  });
  return res.json({username:conn.username,instagram_id:conn.instagram_id,posts});
 }catch(e){
  return res.json({error:String(e.message||e)});
 }
};
