import crypto from "crypto";
import { requireAdmin } from "../../../lib/admin-auth";
export default async function handler(req,res) {
  if (req.method !== "POST") return res.status(405).end();
  if (!await requireAdmin(req,res)) return;
  const { folder = "orvanta" } = req.body || {};
  if (!process.env.CLOUDINARY_CLOUD_NAME || !process.env.CLOUDINARY_API_KEY || !process.env.CLOUDINARY_API_SECRET)
    return res.status(503).json({ error:"Image storage is not configured yet. Add the Cloudinary environment variables in Vercel." });
  const timestamp = Math.floor(Date.now()/1000);
  const safeFolder = String(folder).replace(/[^a-zA-Z0-9_/-]/g,"").slice(0,100) || "orvanta";
  const params = "folder="+safeFolder+"&timestamp="+timestamp;
  const signature = crypto.createHash("sha1").update(params+process.env.CLOUDINARY_API_SECRET).digest("hex");
  return res.status(200).json({ cloudName:process.env.CLOUDINARY_CLOUD_NAME, apiKey:process.env.CLOUDINARY_API_KEY, timestamp, folder:safeFolder, signature });
}
