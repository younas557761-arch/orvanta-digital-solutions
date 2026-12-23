import { getPool } from "../../../lib/db";
import { ensureTechnologySchema } from "../../../lib/technology-db";
import { requireAdmin } from "../../../lib/admin-auth";
const clean=(v,n)=>typeof v==="string"?v.trim().slice(0,n):"";
export default async function handler(req,res){
 if(!await requireAdmin(req,res))return;
 try{
  await ensureTechnologySchema(); const db=getPool();
  if(req.method==="GET"){
   const q=await db.query("select * from public.technology_news order by created_at desc limit 200");
   return res.status(200).json({news:q.rows});
  }
  if(req.method==="POST"){
   const b=req.body||{},title=clean(b.title,200),category=clean(b.category,80),summary=clean(b.summary,1200),sourceName=clean(b.sourceName,120),sourceUrl=clean(b.sourceUrl,1000);
   if(!title||!category||summary.length<30)return res.status(400).json({error:"Enter a title, category and summary of at least 30 characters."});
   if(sourceUrl&&!/^https:\/\//i.test(sourceUrl))return res.status(400).json({error:"Source URL must use HTTPS."});
   const status=b.status==="published"?"published":"draft";
   const q=await db.query("insert into public.technology_news(title,category,summary,source_name,source_url,status) values($1,$2,$3,$4,$5,$6) returning id,status",[title,category,summary,sourceName||null,sourceUrl||null,status]);
   return res.status(201).json({ok:true,item:q.rows[0]});
  }
  if(req.method==="PATCH"){
   const id=clean(req.body?.id,60),status=req.body?.status;
   if(!id||!["draft","published","archived"].includes(status))return res.status(400).json({error:"Invalid news update."});
   const q=await db.query("update public.technology_news set status=$1 where id=$2 returning id,status",[status,id]);
   if(!q.rowCount)return res.status(404).json({error:"News item not found."});
   return res.status(200).json({ok:true,item:q.rows[0]});
  }
  return res.status(405).json({error:"Method not allowed"});
 }catch(e){console.error("Admin news:",e.message);return res.status(500).json({error:"Could not manage technology news."});}
}
