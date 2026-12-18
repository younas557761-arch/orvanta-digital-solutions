import { SignJWT, jwtVerify } from "jose";
const secret=()=>{if(!process.env.ADMIN_SESSION_SECRET) throw new Error("ADMIN_SESSION_SECRET is missing"); return new TextEncoder().encode(process.env.ADMIN_SESSION_SECRET);};
export async function createSession(){return new SignJWT({role:"admin"}).setProtectedHeader({alg:"HS256"}).setIssuedAt().setExpirationTime("8h").sign(secret());}
export async function isAdmin(req){try{const token=(req.headers.cookie||"").split(";").map(x=>x.trim()).find(x=>x.startsWith("orvanta_admin="))?.slice(14);if(!token)return false;const {payload}=await jwtVerify(token,secret());return payload.role==="admin";}catch{return false;}}
