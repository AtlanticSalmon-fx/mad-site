import { beforeEach, describe, expect, test } from "bun:test";
import worker from "../src/index.js";
import { resetManifestCache } from "../src/manifest.js";

class MockR2Bucket {
  constructor() {
    this.store = new Map();
  }

  async put(key, value, options = {}) {
    let bytes;
    if (typeof value === "string") {
      bytes = new TextEncoder().encode(value);
    } else if (value instanceof Uint8Array) {
      bytes = new Uint8Array(value);
    } else if (value instanceof ArrayBuffer) {
      bytes = new Uint8Array(value);
    } else {
      throw new Error("Unsupported put value");
    }
    this.store.set(key, {
      bytes,
      httpMetadata: options.httpMetadata || {},
      httpEtag: `"etag-${key.length}-${bytes.byteLength}"`,
    });
  }

  async head(key) {
    const item = this.store.get(key);
    if (!item) return null;
    return {
      key,
      size: item.bytes.byteLength,
      httpMetadata: item.httpMetadata,
      httpEtag: item.httpEtag,
    };
  }

  async get(key, options = {}) {
    const item = this.store.get(key);
    if (!item) return null;
    let slice = item.bytes;
    if (options && options.range) {
      const offset = options.range.offset || 0;
      const length = options.range.length ?? item.bytes.byteLength - offset;
      slice = item.bytes.slice(offset, offset + length);
    }
    return {
      key,
      size: slice.byteLength,
      httpMetadata: item.httpMetadata,
      httpEtag: item.httpEtag,
      body: slice,
      async text() {
        return new TextDecoder().decode(slice);
      },
      async arrayBuffer() {
        return slice.buffer.slice(slice.byteOffset, slice.byteOffset + slice.byteLength);
      },
    };
  }

  async list({ prefix = "", limit = 1000 } = {}) {
    const objects = [];
    for (const [key, item] of this.store.entries()) {
      if (key.startsWith(prefix)) {
        objects.push({ key, size: item.bytes.byteLength, httpEtag: item.httpEtag });
      }
    }
    objects.sort((a, b) => a.key.localeCompare(b.key));
    return { objects: objects.slice(0, limit), truncated: false };
  }
}

const SAMPLE_MANIFEST = {
  payload: {
    generated_at: "2026-12-06T00:00:00Z",
    launcher: {
      version: "0.16.0",
      installer_url: "https://mad.kalts.it/dl/mad/v0.16.0/MaaAutomatesDailies-windows-x64.exe",
      installer_size: 12_150_000,
      installer_sha256: "a".repeat(64),
      portable_url: "https://mad.kalts.it/dl/mad/v0.16.0/MaaAutomatesDailies-v0.16.0-windows-x64.zip",
      portable_size: 11_560_000,
      portable_sha256: "b".repeat(64),
    },
    maa: {
      tag: "v5.10.0",
      name: "MAA-v5.10.0-win-x64.zip",
      url: "https://mad.kalts.it/dl/maa/v5.10.0/MAA-v5.10.0-win-x64.zip",
      size: 94_000_000,
      sha256: "c".repeat(64),
      source_url: "https://github.com/MaaAssistantArknights/MaaAssistantArknights",
      license: "AGPL-3.0",
    },
    maa_resource: {
      commit: "d".repeat(40),
      last_updated: "2026-12-05 16:00:00.000",
      url: "https://mad.kalts.it/dl/maa-resource/" + "d".repeat(40) + "/MaaResource-" + "d".repeat(40) + ".zip",
      size: 32_000_000,
      sha256: "e".repeat(64),
      source_url: "https://github.com/MaaAssistantArknights/MaaResource",
    },
  },
  key_id: "mad-release-rsa4096-v1",
  signature: "ZmFrZS1zaWduYXR1cmU=",
};

let bucket;
let env;

beforeEach(() => {
  resetManifestCache();
  bucket = new MockR2Bucket();
  env = {
    MAD_BUCKET: bucket,
    ADMIN_TOKEN: "super-secret-admin-token",
    RATE_LIMIT_SALT: "test-salt-2026",
    DEFAULT_VERSION: "0.17.0",
    GITHUB_REPO: "https://github.com/JohnSmith-dink/MaaAutomatesDailies",
  };
});

describe("1. Manifest, Landing Page, Favicon, and Download Redirects", () => {
  test("fallback behavior when public/manifest.json does not exist", async () => {
    const resHome = await worker.fetch(new Request("https://mad.kalts.it/"), env);
    expect(resHome.status).toBe(200);
    const html = await resHome.text();
    expect(html).toContain("v0.17.0");
    expect(html).toContain("今天的日常清完了");
    expect(html).toContain("集成战略");
    expect(html).toContain("助手 · 常用说法本机处理，没听懂才联网");
    expect(html).toContain("绝不碎源石");
    expect(html).toContain("https://github.com/JohnSmith-dink/MaaAutomatesDailies/releases/latest/download/MaaAutomatesDailies-windows-x64.exe");
    expect(html).toContain("AGPL-3.0");

    const resManifest = await worker.fetch(new Request("https://mad.kalts.it/manifest.json"), env);
    expect(resManifest.status).toBe(404);

    const resDl = await worker.fetch(new Request("https://mad.kalts.it/download"), env);
    expect(resDl.status).toBe(302);
    expect(resDl.headers.get("Location")).toBe(
      "https://github.com/JohnSmith-dink/MaaAutomatesDailies/releases/latest/download/MaaAutomatesDailies-windows-x64.exe"
    );
  });

  test("dynamic rendering & redirects when public/manifest.json exists", async () => {
    await bucket.put("public/manifest.json", JSON.stringify(SAMPLE_MANIFEST));

    const resHome = await worker.fetch(new Request("https://mad.kalts.it/"), env);
    expect(resHome.status).toBe(200);
    const html = await resHome.text();
    expect(html).toContain("v0.16.0");
    expect(html).toContain("11.6 MB");
    expect(html).toContain("a".repeat(64));

    const resManifest = await worker.fetch(new Request("https://mad.kalts.it/manifest.json"), env);
    expect(resManifest.status).toBe(200);
    expect(resManifest.headers.get("Cache-Control")).toContain("max-age=60");
    const parsed = await resManifest.json();
    expect(parsed.payload.launcher.version).toBe("0.16.0");

    const resDl = await worker.fetch(new Request("https://mad.kalts.it/download"), env);
    expect(resDl.status).toBe(302);
    expect(resDl.headers.get("Location")).toBe(SAMPLE_MANIFEST.payload.launcher.installer_url);

    const resPort = await worker.fetch(new Request("https://mad.kalts.it/download/portable"), env);
    expect(resPort.status).toBe(302);
    expect(resPort.headers.get("Location")).toBe(SAMPLE_MANIFEST.payload.launcher.portable_url);

    const resFav = await worker.fetch(new Request("https://mad.kalts.it/favicon.svg"), env);
    expect(resFav.status).toBe(200);
    expect(await resFav.text()).toContain("#0098DC");
  });
});

describe("2. /dl/* Public Mirror Download, HEAD, Range, and Path Traversal Protection", () => {
  test("GET, HEAD, and HTTP Range work for public/dl/* files", async () => {
    const content = new TextEncoder().encode("0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ");
    await bucket.put("public/dl/mad/v0.16.0/test.zip", content);

    const headRes = await worker.fetch(new Request("https://mad.kalts.it/dl/mad/v0.16.0/test.zip", { method: "HEAD" }), env);
    expect(headRes.status).toBe(200);
    expect(headRes.headers.get("Content-Length")).toBe(String(content.byteLength));
    expect(headRes.headers.get("Accept-Ranges")).toBe("bytes");
    expect(headRes.headers.get("Cache-Control")).toContain("immutable");

    const fullRes = await worker.fetch(new Request("https://mad.kalts.it/dl/mad/v0.16.0/test.zip"), env);
    expect(fullRes.status).toBe(200);
    expect(await fullRes.text()).toBe("0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ");

    const rangeRes = await worker.fetch(
      new Request("https://mad.kalts.it/dl/mad/v0.16.0/test.zip", { headers: { Range: "bytes=10-15" } }),
      env
    );
    expect(rangeRes.status).toBe(206);
    expect(rangeRes.headers.get("Content-Range")).toBe(`bytes 10-15/${content.byteLength}`);
    expect(rangeRes.headers.get("Content-Length")).toBe("6");
    expect(await rangeRes.text()).toBe("ABCDEF");

    const badRange = await worker.fetch(
      new Request("https://mad.kalts.it/dl/mad/v0.16.0/test.zip", { headers: { Range: "bytes=999-1000" } }),
      env
    );
    expect(badRange.status).toBe(416);
  });

  test("blocks path traversal and private/ access via /dl/*", async () => {
    await bucket.put("private/feedback/2026-12-06/secret/meta.json", '{"secret":true}');

    const badUrls = [
      "https://mad.kalts.it/dl/../../private/feedback/2026-12-06/secret/meta.json",
      "https://mad.kalts.it/dl/%2e%2e/%2e%2e/private/feedback/2026-12-06/secret/meta.json",
      "https://mad.kalts.it/dl/mad/..%5c..%5cprivate/feedback/2026-12-06/secret/meta.json",
      "https://mad.kalts.it/dl/mad/%00bad.zip",
    ];
    for (const u of badUrls) {
      const res = await worker.fetch(new Request(u), env);
      expect(res.status === 403 || res.status === 404).toBe(true);
    }
  });
});

describe("3. POST /api/feedback Validation, ZIP Magic, Privacy & Rate Limit", () => {
  function makeFeedbackRequest({ message = "测试反馈", contact = "", file = null, ip = "203.0.113.10" } = {}) {
    const fd = new FormData();
    if (message !== null) fd.append("message", message);
    if (contact) fd.append("contact", contact);
    if (file) fd.append("diag", file, file.name);
    return new Request("https://mad.kalts.it/api/feedback", {
      method: "POST",
      headers: { "CF-Connecting-IP": ip },
      body: fd,
    });
  }

  test("accepts plain text feedback and valid ZIP diagnostic archive", async () => {
    const res1 = await worker.fetch(makeFeedbackRequest({ message: "启动器闪退", contact: "test@example.com" }), env);
    expect(res1.status).toBe(201);
    const body1 = await res1.json();
    expect(body1.ok).toBe(true);

    // Valid ZIP starting with PK\x03\x04
    const zipBytes = new Uint8Array([0x50, 0x4b, 0x03, 0x04, 0x14, 0x00, 0x00, 0x00]);
    const zipFile = new File([zipBytes], "diag.zip", { type: "application/zip" });
    const res2 = await worker.fetch(makeFeedbackRequest({ message: "附带诊断包", file: zipFile }), env);
    expect(res2.status).toBe(201);
    const body2 = await res2.json();
    expect(await bucket.head(`private/feedback/${body2.id}/diag.zip`)).not.toBeNull();

    // Ensure plaintext IP is NEVER stored anywhere in R2
    for (const [k, v] of bucket.store.entries()) {
      expect(k).not.toContain("203.0.113.10");
      expect(new TextDecoder().decode(v.bytes)).not.toContain("203.0.113.10");
    }
  });

  test("rejects oversized (>5MB) and forged non-ZIP files", async () => {
    const fakeZip = new File([new TextEncoder().encode("NOT A ZIP FILE")], "fake.zip", { type: "application/zip" });
    const resFake = await worker.fetch(makeFeedbackRequest({ message: "伪造后缀", file: fakeZip }), env);
    expect(resFake.status).toBe(400);
    expect((await resFake.json()).error).toContain("ZIP");

    const huge = new Uint8Array(5 * 1024 * 1024 + 16);
    huge.set([0x50, 0x4b, 0x03, 0x04], 0);
    const hugeFile = new File([huge], "huge.zip", { type: "application/zip" });
    const resHuge = await worker.fetch(makeFeedbackRequest({ message: "超大文件", file: hugeFile }), env);
    expect(resHuge.status).toBe(400);
    expect((await resHuge.json()).error).toContain("5 MB");
  });

  test("enforces 3 submissions/hour rate limit per hashed IP", async () => {
    for (let i = 0; i < 3; i++) {
      const r = await worker.fetch(makeFeedbackRequest({ message: `第 ${i + 1} 次`, ip: "198.51.100.7" }), env);
      expect(r.status).toBe(201);
    }
    const r4 = await worker.fetch(makeFeedbackRequest({ message: "第 4 次超频", ip: "198.51.100.7" }), env);
    expect(r4.status).toBe(429);
  });
});

describe("4. Admin Feedback API Bearer Token Auth", () => {
  test("rejects missing/wrong token and allows valid Bearer token", async () => {
    // Seed one feedback with diag.zip
    const zipBytes = new Uint8Array([0x50, 0x4b, 0x03, 0x04, 0x01, 0x02]);
    const fd = new FormData();
    fd.append("message", "管理员测试反馈");
    fd.append("diag", new File([zipBytes], "diag.zip", { type: "application/zip" }));
    const sub = await worker.fetch(new Request("https://mad.kalts.it/api/feedback", { method: "POST", body: fd }), env);
    const { id } = await sub.json();

    // Missing token -> 401
    expect((await worker.fetch(new Request("https://mad.kalts.it/api/admin/feedback"), env)).status).toBe(401);
    // Wrong token -> 401
    expect(
      (await worker.fetch(
        new Request("https://mad.kalts.it/api/admin/feedback", { headers: { Authorization: "Bearer wrong-token" } }),
        env
      )).status
    ).toBe(401);
    // Unconfigured ADMIN_TOKEN -> 401
    expect(
      (await worker.fetch(
        new Request("https://mad.kalts.it/api/admin/feedback", { headers: { Authorization: "Bearer anything" } }),
        { ...env, ADMIN_TOKEN: "" }
      )).status
    ).toBe(401);

    // Valid token -> 200 list + 200 diag.zip
    const listRes = await worker.fetch(
      new Request("https://mad.kalts.it/api/admin/feedback", {
        headers: { Authorization: "Bearer super-secret-admin-token" },
      }),
      env
    );
    expect(listRes.status).toBe(200);
    const listData = await listRes.json();
    expect(listData.count).toBe(1);
    expect(listData.items[0].message).toBe("管理员测试反馈");

    const diagRes = await worker.fetch(
      new Request(`https://mad.kalts.it/api/admin/feedback/${id}/diag.zip`, {
        headers: { Authorization: "Bearer super-secret-admin-token" },
      }),
      env
    );
    expect(diagRes.status).toBe(200);
    expect(diagRes.headers.get("Content-Type")).toBe("application/zip");
    const dlBytes = new Uint8Array(await diagRes.arrayBuffer());
    expect(Array.from(dlBytes)).toEqual([0x50, 0x4b, 0x03, 0x04, 0x01, 0x02]);
  });
});
