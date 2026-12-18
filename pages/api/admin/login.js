import bcrypt from "bcryptjs";
import { timingSafeEqual } from "crypto";
import { createSession, adminCookie } from "../../../lib/admin-auth";
function safeEqual(a,b) {
  const x=Buffer.from(String(a)), y=Buffer.from(String(b));
  return x.length===y.length && timingSafeEqual(x,y);
}
export default async function handler(req,res) {
  if (req.method !== "POST") return res.status(405).end();
  const { email, password } = req.body || {};
  if (!process.env.ADMIN_EMAIL || (!process.env.ADMIN_PASSWORD_HASH && !process.env.ADMIN_PASSWORD))
    return res.status(503).json({ error:"Admin credentials are not configured." });
  let passwordValid=false;
  if (typeof password==="string") {
    if (process.env.ADMIN_PASSWORD_HASH) {
      try { passwordValid=await bcrypt.compare(password,process.env.ADMIN_PASSWORD_HASH); } catch {}
    } else passwordValid=safeEqual(password,process.env.ADMIN_PASSWORD);
  }
  const valid=typeof email==="string" && email.toLowerCase()===process.env.ADMIN_EMAIL.toLowerCase() && passwordValid;
  if (!valid) return res.status(401).json({ error:"Invalid email or password." });
  try {
    const token=await createSession();
    const secure=process.env.NODE_ENV==="production"?" Secure;":"";
    res.setHeader("Set-Cookie",adminCookie+"="+token+"; HttpOnly;"+secure+" SameSite=Strict; Path=/; Max-Age=28800");
    return res.status(200).json({ok:true});
  } catch { return res.status(500).json({error:"Admin session configuration is invalid."}); }
}
