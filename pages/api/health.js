export const config = { api: { responseLimit: false } };

import { ensureSchema, getPool } from "../../lib/db";

export default async function handler(req, res) {
  if (req.method !== "GET") return res.status(405).json({ ok: false, error: "Method not allowed" });
  try {
    await ensureSchema();
    await getPool().query("select 1");
    return res.status(200).json({ ok: true, database: "connected", schema: "ready" });
  } catch (error) {
    console.error("Health check failed:", error.message);
    return res.status(503).json({ ok: false, database: "unavailable" });
  }
}
