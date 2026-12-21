import { SignJWT, jwtVerify } from "jose";
export const clientCookie = "orvanta_client";
const secret = () => {
  const value = process.env.ADMIN_SESSION_SECRET;
  if (!value || value.length < 32) throw new Error("Session secret is not configured");
  return new TextEncoder().encode(value);
};
export async function createClientSession(id,email) {
  return new SignJWT({ role:"client", clientId:id, email }).setProtectedHeader({alg:"HS256"}).setIssuedAt().setExpirationTime("7d").sign(secret());
}
export async function getClient(req) {
  try {
    const token=(req.headers.cookie||"").split(";").map(x=>x.trim()).find(x=>x.startsWith(clientCookie+"="))?.slice(clientCookie.length+1);
    if(!token)return null;
    const {payload}=await jwtVerify(token,secret());
    if(payload.role!=="client"||typeof payload.clientId!=="string")return null;
    return {id:payload.clientId,email:payload.email};
  } catch { return null; }
}
export function setClientCookie(res,token) {
  const secure=process.env.NODE_ENV==="production"?" Secure;":"";
  res.setHeader("Set-Cookie",clientCookie+"="+token+"; HttpOnly;"+secure+" SameSite=Lax; Path=/; Max-Age=604800");
}
