import { getPool } from "../../../lib/db";
import { ensureTechnologySchema } from "../../../lib/technology-db";
import { requireAdmin } from "../../../lib/admin-auth";
export default async function handler(req,res){
  if(!await requireAdmin(req,res))return;
  try{
    await ensureTechnologySchema();
    const db=getPool();
    if(req.method==="GET"){
      const [products,jobs]=await Promise.all([
        db.query("select * from public.technology_products order by created_at desc limit 200"),
        db.query("select * from public.technology_jobs order by created_at desc limit 200")
      ]);
      return res.status(200).json({products:products.rows,jobs:jobs.rows});
    }
    if(req.method==="PATCH"){
      const {kind,id,status}=req.body||{};
      if(!["product","job"].includes(kind)||!["approved","rejected","pending"].includes(status)||typeof id!=="string")return res.status(400).json({error:"Invalid moderation request."});
      const table=kind==="product"?"technology_products":"technology_jobs";
      const q=await db.query("update public."+table+" set status=$1 where id=$2 returning id,status",[status,id]);
      if(!q.rowCount)return res.status(404).json({error:"Submission not found."});
      return res.status(200).json({ok:true,item:q.rows[0]});
    }
    return res.status(405).json({error:"Method not allowed"});
  }catch(e){console.error("Admin technology:",e.message);return res.status(500).json({error:"Could not load technology submissions."});}
}
