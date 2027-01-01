export const config = {
  runtime: "edge",
  regions: ["iad1"],
};

const UPSTREAM = "https://generativelanguage.googleapis.com";

function corsHeaders() {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, PUT, PATCH, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "*",
  };
}

export default async function handler(req) {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders() });
  }

  const incomingUrl = new URL(req.url);

  if (
    incomingUrl.pathname === "/" ||
    incomingUrl.pathname === "/api/index" ||
    incomingUrl.pathname === "/api/index.js"
  ) {
    return new Response("Gemini Proxy (iad1) OK", {
      status: 200,
      headers: { "content-type": "text/plain; charset=utf-8", ...corsHeaders() },
    });
  }

  const targetUrl = UPSTREAM + incomingUrl.pathname + incomingUrl.search;

  const forwardHeaders = new Headers();
  for (const h of ["content-type", "x-goog-api-key", "x-goog-api-client", "authorization", "accept"]) {
    const val = req.headers.get(h);
    if (val) forwardHeaders.set(h, val);
  }

  const hasBody = req.method !== "GET" && req.method !== "HEAD";
  const upstreamResp = await fetch(targetUrl, {
    method: req.method,
    headers: forwardHeaders,
    body: hasBody ? req.body : undefined,
  });

  const respHeaders = new Headers(upstreamResp.headers);
  respHeaders.delete("content-encoding");
  respHeaders.delete("content-length");
  for (const [k, v] of Object.entries(corsHeaders())) {
    respHeaders.set(k, v);
  }

  return new Response(upstreamResp.body, {
    status: upstreamResp.status,
    statusText: upstreamResp.statusText,
    headers: respHeaders,
  });
}
