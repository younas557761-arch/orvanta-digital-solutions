import { adminCookie } from "../../../lib/admin-auth";
export default function handler(req,res) {
  if(req.method!=="POST") return res.status(405).end();
  res.setHeader("Set-Cookie",`${adminCookie}=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0`);
  return res.status(200).json({ok:true});
}
