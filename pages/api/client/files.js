import {v2 as cloudinary} from "cloudinary";
import {getClient} from "../../../lib/client-auth";
import {getPool,ensureSchema} from "../../../lib/db";
export default async function handler(req,res){
 if(req.method!=="GET")return res.status(405).end();
 const client=await getClient(req);if(!client)return res.status(401).json({error:"Please sign in."});
 try{
  await ensureSchema();
  const q=await getPool().query("select d.id,d.file_name,d.public_id,d.file_format,d.created_at,d.bytes,d.resource_type,d.delivery_type from public.project_deliverables d join public.inquiries i on i.id=d.inquiry_id where lower(i.email)=lower($1) and lower(d.client_email)=lower($1) order by d.created_at desc",[client.email]);
  if(!process.env.CLOUDINARY_CLOUD_NAME||!process.env.CLOUDINARY_API_KEY||!process.env.CLOUDINARY_API_SECRET)return res.status(503).json({error:"Secure file delivery is not configured."});
  cloudinary.config({cloud_name:process.env.CLOUDINARY_CLOUD_NAME,api_key:process.env.CLOUDINARY_API_KEY,api_secret:process.env.CLOUDINARY_API_SECRET,secure:true});
  const files=q.rows.map(f=>({id:f.id,file_name:f.file_name,created_at:f.created_at,bytes:Number(f.bytes||0),download_url:cloudinary.utils.private_download_url(f.public_id,f.file_format||undefined,{resource_type:"raw",type:"authenticated",attachment:true,expires_at:Math.floor(Date.now()/1000)+300})}));
  return res.status(200).json({files});
 }catch(e){console.error("Client files:",e.message);return res.status(500).json({error:"Could not load project files."})}
}