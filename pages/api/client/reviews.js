import {getClient} from "../../../lib/client-auth";
import {getPool,ensureSchema} from "../../../lib/db";
export default async function handler(req,res){
 const client=await getClient(req);if(!client)return res.status(401).json({error:"Please sign in."});
 try{await ensureSchema();
  if(req.method==="GET"){const q=await getPool().query("select r.id,r.inquiry_id,r.review,r.created_at from public.client_reviews r where lower(r.client_email)=lower($1) order by r.created_at desc",[client.email]);return res.status(200).json({reviews:q.rows})}
  if(req.method==="POST"){const inquiryId=String(req.body?.inquiryId||""),review=String(req.body?.review||"").trim().slice(0,2000);if(!/^[0-9a-f-]{36}$/i.test(inquiryId)||review.length<3)return res.status(400).json({error:"Write a review of at least 3 characters."});const owned=await getPool().query("select id from public.inquiries where id=$1 and lower(email)=lower($2) and inquiry_type in ('online_service','project_submission')",[inquiryId,client.email]);if(!owned.rowCount)return res.status(404).json({error:"Project not found."});const q=await getPool().query("insert into public.client_reviews(inquiry_id,client_email,review) values($1,$2,$3) returning id,created_at,review",[inquiryId,client.email,review]);return res.status(201).json({ok:true,review:q.rows[0]})}
  return res.status(405).end();
 }catch(e){console.error("Client reviews:",e.message);return res.status(500).json({error:"Could not save review."})}
}