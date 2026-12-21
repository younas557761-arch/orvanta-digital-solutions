import { getPool, ensureSchema } from "../../../lib/db";
import { requireAdmin } from "../../../lib/admin-auth";
const allowed = ["new","contacted","in_progress","completed","archived"];
export default async function handler(req,res) {
  if (!await requireAdmin(req,res)) return;
  try {
    await ensureSchema();
    if (req.method === "GET") {
      const result = await getPool().query("select id,created_at,inquiry_type,full_name,company,email,country,website,service,project_title,budget,deadline,description,status from public.inquiries order by created_at desc limit 500");
      return res.status(200).json({ inquiries: result.rows });
    }
    if (req.method === "PATCH") {
      const id=String(req.body?.id||""), status=String(req.body?.status||"");
      if (!/^[0-9a-f-]{36}$/i.test(id) || !allowed.includes(status)) return res.status(400).json({error:"Invalid inquiry or status"});
      const result=await getPool().query("update public.inquiries set status=$1 where id=$2 returning id,status",[status,id]);
      if (!result.rowCount) return res.status(404).json({error:"Request not found"});
      return res.status(200).json({ok:true,inquiry:result.rows[0]});
    }
    return res.status(405).json({error:"Method not allowed"});
  } catch(e) { console.error("Admin inquiries:",e.message); return res.status(500).json({error:"Could not process request"}); }
}
