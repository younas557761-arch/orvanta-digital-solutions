import {getClient} from "../../../lib/client-auth";
import {getPool,ensureSchema} from "../../../lib/db";
export default async function handler(req,res){
 if(req.method!=="GET")return res.status(405).end();
 const client=await getClient(req);if(!client)return res.status(401).json({error:"Please sign in."});
 try{await ensureSchema();const q=await getPool().query("select full_name,email from public.client_accounts where id=$1 and active=true",[client.id]);if(!q.rowCount)return res.status(401).json({error:"Account unavailable."});return res.status(200).json({authenticated:true,client:q.rows[0]});}
 catch(e){console.error(e.message);return res.status(500).json({error:"Could not load account."});}
}
