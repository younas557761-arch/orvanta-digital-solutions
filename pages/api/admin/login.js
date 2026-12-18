import bcrypt from "bcryptjs";
import { createSession, adminCookie } from "../../../lib/admin-auth";
export default async function handler(req,res) {
  if (req.method !== "POST") return res.status(405).end();
  const { email, password } = req.body || {};
  if (!process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD_HASH) return res.status(503).json({ error:"Admin credentials are not configured." });
  const valid = typeof email === "string" && typeof password === "string" &&
    email.toLowerCase() === process.env.ADMIN_EMAIL.toLowerCase() &&
    await bcrypt.compare(password, process.env.ADMIN_PASSWORD_HASH);
  if (!valid) return res.status(401).json({ error:"Invalid email or password." });
  try {
    const token = await createSession();
    const secure = process.env.NODE_ENV === "production" ? " Secure;" : "";
    res.setHeader("Set-Cookie", adminCookie+"="+token+"; HttpOnly;"+secure+" SameSite=Strict; Path=/; Max-Age=28800");
    return res.status(200).json({ ok:true });
  } catch (e) { return res.status(500).json({ error:"Admin session configuration is invalid." }); }
}
