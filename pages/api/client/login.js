import bcrypt from "bcryptjs";
import {getPool,ensureSchema} from "../../../lib/db";
import {createClientSession,setClientCookie} from "../../../lib/client-auth";
export default async function handler(req,res){
 if(req.method!=="POST")return res.status(405).json({error:"Method not allowed"});
 const email=String(req.body?.email||"").trim().toLowerCase(),password=req.body?.password;
 if(!email||typeof password!=="string"||password.length>200)return res.status(400).json({error:"Enter your email and password."});
 try{
  await ensureSchema();
  const q=await getPool().query("select id,full_name,email,password_hash from public.client_accounts where lower(email)=lower($1) and active=true limit 1",[email]);
  const c=q.rows[0];
  if(!c||!await bcrypt.compare(password,c.password_hash))return res.status(401).json({error:"Email or password is incorrect."});
  setClientCookie(res,await createClientSession(c.id,c.email));
  return res.status(200).json({ok:true,name:c.full_name});
 }catch(e){console.error("Client login:",e.message);return res.status(500).json({error:"Client portal is temporarily unavailable."});}
}
