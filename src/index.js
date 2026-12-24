import { handleAsk, handleChat } from "./chat.js";
import { handleDownload } from "./download.js";
import { faviconResponse } from "./favicon.js";
import { handleAdminFeedbackDiag, handleAdminFeedbackList, handleFeedbackSubmit } from "./feedback.js";
import { getReleaseInfo, readManifestRaw } from "./manifest.js";
import { renderLandingPage } from "./page.js";

function withSecurityHeaders(response) {
  const headers = new Headers(response.headers);
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("Referrer-Policy", "no-referrer");
  headers.set("X-Frame-Options", "DENY");
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;
    const method = request.method.toUpperCase();

    // 1. Favicon
    if ((path === "/favicon.svg" || path === "/favicon.ico") && (method === "GET" || method === "HEAD")) {
      return withSecurityHeaders(faviconResponse());
    }

    // 2. Landing page
    if (path === "/" && (method === "GET" || method === "HEAD")) {
      const info = await getReleaseInfo(env);
      const html = renderLandingPage(info);
      return withSecurityHeaders(
        new Response(method === "HEAD" ? null : html, {
          status: 200,
          headers: {
            "Content-Type": "text/html; charset=utf-8",
            "Cache-Control": "public, max-age=60",
          },
        })
      );
    }

    // 3. Manifest JSON
    if (path === "/manifest.json" && (method === "GET" || method === "HEAD")) {
      const raw = await readManifestRaw(env);
      if (!raw) {
        return withSecurityHeaders(
          new Response(JSON.stringify({ error: "manifest not found" }), {
            status: 404,
            headers: {
              "Content-Type": "application/json; charset=utf-8",
              "Cache-Control": "no-store",
            },
          })
        );
      }
      const headers = new Headers({
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "public, max-age=60",
      });
      if (raw.etag) headers.set("ETag", raw.etag);
      return withSecurityHeaders(new Response(method === "HEAD" ? null : raw.text, { status: 200, headers }));
    }

    // 4. Redirect shortcuts /download & /download/portable
    if ((path === "/download" || path === "/download/portable") && (method === "GET" || method === "HEAD")) {
      const info = await getReleaseInfo(env);
      const target = path === "/download/portable" ? info.portableUrl : info.installerUrl;
      return withSecurityHeaders(
        new Response(null, {
          status: 302,
          headers: {
            Location: target,
            "Cache-Control": "public, max-age=60",
          },
        })
      );
    }

    // 5. Public R2 mirror download (/dl/* -> public/dl/*)
    if (path.startsWith("/dl/")) {
      return withSecurityHeaders(await handleDownload(request, env, url));
    }

    // 6. Public feedback submission
    if (path === "/api/feedback") {
      return withSecurityHeaders(await handleFeedbackSubmit(request, env));
    }

    // 6b. The launcher's assistant: sentences its rules did not understand
    if (path === "/api/chat") {
      return withSecurityHeaders(await handleChat(request, env));
    }
    // 6c. The same assistant: usage questions with the passages it found
    if (path === "/api/ask") {
      return withSecurityHeaders(await handleAsk(request, env));
    }

    // 7. Admin feedback list & diag download
    if (path === "/api/admin/feedback" && method === "GET") {
      return withSecurityHeaders(await handleAdminFeedbackList(request, env));
    }
    if (path.startsWith("/api/admin/feedback/") && path.endsWith("/diag.zip") && method === "GET") {
      const id = path.slice("/api/admin/feedback/".length, -"/diag.zip".length);
      return withSecurityHeaders(await handleAdminFeedbackDiag(request, env, id));
    }

    return withSecurityHeaders(new Response("Not Found", { status: 404 }));
  },
};
