const COMPANY = {
  name: "ORVANTA Digital Solutions",
  tagline: "One Partner. Every Digital Solution.",
  base: "Pakistan",
  serviceArea: "Worldwide remote collaboration",
  email: "orvantadigitalsolutions@gmail.com",
  services: ["Digital marketing", "Graphic design", "Video editing", "Microsoft Word", "Microsoft Excel", "Microsoft PowerPoint", "Microsoft Outlook", "Web development", "App development", "Software development"],
  urls: {
    website: "https://orvanta-digital-solutions.vercel.app/",
    about: "https://orvanta-digital-solutions.vercel.app/about.html",
    contact: "https://orvanta-digital-solutions.vercel.app/contact.html",
    onlineServices: "https://orvanta-digital-solutions.vercel.app/online-services.html",
    submitProject: "https://orvanta-digital-solutions.vercel.app/submit-project.html"
  }
};

function result(id, value) {
  return { jsonrpc: "2.0", id, result: value };
}
function error(id, code, message) {
  return { jsonrpc: "2.0", id: id ?? null, error: { code, message } };
}

export default function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Accept, MCP-Protocol-Version");
  res.setHeader("Cache-Control", "public, max-age=60, s-maxage=300");
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method === "GET") {
    return res.status(200).json({
      name: "orvanta-public-information",
      description: "Read-only public information about ORVANTA Digital Solutions.",
      protocol: "MCP",
      transport: "streamable-http",
      endpoint: "https://orvanta-digital-solutions.vercel.app/api/mcp",
      tools: ["get_orvanta_public_information"]
    });
  }
  if (req.method !== "POST") {
    res.setHeader("Allow", "GET, POST, OPTIONS");
    return res.status(405).json({ error: "Method not allowed" });
  }

  const body = req.body || {};
  const { id, method, params } = body;
  if (body.jsonrpc !== "2.0" || typeof method !== "string") {
    return res.status(400).json(error(id, -32600, "Invalid JSON-RPC request"));
  }
  if (method === "notifications/initialized" || method === "notifications/cancelled") {
    return res.status(202).end();
  }
  if (method === "initialize") {
    return res.status(200).json(result(id, {
      protocolVersion: "2025-03-26",
      capabilities: { tools: {} },
      serverInfo: { name: "orvanta-public-information", version: "1.0.0" },
      instructions: "This server exposes public company information only. It cannot access admin dashboards, client accounts, project records or private files."
    }));
  }
  if (method === "ping") return res.status(200).json(result(id, {}));
  if (method === "tools/list") {
    return res.status(200).json(result(id, {
      tools: [{
        name: "get_orvanta_public_information",
        description: "Returns public information about ORVANTA Digital Solutions and its publicly listed services.",
        inputSchema: { type: "object", properties: {}, additionalProperties: false },
        annotations: { readOnlyHint: true, destructiveHint: false, openWorldHint: false }
      }]
    }));
  }
  if (method === "tools/call") {
    const name = params?.name;
    const args = params?.arguments || {};
    if (name !== "get_orvanta_public_information") {
      return res.status(200).json(result(id, { isError: true, content: [{ type: "text", text: "Unknown tool." }] }));
    }
    if (Object.keys(args).length) {
      return res.status(200).json(result(id, { isError: true, content: [{ type: "text", text: "This read-only tool does not accept arguments." }] }));
    }
    return res.status(200).json(result(id, {
      content: [{ type: "text", text: JSON.stringify(COMPANY) }],
      structuredContent: COMPANY,
      isError: false
    }));
  }
  return res.status(200).json(error(id, -32601, "Method not found"));
}
