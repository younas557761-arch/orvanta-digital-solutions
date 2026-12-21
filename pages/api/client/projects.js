import {getClient} from "../../../lib/client-auth";
import {getPool,ensureSchema} from "../../../lib/db";
export default async function handler(req,res){
 if(req.method!=="GET")return res.status(405).end();
 const client=await getClient(req);if(!client)return res.status(401).json({error:"Please sign in."});
 try{await ensureSchema();const q=await getPool().query("select id,created_at,inquiry_type,service,project_title,budget,deadline,description,status from public.inquiries where lower(email)=lower($1) and inquiry_type in ('online_service','project_submission') order by created_at desc",[client.email]);return res.status(200).json({projects:q.rows});}
 catch(e){console.error("Client projects:",e.message);return res.status(500).json({error:"Could not load your projects."});}
}
