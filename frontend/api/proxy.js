import process from "node:process";
import { Buffer } from "node:buffer";

export default async function handler(req, res) {
  const backendBase = process.env.BACKEND_URL || process.env.VITE_BACKEND_URL;
  if (!backendBase) {
    res.statusCode = 503;
    res.setHeader("content-type", "application/json");
    return res.end(JSON.stringify({
      success: false,
      message: "Set BACKEND_URL or VITE_BACKEND_URL in the Vercel project settings, then redeploy.",
    }));
  }

  try {
    const incomingUrl = new URL(req.url, "https://vercel.local");
    const route = req.query.path;
    // Vercel's rewrite passes a multi-segment path (for example, "profile/me")
    // as one query value. Split it before encoding each path segment.
    const segments = (Array.isArray(route) ? route : route ? [route] : [])
      .flatMap((part) => String(part).split("/"))
      .filter(Boolean);
    const targetUrl = new URL(`/${segments.map((part) => encodeURIComponent(part)).join("/")}${incomingUrl.search.replace(/([?&])path=[^&]*&?/, "$1").replace(/[?&]$/, "")}`,
      backendBase);
    const headers = new Headers();
    if (req.headers.cookie) headers.set("cookie", req.headers.cookie);
    if (req.headers["content-type"]) headers.set("content-type", req.headers["content-type"]);
    if (req.headers.accept) headers.set("accept", req.headers.accept);

    const method = (req.method || "GET").toUpperCase();
    let body;
    if (method !== "GET" && method !== "HEAD" && req.body !== undefined) {
      body = typeof req.body === "string" || Buffer.isBuffer(req.body) ? req.body : JSON.stringify(req.body);
    }
    const upstream = await fetch(targetUrl, { method, headers, body, redirect: "manual" });
    res.statusCode = upstream.status;
    res.setHeader("cache-control", "no-store");
    const contentType = upstream.headers.get("content-type");
    if (contentType) res.setHeader("content-type", contentType);
    const setCookies = upstream.headers.getSetCookie?.() || [];
    if (setCookies.length) res.setHeader("set-cookie", setCookies);
    else if (upstream.headers.get("set-cookie")) res.setHeader("set-cookie", upstream.headers.get("set-cookie"));
    return res.end(Buffer.from(await upstream.arrayBuffer()));
  } catch (error) {
    console.error("Vercel backend proxy failed:", error.message);
    res.statusCode = 502;
    res.setHeader("content-type", "application/json");
    return res.end(JSON.stringify({ success: false, message: "Could not reach the backend. Please try again." }));
  }
}
