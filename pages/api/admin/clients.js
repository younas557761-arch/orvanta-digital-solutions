import crypto from "crypto";
import bcrypt from "bcryptjs";
import { getPool,ensureSchema } from "../../../lib/db";
import { requireAdmin } from "../../../lib/admin-auth";
export default async function handler(req,res){
 if(!await requireAdmin(req,res))return;
 if(req.method!=="POST")return res.status(405).json({error:"Method not allowed"});
 const name=String(req.body?.name||"").trim().slice(0,120),email=String(req.body?.email||"").trim().toLowerCase().slice(0,254);
 if(!name||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return res.status(400).json({error:"Enter a valid client name and email."});
 try{
  await ensureSchema();
  const requestedPassword=String(req.body?.password||"");
  if(requestedPassword && requestedPassword.length<8)return res.status(400).json({error:"Password must be at least 8 characters."});
  const temporaryPassword=requestedPassword || crypto.randomBytes(9).toString("base64url");
  const hash=await bcrypt.hash(temporaryPassword,12);
  const q=await getPool().query("insert into public.client_accounts(full_name,email,password_hash) values($1,$2,$3) on conflict(email) do update set full_name=excluded.full_name,password_hash=excluded.password_hash,active=true returning id,full_name,email",[name,email,hash]);
  const portal=(process.env.APP_URL||"https://orvanta-digital-solutions.vercel.app").replace(/\/$/,"")+"/client-portal.html";
  let emailSent=false,emailNote="Automatic email is not configured. Use the manual invitation draft.";
  if(process.env.RESEND_API_KEY && process.env.RESEND_FROM_EMAIL){
   const response=await fetch("https://api.resend.com/emails",{method:"POST",headers:{"Authorization":"Bearer "+process.env.RESEND_API_KEY,"Content-Type":"application/json"},body:JSON.stringify({from:process.env.RESEND_FROM_EMAIL,to:[email],subject:"Your ORVANTA Client Portal access",text:"Hello "+name+",\n\nYour ORVANTA Client Portal is ready.\nPortal: "+portal+"\nEmail: "+email+"\nTemporary password: "+temporaryPassword+"\n\nPlease sign in and keep your password private.\nORVANTA Digital Solutions"})});
   emailSent=response.ok;
   if(!response.ok)emailNote="Automatic email could not be sent. Use the manual invitation draft.";
  }
  return res.status(201).json({ok:true,client:q.rows[0],temporaryPassword,portal,emailSent,emailNote});
 }catch(e){console.error("Client account:",e.message);return res.status(500).json({error:"Could not create client account. Check whether the database is available."});}
}
