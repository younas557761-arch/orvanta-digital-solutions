import {getPool,ensureSchema} from "../../../lib/db";
import {requireAdmin} from "../../../lib/admin-auth";
export default async function handler(req,res){
 if(req.method!=="GET")return res.status(405).json({error:"Method not allowed"});
 if(!await requireAdmin(req,res))return;
 try{
  await ensureSchema();
  const q=await getPool().query("select r.id,r.inquiry_id,r.client_email,r.review,r.created_at,i.full_name,i.project_title,i.service from public.client_reviews r join public.inquiries i on i.id=r.inquiry_id order by r.created_at desc limit 300");
  return res.status(200).json({reviews:q.rows});
 }catch(e){console.error("Admin reviews:",e.message);return res.status(500).json({error:"Could not load client reviews."});}
}