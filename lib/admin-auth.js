import { SignJWT, jwtVerify } from "jose";
export const adminCookie = "orvanta_admin";
const secret = () => {
  const value = process.env.ADMIN_SESSION_SECRET;
  if (!value || value.length < 32) throw new Error("ADMIN_SESSION_SECRET must be at least 32 characters");
  return new TextEncoder().encode(value);
};
export async function createSession() {
  return new SignJWT({ role: "admin" }).setProtectedHeader({ alg: "HS256" }).setIssuedAt().setExpirationTime("8h").sign(secret());
}
export async function isAdmin(req) {
  try {
    const token = (req.headers.cookie || "").split(";").map(x => x.trim()).find(x => x.startsWith(adminCookie + "="))?.slice(adminCookie.length + 1);
    if (!token) return false;
    const { payload } = await jwtVerify(token, secret());
    return payload.role === "admin";
  } catch { return false; }
}
export async function requireAdmin(req, res) {
  if (await isAdmin(req)) return true;
  res.status(401).json({ error: "Please sign in as administrator." });
  return false;
}
