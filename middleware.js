import { NextResponse } from "next/server";

const MARKDOWN_PATHS = new Set(["/"]);

export function middleware(request) {
  const url = request.nextUrl.clone();
  const accept = request.headers.get("accept") || "";
  if (MARKDOWN_PATHS.has(url.pathname) && accept.toLowerCase().includes("text/markdown")) {
    url.pathname = "/index.md";
    const markdownResponse = NextResponse.rewrite(url);
    markdownResponse.headers.set("Content-Type", "text/markdown; charset=utf-8");
    markdownResponse.headers.set("Vary", "Accept");
    markdownResponse.headers.set("X-Content-Type-Options", "nosniff");
    markdownResponse.headers.set("Content-Signal", "search=yes, ai-train=no, ai-input=yes");
    return markdownResponse;
  }

  const response = NextResponse.next();
  response.headers.set("Content-Signal", "search=yes, ai-train=no, ai-input=yes");
  response.headers.set("Link", [
    '<https://orvanta-digital-solutions.vercel.app/llms.txt>; rel="describedby"; type="text/markdown"',
    '<https://orvanta-digital-solutions.vercel.app/index.md>; rel="alternate"; type="text/markdown"',
    '<https://orvanta-digital-solutions.vercel.app/sitemap.xml>; rel="sitemap"; type="application/xml"',
    '<https://orvanta-digital-solutions.vercel.app/.well-known/mcp/server-card.json>; rel="service-desc"; type="application/json"'
  ].join(", "));
  response.headers.set("Vary", "Accept");
  return response;
}

export const config = {
  matcher: ["/", "/index.html", "/about.html", "/contact.html", "/online-services.html", "/submit-project.html", "/privacy.html", "/terms.html"]
};
