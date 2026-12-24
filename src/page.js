import { formatSizeMB } from "./manifest.js";

function esc(value) {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function renderLandingPage(info) {
  const version = esc(info.version);
  const sizeLabel = esc(formatSizeMB(info.installerSize));
  const installerHref = esc(info.fromManifest ? "/download" : info.installerUrl);
  const portableHref = esc(info.fromManifest ? "/download/portable" : info.portableUrl);
  const sha = esc(info.installerSha256);
  const repo = esc(info.repo);
  const sourceHint = info.fromManifest ? "国内直连镜像" : "GitHub 官方发布页";

  const shaSection = sha
    ? `<details class="sha-details">
        <summary>SHA-256 校验值</summary>
        <div class="sha-box">
          <code id="shaCode">${sha}</code>
          <button type="button" class="sha-copy" id="shaCopyBtn">复制</button>
        </div>
      </details>`
    : `<a class="meta-link" href="${repo}/releases/latest" target="_blank" rel="noopener">查看官方发布页与校验值 ↗</a>`;

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>MAD方舟日常托管 — Windows 明日方舟国服日常自动工具</title>
<meta name="description" content="MAD方舟日常托管（MaaAutomatesDailies）：开源免费、本地运行的 Windows 明日方舟国服日常托管工具，开机无感自动清日常，跑完自动关模拟器。">
<link rel="icon" type="image/svg+xml" href="/favicon.svg">
<style>
*, *::before, *::after { box-sizing: border-box; }
:root {
  --bg-grad: linear-gradient(125deg, #1A1D21 0%, #20242A 58%, #1B1E23 100%);
  --line: #2A2F37;
  --hero: #F0F2F4;
  --hero-hover: #FFFFFF;
  --hero-text: #181B1F;
  --hero-sub: #656D78;
  --blue: #0098DC;
  --blue-hover: #0AA4E8;
  --silver: #E3E6EA;
  --silver-hover: #EEF0F3;
  --silver-text: #1E2227;
  --charcoal: #282D34;
  --charcoal-aux: #22262C;
  --charcoal-hover: #2C313A;
  --charcoal-dim: #1F2329;
  --inset: #15181C;
  --amber: #E5A93B;
  --red: #D94A4A;
  --red-bg: #2B2326;
  --text: #F3F5F7;
  --text-2: #8B939E;
  --text-3: #636B78;
  --shadow: 0 6px 18px rgba(0, 0, 0, 0.26);
  --ui: "Microsoft YaHei UI", "PingFang SC", "Noto Sans SC", system-ui, -apple-system, sans-serif;
  --mono: "Cascadia Mono", Consolas, "SFMono-Regular", monospace;
}
html { scroll-behavior: smooth; }
body {
  margin: 0;
  min-height: 100vh;
  background: var(--bg-grad);
  background-attachment: fixed;
  color: var(--text);
  font-family: var(--ui);
  line-height: 1.6;
  -webkit-font-smoothing: antialiased;
}
a { color: inherit; text-decoration: none; }
.wrap {
  max-width: 1160px;
  margin: 0 auto;
  padding: 0 24px;
}

/* Top bar */
.topbar {
  border-bottom: 1px solid var(--line);
}
.topbar-inner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  height: 58px;
}
.brand {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}
.brand img {
  width: 24px;
  height: 24px;
  display: block;
}
.brand-name {
  font-size: 14px;
  font-weight: 700;
  color: var(--text);
  white-space: nowrap;
}
.brand-name span {
  font-weight: 400;
  color: var(--text-2);
}
.brand-note {
  font-size: 12px;
  color: var(--text-3);
  margin-left: 8px;
  white-space: nowrap;
}
.nav {
  display: flex;
  align-items: center;
  gap: 22px;
  font-size: 13px;
  color: var(--text-2);
}
.nav a:hover { color: var(--text); }

/* Sections */
.section {
  padding: 56px 0;
  border-bottom: 1px solid var(--line);
}
.section-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 28px;
}
.dash {
  width: 22px;
  height: 2px;
  background: var(--blue);
  margin-bottom: 12px;
}
.section-title {
  margin: 0;
  font-size: 26px;
  font-weight: 700;
  letter-spacing: -0.01em;
}
.section-sub {
  margin: 8px 0 0;
  font-size: 14px;
  color: var(--text-2);
  max-width: 680px;
}

/* Screen 1: Hero (Left 5 : Right 7) */
.hero-grid {
  display: grid;
  grid-template-columns: 5fr 7fr;
  gap: 36px;
  align-items: center;
}
.hero-title {
  margin: 0;
  font-size: 40px;
  line-height: 1.18;
  font-weight: 700;
  letter-spacing: -0.02em;
}
.hero-sub {
  margin: 14px 0 28px;
  font-size: 14.5px;
  color: var(--text-2);
}
.hero-slab {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  background: var(--hero);
  color: var(--hero-text);
  border: none;
  padding: 18px 22px 18px 25px;
  box-shadow: var(--shadow);
  overflow: hidden;
  cursor: pointer;
  transition: background 0.12s ease;
}
.hero-slab::before {
  content: "";
  position: absolute;
  left: 0;
  top: 0;
  bottom: 0;
  width: 5px;
  background: var(--blue);
}
.hero-slab:hover { background: var(--hero-hover); }
.hero-slab-wm {
  position: absolute;
  right: -4px;
  bottom: -10px;
  font-family: "Segoe UI Black", "Arial Black", Arial, sans-serif;
  font-size: 38px;
  font-weight: 900;
  color: rgba(0, 0, 0, 0.055);
  line-height: 1;
  pointer-events: none;
  user-select: none;
}
.hero-slab-meta {
  font-size: 12px;
  color: var(--hero-sub);
  margin-bottom: 3px;
}
.hero-slab-label {
  font-size: 21px;
  font-weight: 700;
  color: var(--hero-text);
}
.hero-slab-arrow {
  font-size: 22px;
  font-weight: 700;
  color: var(--blue);
  margin-left: 16px;
  position: relative;
  z-index: 1;
}
.hero-secondary {
  margin-top: 14px;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 16px;
  font-size: 12.5px;
  color: var(--text-2);
}
.meta-link {
  color: var(--text-2);
  border-bottom: 1px solid transparent;
}
.meta-link:hover {
  color: var(--text);
  border-bottom-color: var(--text-2);
}
.sha-details { width: 100%; margin-top: 2px; }
.sha-details summary {
  cursor: pointer;
  color: var(--text-3);
  font-size: 12px;
  list-style: none;
  display: inline-flex;
  align-items: center;
  gap: 6px;
}
.sha-details summary::-webkit-details-marker { display: none; }
.sha-details summary:hover { color: var(--text-2); }
.sha-box {
  margin-top: 8px;
  background: var(--inset);
  padding: 10px 12px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}
.sha-box code {
  font-family: var(--mono);
  font-size: 11.5px;
  color: var(--text-2);
  word-break: break-all;
}
.sha-copy {
  flex-shrink: 0;
  background: var(--charcoal);
  color: var(--text);
  border: none;
  padding: 5px 10px;
  font-size: 12px;
  font-family: var(--ui);
  cursor: pointer;
}
.sha-copy:hover { background: var(--blue); }

/* 1:1 Desktop Client Preview: the v0.21 launcher (side menu + pages), its own palette */
.preview-shell {
  background: #15191D;
  border: 1px solid #2D323A;
  box-shadow: 0 14px 36px rgba(0, 0, 0, 0.42);
  --a-bg: #15191D; --a-side: #111417; --a-card: #1E2328; --a-card2: #252A30; --a-line: #2C3238; --a-line2: #363D44;
  --a-ink: #E8EBEE; --a-ink2: #A9B0B8; --a-ink3: #8E969F; --a-acc: #3CC4D0; --a-acc-soft: #163A3F; --a-acc-ink: #8FE6ED;
  --a-on-acc: #0B1216; --a-warn: #E0A33A;
}
.preview-tabs {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 4px;
  background: #15181C;
  padding: 4px;
}
.preview-tab {
  border: none;
  background: var(--charcoal-aux);
  color: var(--text-2);
  font-family: var(--ui);
  font-size: 12px;
  padding: 8px 6px;
  cursor: pointer;
  transition: background 0.12s ease, color 0.12s ease;
}
.preview-tab:hover { background: var(--charcoal-hover); color: var(--text); }
.preview-tab.active { background: var(--blue); color: #FFFFFF; font-weight: 600; }

.app { color: var(--a-ink); font-size: 11px; line-height: 1.5; }
.app-bar { height: 26px; display: flex; align-items: center; padding: 0 12px; background: var(--a-side);
  border-bottom: 1px solid var(--a-line); font-size: 11px; color: var(--a-ink2); justify-content: space-between; }
.app-bar b { color: var(--a-ink); font-weight: 600; }
.app-body { display: grid; grid-template-columns: 112px 1fr; height: 430px; }
.app-side { background: var(--a-side); border-right: 1px solid var(--a-line); display: flex; flex-direction: column;
  justify-content: space-between; padding: 8px 6px 0; }
.app-nav { display: block; padding: 5px 9px; border-radius: 6px; color: var(--a-ink2); margin-bottom: 1px; font-size: 11.5px; }
.app-nav.on { background: var(--a-card2); color: var(--a-ink); font-weight: 600; box-shadow: inset 2px 0 0 var(--a-acc); }
.app-emu { border-top: 1px solid var(--a-line); padding: 9px 4px 10px; font-size: 10px; }
.app-emu .ok { color: var(--a-acc); }
.app-main { padding: 14px 16px 0; overflow: hidden; position: relative; }
.client-stage { display: none; }
.client-stage.active { display: flex; flex-direction: column; gap: 9px; }
.a-h1 { font-size: 18px; font-weight: 700; line-height: 1.2; }
.a-sub { color: var(--a-ink2); font-size: 10.5px; }
.a-lbl { color: var(--a-ink3); font-size: 10px; }
.a-head { display: flex; justify-content: space-between; align-items: flex-end; }
.a-card { background: var(--a-card); border: 1px solid var(--a-line); border-radius: 8px; padding: 10px 12px; }
.a-wide { display: flex; justify-content: space-between; align-items: center; gap: 10px; }
.a-tag { display: inline-block; font-size: 9.5px; padding: 1px 7px; border-radius: 9px; background: var(--a-acc-soft); color: var(--a-acc-ink); }
.a-big { font-size: 15px; font-weight: 700; margin: 3px 0 1px; }
.a-btn { display: inline-block; padding: 4px 10px; border-radius: 6px; background: var(--a-card2); border: 1px solid var(--a-line2);
  font-size: 10.5px; color: var(--a-ink); white-space: nowrap; }
.a-btn.pri { background: var(--a-acc); border-color: var(--a-acc); color: var(--a-on-acc); font-weight: 600; }
.a-btn.big { padding: 6px 16px; font-size: 11.5px; }
.a-g3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: 7px; }
.a-g2 { display: grid; grid-template-columns: 1fr 1fr; gap: 7px; }
.a-qa b { display: block; font-size: 12px; margin: 1px 0; }
.a-kv { display: flex; justify-content: space-between; gap: 8px; padding: 1.5px 0; font-size: 10.5px; }
.a-kv span:last-child { color: var(--a-ink2); text-align: right; }
.a-week { display: grid; grid-template-columns: repeat(7, 1fr); gap: 4px; margin-top: 6px; text-align: center; }
.a-week i { display: block; height: 4px; border-radius: 2px; background: var(--a-acc); margin-bottom: 3px; }
.a-week .w i { background: var(--a-warn); } .a-week .e i { background: var(--a-line2); }
.a-week span { font-family: var(--mono); font-size: 9.5px; color: var(--a-ink3); }
.a-week .t span { color: var(--a-ink); font-weight: 700; }
.a-h3 { font-size: 12px; font-weight: 700; margin-bottom: 6px; display: flex; justify-content: space-between; align-items: center; }
.a-steps { display: grid; grid-template-columns: repeat(5, 1fr); gap: 6px; margin: 8px 0; }
.a-steps i { display: block; height: 4px; border-radius: 2px; background: var(--a-line2); margin-bottom: 4px; overflow: hidden; }
.a-steps .d i { background: var(--a-acc); }
.a-steps .n i::before { content: ""; display: block; width: 45%; height: 100%; background: var(--a-acc); }
.a-steps span { font-size: 9.5px; color: var(--a-ink3); } .a-steps .d span, .a-steps .n span { color: var(--a-ink); }
.a-bar { height: 5px; border-radius: 3px; background: var(--a-line2); margin: 5px 0 3px; }
.a-bar > span { display: block; height: 100%; width: 63%; border-radius: 3px; background: var(--a-acc); }
.a-seg { border: 1px solid var(--a-line2); border-radius: 7px; padding: 5px 8px; font-size: 10.5px; background: var(--a-card); }
.a-seg.on { border-color: var(--a-acc); background: var(--a-acc-soft); color: var(--a-acc-ink); }
.a-seg b { display: block; font-size: 11px; }
.a-seg small { display: block; font-size: 9.5px; color: var(--a-ink3); line-height: 1.35; }
.a-seg.on small { color: var(--a-acc-ink); }
.a-step { display: inline-flex; align-items: center; gap: 6px; }
.a-step .a-btn { padding: 2px 8px; }
.a-ask { display: flex; gap: 6px; align-items: center; padding: 5px 6px 5px 10px; }
.a-ask span { flex: 1; color: var(--a-ink3); font-size: 10.5px; }
.a-chat { display: flex; flex-direction: column; gap: 6px; }
.a-msg { max-width: 78%; padding: 5px 9px; border-radius: 10px; background: var(--a-bg); font-size: 10.5px; align-self: flex-start; }
.a-msg.me { align-self: flex-end; background: var(--a-acc); color: var(--a-on-acc); }
.a-dim { opacity: 0.45; }

/* Screen 2: SmartScreen */
.smart-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}
.smart-card {
  background: var(--charcoal);
  padding: 20px;
  box-shadow: var(--shadow);
}
.smart-step-head {
  display: flex;
  align-items: baseline;
  gap: 10px;
  margin-bottom: 14px;
}
.smart-num {
  font-family: var(--mono);
  font-size: 13px;
  font-weight: 700;
  color: var(--blue);
}
.smart-label {
  font-size: 16px;
  font-weight: 700;
}
.ss-mock {
  background: #0F5CA8;
  color: #FFFFFF;
  padding: 18px 18px 16px;
  min-height: 158px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}
.ss-mock-title { font-size: 15px; font-weight: 600; margin-bottom: 6px; }
.ss-mock-body { font-size: 12px; color: rgba(255,255,255,0.84); }
.ss-link-hl {
  display: inline-block;
  margin-top: 10px;
  padding: 3px 8px;
  background: #FFFFFF;
  color: #0F5CA8;
  font-size: 12px;
  font-weight: 700;
  text-decoration: underline;
  outline: 2px solid var(--amber);
  outline-offset: 2px;
}
.ss-btn-row {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 14px;
}
.ss-btn-ghost {
  background: rgba(255,255,255,0.16);
  color: #FFFFFF;
  padding: 5px 14px;
  font-size: 12px;
}
.ss-btn-hl {
  background: #FFFFFF;
  color: #0F5CA8;
  padding: 5px 14px;
  font-size: 12px;
  font-weight: 700;
  outline: 2px solid var(--amber);
  outline-offset: 2px;
}

/* Screen 3: Steps & FAQ */
.steps-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  border-top: 1px solid var(--line);
  border-bottom: 1px solid var(--line);
  margin-bottom: 42px;
}
.step-col {
  padding: 24px 22px 24px 0;
}
.step-col + .step-col {
  border-left: 1px solid var(--line);
  padding-left: 22px;
}
.step-n {
  font-family: var(--mono);
  font-size: 12px;
  font-weight: 700;
  color: var(--blue);
  margin-bottom: 8px;
}
.step-col h3 {
  margin: 0 0 8px;
  font-size: 16px;
  font-weight: 700;
}
.step-col p {
  margin: 0;
  font-size: 13.5px;
  color: var(--text-2);
}
.faq-list { border-top: 1px solid var(--line); }
.faq-item { border-bottom: 1px solid var(--line); }
.faq-item summary {
  cursor: pointer;
  padding: 16px 0;
  font-size: 15px;
  font-weight: 600;
  list-style: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}
.faq-item summary::-webkit-details-marker { display: none; }
.faq-item summary::after {
  content: "+";
  font-family: var(--mono);
  font-size: 18px;
  color: var(--text-2);
}
.faq-item[open] summary::after { content: "−"; color: var(--blue); }
.faq-item p {
  margin: 0 0 18px;
  font-size: 13.5px;
  color: var(--text-2);
  max-width: 780px;
}

/* Screen 4: Feedback */
.fb-grid {
  display: grid;
  grid-template-columns: 5fr 7fr;
  gap: 32px;
  align-items: start;
}
.fb-form {
  background: var(--charcoal);
  padding: 24px;
  box-shadow: var(--shadow);
}
.field { margin-bottom: 16px; }
.field label {
  display: block;
  font-size: 13px;
  font-weight: 600;
  margin-bottom: 6px;
}
.field label span { font-weight: 400; color: var(--text-3); margin-left: 6px; }
.field textarea, .field input[type="text"] {
  width: 100%;
  background: var(--inset);
  color: var(--text);
  border: none;
  padding: 11px 12px;
  font-family: var(--ui);
  font-size: 13.5px;
  outline: none;
}
.field textarea:focus, .field input[type="text"]:focus {
  box-shadow: inset 0 0 0 1px var(--blue);
}
.field textarea { min-height: 112px; resize: vertical; }
.dropzone {
  background: var(--inset);
  padding: 18px 16px;
  text-align: center;
  cursor: pointer;
  border: 1px dashed #3A404A;
  transition: border-color 0.12s ease, background 0.12s ease;
}
.dropzone.dragover {
  border-color: var(--blue);
  background: #1A242D;
}
.dropzone-main { font-size: 13px; color: var(--text); }
.dropzone-sub { font-size: 11.5px; color: var(--text-3); margin-top: 4px; }
.file-chip {
  margin-top: 10px;
  background: var(--charcoal-aux);
  padding: 8px 12px;
  display: none;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  font-size: 12.5px;
}
.file-chip.show { display: flex; }
.file-remove {
  background: transparent;
  color: var(--text-2);
  border: none;
  cursor: pointer;
  font-family: var(--ui);
  font-size: 12px;
}
.file-remove:hover { color: var(--red); }
.submit-slab {
  width: 100%;
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  background: var(--hero);
  color: var(--hero-text);
  border: none;
  padding: 14px 18px 14px 22px;
  font-family: var(--ui);
  font-size: 15px;
  font-weight: 700;
  cursor: pointer;
  box-shadow: var(--shadow);
}
.submit-slab::before {
  content: "";
  position: absolute;
  left: 0; top: 0; bottom: 0;
  width: 5px;
  background: var(--blue);
}
.submit-slab:hover { background: var(--hero-hover); }
.submit-slab:disabled { background: #3A404A; color: var(--text-2); cursor: not-allowed; }
.fb-status {
  margin-top: 12px;
  padding: 10px 12px;
  font-size: 13px;
  display: none;
}
.fb-status.ok { display: block; background: #1B2B24; color: #9FE2C0; border-left: 3px solid var(--blue); }
.fb-status.err { display: block; background: var(--red-bg); color: #F2A5A5; border-left: 3px solid var(--red); }

/* Footer */
.footer {
  padding: 32px 0 44px;
  font-size: 12.5px;
  color: var(--text-3);
}
.footer p { margin: 0 0 8px; }
.footer a { color: var(--text-2); border-bottom: 1px solid #3A404A; }
.footer a:hover { color: var(--text); border-bottom-color: var(--text); }

@media (max-width: 900px) {
  .hero-grid, .fb-grid, .smart-grid, .steps-grid { grid-template-columns: 1fr; }
  .step-col { padding: 18px 0; }
  .step-col + .step-col { border-left: none; border-top: 1px solid var(--line); padding-left: 0; }
  .brand-note { display: none; }
  .hero-title { font-size: 32px; }
}
@media (max-width: 600px) {
  .nav { gap: 14px; font-size: 12px; }
  .app-body { grid-template-columns: 1fr; height: auto; min-height: 430px; }
  .app-side { display: none; }
  .a-g3 { grid-template-columns: 1fr; }
}
</style>
</head>
<body>
<header class="topbar">
  <div class="wrap topbar-inner">
    <a class="brand" href="/">
      <img src="/favicon.svg" alt="MAD">
      <div class="brand-name">MAD <span>/ 方舟日常托管</span></div>
      <span class="brand-note">本地运行 · 账号不出本机</span>
    </a>
    <nav class="nav">
      <a href="#smartscreen">安装指引</a>
      <a href="#faq">常见问题</a>
      <a href="#feedback">问题反馈</a>
      <a href="${repo}" target="_blank" rel="noopener">GitHub</a>
    </nav>
  </div>
</header>

<main>
  <!-- Screen 1: Hero -->
  <section class="section">
    <div class="wrap hero-grid">
      <div>
        <div class="dash"></div>
        <h1 class="hero-title">每天自动清完<br>明日方舟日常</h1>
        <p class="hero-sub">自动准备模拟器与官服客户端 · 开机无感运行 · 跑完自动关模拟器</p>
        <a class="hero-slab" href="${installerHref}">
          <span class="hero-slab-wm">DOWNLOAD</span>
          <div>
            <div class="hero-slab-meta">v${version} · ${sizeLabel} · Windows 10/11 64位（${sourceHint}）</div>
            <div class="hero-slab-label">下载 Windows 安装包</div>
          </div>
          <span class="hero-slab-arrow">▸</span>
        </a>
        <div class="hero-secondary">
          <a class="meta-link" href="${portableHref}">下载便携 ZIP 包</a>
          <span>·</span>
          <a class="meta-link" href="#smartscreen">首次安装遇到蓝色提示？</a>
          ${shaSection}
        </div>
      </div>

      <!-- 1:1 Desktop Client Preview (launcher v0.21) -->
      <div class="preview-shell" aria-label="客户端界面预览">
        <div class="preview-tabs" role="tablist">
          <button type="button" class="preview-tab active" data-tab="home">今日完成</button>
          <button type="button" class="preview-tab" data-tab="running">运行中 63%</button>
          <button type="button" class="preview-tab" data-tab="rogue">集成战略</button>
          <button type="button" class="preview-tab" data-tab="chat">助手</button>
        </div>
        <div class="app">
          <div class="app-bar"><b>MAD 方舟日常托管</b><span>─ ☐ ✕</span></div>
          <div class="app-body">
            <div class="app-side">
              <div>
                <span class="app-nav on" data-page="home">首页</span>
                <span class="app-nav" data-page="daily">日常</span>
                <span class="app-nav" data-page="fight">刷图</span>
                <span class="app-nav" data-page="rogue">集成战略</span>
                <span class="app-nav" data-page="reclaim">生息演算</span>
                <span class="app-nav" data-page="history">记录</span>
                <span class="app-nav" data-page="prefs">设置</span>
              </div>
              <div class="app-emu">
                <div class="a-lbl">模拟器</div>
                <div>MuMu · 实例 0</div>
                <div class="ok">● 已选好</div>
                <span class="a-btn" style="margin-top:5px;font-size:9.5px;padding:2px 7px">打开模拟器窗口</span>
              </div>
            </div>
            <div class="app-main">

              <!-- 首页：今日完成 -->
              <div class="client-stage active" data-panel="home" data-page="home">
                <div class="a-head">
                  <div><div class="a-h1">今天</div><div class="a-sub">12 月 7 日 周一 · 每天 04:00（北京时间）换游戏日</div></div>
                  <div class="a-lbl">开机后自动运行</div>
                </div>
                <div class="a-card a-wide">
                  <div><span class="a-tag">已完成 · 12:42</span><div class="a-big">今天的日常清完了</div><div class="a-sub">模拟器已关闭。</div></div>
                  <span class="a-btn">再刷点图</span>
                </div>
                <div class="a-g3">
                  <div class="a-card a-qa"><div class="a-lbl">刷图</div><b>1-7 用完理智</b><div class="a-sub">不吃药、不碎石</div></div>
                  <div class="a-card a-qa"><div class="a-lbl">只领奖励</div><b>任务奖励</b><div class="a-sub">一两分钟，模拟器不关</div></div>
                  <div class="a-card a-qa"><div class="a-lbl">上次的集成战略</div><b>岁的界园志异</b><div class="a-sub">刷等级 · 5 局，一键开始</div></div>
                </div>
                <div class="a-g2">
                  <div class="a-card">
                    <div class="a-h3">日常会做什么<span class="a-btn" style="padding:1px 7px;font-size:9.5px">修改</span></div>
                    <div class="a-kv"><span>基建</span><span>自动换班 · 无人机加速贸易站</span></div>
                    <div class="a-kv"><span>公开招募</span><span>每天 4 次</span></div>
                    <div class="a-kv"><span>刷理智</span><span>上次作战</span></div>
                    <div class="a-kv"><span>信用商店</span><span>优先买招聘许可</span></div>
                    <div class="a-kv"><span>领取奖励</span><span>任务奖励</span></div>
                  </div>
                  <div class="a-card">
                    <div class="a-h3">最近 7 天<span class="a-btn" style="padding:1px 7px;font-size:9.5px">明细</span></div>
                    <div class="a-week">
                      <div class="e"><i></i><span>01</span></div><div><i></i><span>02</span></div><div><i></i><span>03</span></div>
                      <div class="w"><i></i><span>04</span></div><div><i></i><span>05</span></div><div><i></i><span>06</span></div>
                      <div class="t"><i></i><span>今</span></div>
                    </div>
                  </div>
                </div>
                <div class="a-card a-ask"><span>想做什么直接说，比如“刷1-7用完理智”“今天日常做完了吗”</span><span class="a-btn pri" style="flex:none">发送</span></div>
              </div>

              <!-- 首页：运行中 -->
              <div class="client-stage" data-panel="running" data-page="home">
                <div class="a-head">
                  <div><div class="a-h1">今天</div><div class="a-sub">12 月 7 日 周一 · 每天 04:00（北京时间）换游戏日</div></div>
                  <div class="a-lbl">开机后自动运行</div>
                </div>
                <div class="a-card">
                  <div class="a-wide"><div><div class="a-lbl">正在运行</div><div class="a-big" style="margin:0">清日常</div></div><span class="a-btn">停止</span></div>
                  <div class="a-steps">
                    <div class="d"><i></i><span>准备组件</span></div><div class="d"><i></i><span>启动模拟器</span></div>
                    <div class="n"><i></i><span>准备游戏</span></div><div><i></i><span>登录账号</span></div><div><i></i><span>执行日常</span></div>
                  </div>
                  <div class="a-sub" style="color:var(--a-ink)">正在下载游戏客户端</div>
                  <div class="a-bar"><span></span></div>
                  <div class="a-lbl" style="font-family:var(--mono)">63% · 1134 / 1800 MB</div>
                  <div style="margin-top:7px;display:flex;gap:6px"><span class="a-btn">运行日志</span><span class="a-btn">打开模拟器窗口</span></div>
                </div>
                <div class="a-g3 a-dim">
                  <div class="a-card a-qa"><div class="a-lbl">刷图</div><b>1-7 用完理智</b><div class="a-sub">不吃药、不碎石</div></div>
                  <div class="a-card a-qa"><div class="a-lbl">只领奖励</div><b>任务奖励</b><div class="a-sub">一两分钟，模拟器不关</div></div>
                  <div class="a-card a-qa"><div class="a-lbl">上次的集成战略</div><b>岁的界园志异</b><div class="a-sub">刷等级 · 5 局，一键开始</div></div>
                </div>
                <div class="a-card a-ask"><span>想做什么直接说，比如“停”</span><span class="a-btn pri" style="flex:none">发送</span></div>
              </div>

              <!-- 集成战略 -->
              <div class="client-stage" data-panel="rogue" data-page="rogue">
                <div><div class="a-h1">集成战略</div><div class="a-sub">选主题和玩法，按 MAA 默认的分队和阵容自动打。打完模拟器不关。</div></div>
                <div class="a-card">
                  <div class="a-h3">打哪个主题</div>
                  <div class="a-g3">
                    <div class="a-seg">黑流树海</div><div class="a-seg on">岁的界园志异</div><div class="a-seg">萨卡兹的无终奇语</div>
                    <div class="a-seg">探索者的银凇止境</div><div class="a-seg">水月与深蓝之树</div><div class="a-seg">傀影与猩红孤钻</div>
                  </div>
                </div>
                <div class="a-card">
                  <div class="a-h3">怎么打</div>
                  <div class="a-g3">
                    <div class="a-seg on"><b>刷等级</b><small>尽量往深处打，攒经验和蚀刻章</small></div>
                    <div class="a-seg"><b>刷源石锭</b><small>第一层投资后就退出，存满自动停</small></div>
                    <div class="a-seg"><b>凹开局</b><small>反复开局，等到想要的开局奖励</small></div>
                  </div>
                  <div style="display:flex;align-items:center;gap:10px;margin-top:8px">
                    <span style="width:46px">局数</span>
                    <span class="a-step"><span class="a-btn">−</span><span style="font-family:var(--mono)">5 局</span><span class="a-btn">+</span></span>
                    <span class="a-lbl">打满这些局就停；一局大约 20–40 分钟</span>
                  </div>
                </div>
                <div style="display:flex;align-items:center;gap:10px"><span class="a-btn pri big">开始集成战略</span><span class="a-sub">首页会记住这次的选择，下次一键开始。</span></div>
              </div>

              <!-- 首页：助手 -->
              <div class="client-stage" data-panel="chat" data-page="home">
                <div class="a-head">
                  <div><div class="a-h1">今天</div><div class="a-sub">12 月 7 日 周一 · 每天 04:00（北京时间）换游戏日</div></div>
                  <div class="a-lbl">开机后自动运行</div>
                </div>
                <div class="a-card a-wide">
                  <div><span class="a-tag">已完成 · 12:42</span><div class="a-big">今天的日常清完了</div><div class="a-sub">模拟器已关闭。</div></div>
                  <span class="a-btn">再刷点图</span>
                </div>
                <div class="a-card">
                  <div class="a-h3" style="font-weight:400"><span class="a-lbl">助手 · 常用说法本机处理，没听懂才联网</span><span class="a-btn" style="padding:1px 7px;font-size:9.5px">收起</span></div>
                  <div class="a-chat">
                    <div class="a-msg">想做什么直接说就行。比如“帮我清日常”“刷1-7用完理智”“领一下奖励”。</div>
                    <div class="a-msg me">吃2瓶药刷CE-6</div>
                    <div class="a-msg">刷 CE-6 到理智用完，会用掉最多 2 瓶理智药。确定吗？</div>
                    <div style="display:flex;gap:6px"><span class="a-btn pri">确定</span><span class="a-btn">不用了</span></div>
                  </div>
                </div>
                <div class="a-card a-ask"><span>想做什么直接说，比如“打5局萨卡兹刷源石锭”</span><span class="a-btn pri" style="flex:none">发送</span></div>
              </div>

            </div>
          </div>
        </div>
      </div>
    </div>
  </section>

  <!-- Screen 2: Windows SmartScreen -->
  <section class="section" id="smartscreen">
    <div class="wrap">
      <div class="section-head">
        <div>
          <div class="dash"></div>
          <h2 class="section-title">Windows 弹出蓝色保护提示怎么办？</h2>
          <p class="section-sub">本项目完全免费开源，免费代码签名正在审核中。首次双击安装程序时，若 Windows 弹出「Windows 已保护你的电脑」，按下面两步即可正常安装。</p>
        </div>
      </div>
      <div class="smart-grid">
        <div class="smart-card">
          <div class="smart-step-head">
            <span class="smart-num">01</span>
            <span class="smart-label">点击提示文字下方的「更多信息」</span>
          </div>
          <div class="ss-mock">
            <div>
              <div class="ss-mock-title">Windows 已保护你的电脑</div>
              <div class="ss-mock-body">Microsoft Defender SmartScreen 阻止了无法识别的应用启动。运行此应用可能会导致你的电脑存在风险。</div>
              <span class="ss-link-hl">更多信息</span>
            </div>
            <div class="ss-btn-row">
              <span class="ss-btn-ghost">不运行</span>
            </div>
          </div>
        </div>
        <div class="smart-card">
          <div class="smart-step-head">
            <span class="smart-num">02</span>
            <span class="smart-label">点击右下角出现的「仍要运行」</span>
          </div>
          <div class="ss-mock">
            <div>
              <div class="ss-mock-title">Windows 已保护你的电脑</div>
              <div class="ss-mock-body">应用：MaaAutomatesDailies-windows-x64.exe<br>发布者：未知发布者</div>
            </div>
            <div class="ss-btn-row">
              <span class="ss-btn-hl">仍要运行</span>
              <span class="ss-btn-ghost">不运行</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>

  <!-- Screen 3: 3 Steps & FAQ -->
  <section class="section" id="faq">
    <div class="wrap">
      <div class="section-head">
        <div>
          <div class="dash"></div>
          <h2 class="section-title">三步开始使用</h2>
        </div>
      </div>
      <div class="steps-grid">
        <div class="step-col">
          <div class="step-n">01</div>
          <h3>安装后跟着引导走一遍</h3>
          <p>安装完会自动打开启动器，用对话的方式带你准备：本机没有 MuMu 模拟器、MAA 或游戏的，会自动从官方和镜像下载；再选好什么时候自动运行、理智拿来刷什么。</p>
        </div>
        <div class="step-col">
          <div class="step-n">02</div>
          <h3>在模拟器里登录一次官服账号</h3>
          <p>首次启动会自动弹出模拟器和《明日方舟》。完成登录、关掉公告，停在能看到「终端」的游戏首页，程序就会自动接管。</p>
        </div>
        <div class="step-col">
          <div class="step-n">03</div>
          <h3>以后开机自动清日常</h3>
          <p>每次开机 5 分钟后自动清完公招、基建、理智作战、信用购物和任务领奖，跑完后自动关闭模拟器，不打扰日常使用。</p>
        </div>
      </div>

      <div class="section-head" style="margin-bottom:14px">
        <div>
          <h2 class="section-title" style="font-size:22px">常见问题</h2>
        </div>
      </div>
      <div class="faq-list">
        <details class="faq-item">
          <summary>第一次大概需要多久、占多少硬盘空间？</summary>
          <p>如果电脑上还没有模拟器和游戏，首次下载安装模拟器和完整游戏资源约需 30–60 分钟，建议预留 15–20 GB 硬盘空间；如果已经装好了 MuMu 和《明日方舟》，几分钟即可完成配置并开始日常。</p>
        </details>
        <details class="faq-item">
          <summary>我的游戏账号密码安全吗？</summary>
          <p>程序 100% 在你自己的电脑本地运行，账号密码与验证码全程由你在官方游戏画面中自行输入，软件不读取、不保存、也不上传任何账号凭据。</p>
        </details>
        <details class="faq-item">
          <summary>日常默认刷哪一关？会碎源石或吃理智药吗？</summary>
          <p>默认自动接着刷游戏里上次打的关卡（活动期间手打一遍活动关就会自动刷活动关；活动关服或尚未解锁时自动回退 1-7，若 1-7 也不能代理指挥则跳过作战并完成公招、基建、信用与领奖等其余日常）。你可以在「日常」页改成龙门币/经验轮换或固定 1-7，也可以在「刷图」页选好任意关卡后「设为日常的刷图目标」，并按需开启自动吃掉 48 小时内快过期的理智药。日常绝不碎源石，也绝不动普通存药；只有你在「刷图」页或助手里明确说了要用、并再点一次确认，才会用。</p>
        </details>
        <details class="faq-item">
          <summary>电脑不常关机，或者想在固定时间跑可以吗？</summary>
          <p>默认采用「开机 5 分钟后自动运行」，并且每天 12:30 会自动兜底检查一次（当天已跑完会自动跳过）。你也可以在「日常」页随时切换为「每天固定时间」（可开启睡眠唤醒），或者不自动运行。</p>
        </details>
        <details class="faq-item">
          <summary>除了清日常，还能做什么？</summary>
          <p>左侧菜单里有：「刷图」选任意关卡和次数现在就刷；「集成战略」选主题、玩法（刷等级、刷源石锭、凹开局）和局数，按 MAA 默认阵容自动打；「生息演算」在沙洲遗闻刷点数，到时间自动停。首页还能一键只领奖励，或按上次的设置再打一轮集成战略。这些都是现在就跑一次，跑完模拟器不关。</p>
        </details>
        <details class="faq-item">
          <summary>首页下面的助手是什么？</summary>
          <p>可以直接打字让它做事，比如“刷1-7用完理智”“领一下奖励”“打5局萨卡兹刷源石锭”“今天日常做完了吗”“停”。常用说法在你电脑上按规则理解；没听懂的那句话会发到 mad.kalts.it 交给云端模型理解，不收费，每天有次数上限。也可以问“模拟器连不上怎么办”这类使用问题：先在你电脑上查说明，再把问题和查到的段落发过去组织答案，并附上出处。要用理智药或源石时，会先让你点「确定」。</p>
        </details>
        <details class="faq-item">
          <summary>如何彻底卸载？</summary>
          <p>在 Windows「设置 → 应用 → 已安装的应用」中卸载「MAD方舟日常托管」即可，卸载程序会自动清理对应的 Windows 计划任务。</p>
        </details>
      </div>
    </div>
  </section>

  <!-- Screen 4: Feedback -->
  <section class="section" id="feedback">
    <div class="wrap fb-grid">
      <div>
        <div class="dash"></div>
        <h2 class="section-title">问题反馈与诊断包投递</h2>
        <p class="section-sub" style="margin-top:14px">
          遇到异常时，点击软件界面上的「导出诊断包」，桌面会生成一份已自动抹除电脑用户名的脱敏压缩包（不含任何账号密码）。
        </p>
        <p class="section-sub" style="margin-top:10px">
          把桌面的 .zip 诊断包拖入右侧即可直接发送给开发者，无需注册 GitHub 账号。
        </p>
      </div>
      <form class="fb-form" id="fbForm" novalidate>
        <div class="field">
          <label for="fbMessage">遇到了什么问题<span>必填，1–1000 字</span></label>
          <textarea id="fbMessage" name="message" maxlength="1000" placeholder="例如：点立即清日常后卡在准备游戏，或某一步报错…"></textarea>
        </div>
        <div class="field">
          <label for="fbContact">联系方式<span>选填，邮箱或 QQ，方便回复</span></label>
          <input id="fbContact" name="contact" type="text" maxlength="100" placeholder="选填">
        </div>
        <div class="field">
          <label>诊断包附件<span>选填，仅支持 .zip，不超过 5 MB</span></label>
          <div class="dropzone" id="dropzone">
            <div class="dropzone-main">点击选择或把桌面的 .zip 诊断包拖到这里</div>
            <div class="dropzone-sub">自动校验格式与大小，仅开发者可见</div>
            <input type="file" id="fbFile" name="diag" accept=".zip,application/zip" hidden>
          </div>
          <div class="file-chip" id="fileChip">
            <span id="fileName"></span>
            <button type="button" class="file-remove" id="fileRemove">移除</button>
          </div>
        </div>
        <button type="submit" class="submit-slab" id="fbSubmit">
          <span>提交反馈</span>
          <span style="color:#0098DC">▸</span>
        </button>
        <div class="fb-status" id="fbStatus" role="status"></div>
      </form>
    </div>
  </section>
</main>

<footer class="footer">
  <div class="wrap">
    <p>
      开源项目：<a href="${repo}" target="_blank" rel="noopener">JohnSmith-dink/MaaAutomatesDailies</a>（MIT 许可证）
    </p>
    <p>
      本站点提供的 MaaAssistantArknights（MAA）与 MaaResource 镜像文件均原样同步自官方发行版并经 SHA-256 校验，遵循 AGPL-3.0 许可证，官方源码与仓库见
      <a href="https://github.com/MaaAssistantArknights/MaaAssistantArknights" target="_blank" rel="noopener">github.com/MaaAssistantArknights/MaaAssistantArknights</a>。
    </p>
    <p>非鹰角网络官方工具，与《明日方舟》官方无关。</p>
  </div>
</footer>

<script>
(function () {
  // Preview tab switcher
  var tabs = document.querySelectorAll(".preview-tab");
  var panels = document.querySelectorAll(".client-stage");
  tabs.forEach(function (btn) {
    btn.addEventListener("click", function () {
      var target = btn.getAttribute("data-tab");
      tabs.forEach(function (t) { t.classList.toggle("active", t === btn); });
      panels.forEach(function (p) { p.classList.toggle("active", p.getAttribute("data-panel") === target); });
      var page = "home";
      panels.forEach(function (p) { if (p.getAttribute("data-panel") === target) page = p.getAttribute("data-page"); });
      document.querySelectorAll(".app-nav").forEach(function (n) { n.classList.toggle("on", n.getAttribute("data-page") === page); });
    });
  });

  // SHA-256 copy
  var copyBtn = document.getElementById("shaCopyBtn");
  var shaCode = document.getElementById("shaCode");
  if (copyBtn && shaCode) {
    copyBtn.addEventListener("click", function () {
      navigator.clipboard.writeText(shaCode.textContent.trim()).then(function () {
        copyBtn.textContent = "已复制";
        setTimeout(function () { copyBtn.textContent = "复制"; }, 1800);
      });
    });
  }

  // Feedback form + drag-and-drop zip validation
  var form = document.getElementById("fbForm");
  var dropzone = document.getElementById("dropzone");
  var fileInput = document.getElementById("fbFile");
  var fileChip = document.getElementById("fileChip");
  var fileName = document.getElementById("fileName");
  var fileRemove = document.getElementById("fileRemove");
  var statusBox = document.getElementById("fbStatus");
  var submitBtn = document.getElementById("fbSubmit");
  var selectedFile = null;

  function setStatus(ok, text) {
    statusBox.className = "fb-status " + (ok ? "ok" : "err");
    statusBox.textContent = text;
  }

  function clearFile() {
    selectedFile = null;
    fileInput.value = "";
    fileChip.classList.remove("show");
  }

  function acceptFile(file) {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".zip")) {
      clearFile();
      setStatus(false, "仅支持上传软件导出的 .zip 诊断包。");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      clearFile();
      setStatus(false, "诊断包超过 5 MB 上限，请确认选择了正确的文件。");
      return;
    }
    selectedFile = file;
    var kb = Math.max(1, Math.round(file.size / 1024));
    fileName.textContent = file.name + "（" + (kb >= 1024 ? (kb / 1024).toFixed(1) + " MB" : kb + " KB") + "）";
    fileChip.classList.add("show");
    statusBox.className = "fb-status";
  }

  dropzone.addEventListener("click", function () { fileInput.click(); });
  fileInput.addEventListener("change", function () { acceptFile(fileInput.files[0]); });
  fileRemove.addEventListener("click", clearFile);

  ["dragenter", "dragover"].forEach(function (ev) {
    dropzone.addEventListener(ev, function (e) { e.preventDefault(); dropzone.classList.add("dragover"); });
  });
  ["dragleave", "drop"].forEach(function (ev) {
    dropzone.addEventListener(ev, function (e) { e.preventDefault(); dropzone.classList.remove("dragover"); });
  });
  dropzone.addEventListener("drop", function (e) {
    if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]) {
      acceptFile(e.dataTransfer.files[0]);
    }
  });

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var msg = document.getElementById("fbMessage").value.trim();
    var contact = document.getElementById("fbContact").value.trim();
    if (!msg) {
      setStatus(false, "请先简单描述你遇到的问题。");
      return;
    }
    var fd = new FormData();
    fd.append("message", msg);
    if (contact) fd.append("contact", contact);
    if (selectedFile) fd.append("diag", selectedFile, selectedFile.name);

    submitBtn.disabled = true;
    setStatus(true, "正在提交反馈…");
    fetch("/api/feedback", { method: "POST", body: fd })
      .then(function (r) { return r.json().then(function (d) { return { ok: r.ok, data: d }; }); })
      .then(function (res) {
        if (res.ok) {
          setStatus(true, "反馈已收到（编号 " + res.data.id + "），感谢提交！");
          form.reset();
          clearFile();
        } else {
          setStatus(false, (res.data && res.data.error) || "提交失败，请稍后重试。");
        }
      })
      .catch(function () {
        setStatus(false, "网络连接失败，请稍后重试。");
      })
      .finally(function () {
        submitBtn.disabled = false;
      });
  });
})();
</script>
</body>
</html>`;
}
