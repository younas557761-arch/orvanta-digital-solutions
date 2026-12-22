import bcrypt from "bcryptjs";
import {getPool,ensureSchema} from "../../../lib/db";
import {createClientSession,setClientCookie} from "../../../lib/client-auth";

export default async function handler(req,res){
 if(req.method!=="POST")return res.status(405).json({error:"Method not allowed"});
 const name=String(req.body?.name||"").trim().slice(0,120);
 const company=String(req.body?.company||"").trim().slice(0,180);
 const email=String(req.body?.email||"").trim().toLowerCase().slice(0,254);
 const phone=String(req.body?.phone||"").trim().slice(0,40);
 const website=String(req.body?.website||"").trim().slice(0,500);
 const password=req.body?.password;
 if(!name||!company||!email||!phone||typeof password!=="string")return res.status(400).json({error:"Complete all required business account fields."});
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return res.status(400).json({error:"Enter a valid business email address."});
 if(password.length<10||password.length>200)return res.status(400).json({error:"Password must be at least 10 characters."});
 if(website && !/^https?:\/\//i.test(website))return res.status(400).json({error:"Website must start with https:// or http://."});
 try{
  await ensureSchema();
  const hash=await bcrypt.hash(password,12);
  const q=await getPool().query("insert into public.client_accounts(full_name,email,password_hash,company_name,phone,website) values($1,$2,$3,$4,$5,$6) on conflict(email) do nothing returning id,full_name,email",[name,email,hash,company,phone,website||null]);
  if(!q.rowCount)return res.status(409).json({error:"An account with this email already exists. Please sign in or contact ORVANTA support."});
  setClientCookie(res,await createClientSession(q.rows[0].id,q.rows[0].email));
  return res.status(201).json({ok:true,name:q.rows[0].full_name});
 }catch(e){console.error("Client registration:",e.message);return res.status(500).json({error:"Registration is temporarily unavailable. Please try again later."});}
}
