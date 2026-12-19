import { getPool, ensureSchema } from "../../lib/db";

const clean = (v, max=4000) => typeof v === "string" ? v.trim().slice(0,max) : "";
export default async function handler(req,res) {
  if (req.method !== "POST") return res.status(405).json({ error:"Method not allowed" });
  const b=req.body || {};
  const full_name=clean(b.name,120), email=clean(b.email,254), country=clean(b.country,100);
  const service=clean(b.service,120), description=clean(b.description,4000);
  if (!full_name || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !country || !service || !description)
    return res.status(400).json({error:"Please complete all required fields with a valid email."});
  try {
    await ensureSchema();
    const q=await getPool().query(
      `insert into public.inquiries (full_name,company,email,country,website,service,project_title,budget,deadline,description)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) returning id`,
      [full_name,clean(b.company,180)||null,email,country,clean(b.website,500)||null,service,clean(b.title,180)||null,clean(b.budget,80)||null,clean(b.deadline,10)||null,description]
    );
    return res.status(201).json({ok:true,id:q.rows[0].id});
  } catch(e) { console.error("Inquiry save failed:",e.message); return res.status(500).json({error:"We could not save your inquiry. Please try again later."}); }
}
