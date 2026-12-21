import {clientCookie} from "../../../lib/client-auth";
export default function handler(req,res){if(req.method!=="POST")return res.status(405).end();const secure=process.env.NODE_ENV==="production"?" Secure;":"";res.setHeader("Set-Cookie",clientCookie+"=; HttpOnly;"+secure+" SameSite=Lax; Path=/; Max-Age=0");return res.status(200).json({ok:true});}
