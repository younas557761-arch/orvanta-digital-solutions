import { adminCookie } from "../../../lib/admin-auth";
export default function handler(req,res) {
  if (req.method !== "POST") return res.status(405).end();
  const secure = process.env.NODE_ENV === "production" ? " Secure;" : "";
  res.setHeader("Set-Cookie", adminCookie+"=; HttpOnly;"+secure+" SameSite=Strict; Path=/; Max-Age=0");
  return res.status(200).json({ ok:true });
}
