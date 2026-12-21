import {getPool,ensureSchema} from "../../../lib/db";
import {requireAdmin} from "../../../lib/admin-auth";
export default async function handler(req,res){
 if(!await requireAdmin(req,res))return;
 try{await ensureSchema();
  if(req.method==="POST"){
   const b=req.body||{},inquiryId=String(b.inquiryId||""),fileName=String(b.fileName||"").trim().slice(0,255),publicId=String(b.publicId||"").trim(),format=String(b.format||"").slice(0,32),bytes=Number(b.bytes||0);
   if(!/^[0-9a-f-]{36}$/i.test(inquiryId)||!fileName||!/^orvanta\/deliverables\//.test(publicId)||!Number.isFinite(bytes)||bytes<1||bytes>50*1024*1024)return res.status(400).json({error:"Invalid project file details. Maximum size is 50 MB."});
   const q=await getPool().query("select email from public.inquiries where id=$1 and inquiry_type in ('online_service','project_submission')",[inquiryId]);
   if(!q.rowCount)return res.status(404).json({error:"Project not found."});
   const saved=await getPool().query("insert into public.project_deliverables(inquiry_id,client_email,file_name,public_id,resource_type,delivery_type,file_format,bytes) values($1,$2,$3,$4,'raw','authenticated',$5,$6) returning id,file_name,created_at",[inquiryId,q.rows[0].email,fileName,publicId,format,bytes]);
   return res.status(201).json({ok:true,file:saved.rows[0]});
  }
  if(req.method==="GET"){
   const q=await getPool().query("select d.id,d.inquiry_id,d.file_name,d.created_at,d.bytes,i.full_name,i.email,i.project_title,i.service from public.project_deliverables d join public.inquiries i on i.id=d.inquiry_id order by d.created_at desc limit 300");
   return res.status(200).json({files:q.rows});
  }
  return res.status(405).end();
 }catch(e){console.error("Deliverables:",e.message);return res.status(500).json({error:"Could not process deliverables."})}
}