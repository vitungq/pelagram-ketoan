// Renders every page at 1280 and 390 px and fails on horizontal scroll, console errors,
// failed requests, broken internal links, invalid JSON-LD or missing SEO tags.
// Usage: PLAYWRIGHT=<path to playwright module> node tools/check.cjs [base-url] [screenshot-dir]
// With no base URL it serves this folder at http://127.0.0.1:8787/pelagram-ketoan/, like GitHub Pages.
const http = require("http");
const fs = require("fs");
const path = require("path");
const { chromium } = require(process.env.PLAYWRIGHT || "playwright");

const ROOT = path.resolve(__dirname, "..");
const PAGES = [
  "",
  "huong-dan/han-nop-to-khai-thue-gtgt-quy-4-2026/",
  "huong-dan/thue-suat-gtgt-8-phan-tram-den-31-12-2026/",
  "huong-dan/khau-tru-thue-gtgt-thanh-toan-khong-dung-tien-mat-5-trieu/",
  "huong-dan/thue-tncn-2026-giam-tru-gia-canh-bieu-thue/",
];
const WIDTHS = [1280, 390];
const TYPES = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml", ".png": "image/png", ".xml": "application/xml", ".txt": "text/plain" };

function serve(emailOverride) {
  return http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
    if (!p.startsWith("/pelagram-ketoan/")) { res.writeHead(404); return res.end(); }
    p = path.join(ROOT, p.slice("/pelagram-ketoan/".length));
    if (p.endsWith(path.sep) || (fs.existsSync(p) && fs.statSync(p).isDirectory())) p = path.join(p, "index.html");
    if (!p.startsWith(ROOT) || !fs.existsSync(p)) { res.writeHead(404, { "content-type": TYPES[".html"] }); return res.end(fs.readFileSync(path.join(ROOT, "404.html"))); }
    let body = fs.readFileSync(p);
    if (emailOverride && p.endsWith("config.js")) body = body.toString().replace(/const CONTACT_EMAIL = ".*?";/, "const CONTACT_EMAIL = " + JSON.stringify(emailOverride) + ";");
    res.writeHead(200, { "content-type": TYPES[path.extname(p)] || "application/octet-stream" });
    res.end(body);
  });
}

async function audit(browser, base, shots) {
  const problems = [];
  const seen = new Set();
  for (const page of PAGES) {
    for (const width of WIDTHS) {
      const ctx = await browser.newContext({ viewport: { width, height: 900 }, deviceScaleFactor: width < 500 ? 2 : 1 });
      const tab = await ctx.newPage();
      const errs = [];
      tab.on("console", (m) => m.type() === "error" && errs.push(m.text()));
      tab.on("pageerror", (e) => errs.push(String(e)));
      tab.on("requestfailed", (r) => errs.push("request failed " + r.url()));
      tab.on("response", (r) => r.status() >= 400 && errs.push(r.status() + " " + r.url()));
      await tab.goto(base + page, { waitUntil: "networkidle" });
      await tab.evaluate(() => document.fonts.ready);
      const info = await tab.evaluate(() => {
        const q = (s) => document.querySelector(s);
        const ld = [...document.querySelectorAll('script[type="application/ld+json"]')].map((s) => { try { JSON.parse(s.textContent); return "ok"; } catch (e) { return String(e); } });
        return {
          overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          title: document.title, desc: q('meta[name="description"]')?.content, canonical: q('link[rel="canonical"]')?.href,
          og: q('meta[property="og:image"]')?.content, h1: document.querySelectorAll("h1").length, ld,
          font: [["400 17px Inter", "Kiểm tra sổ sách"], ["400 40px Newsreader", "Kiểm tra sổ sách"], ["400 14px \"IBM Plex Mono\"", "0123.456"]].filter(([f, t]) => !document.fonts.check(f, t)).map(([f]) => f),
          ctas: [...document.querySelectorAll("[data-contact]")].map((b) => b.innerHTML.includes("mailto:") ? "mailto" : b.textContent.trim()),
          links: [...document.querySelectorAll("a[href]")].map((a) => a.href).filter((h) => h.startsWith(location.origin)),
        };
      });
      const where = `${page || "/"} @${width}`;
      if (info.overflow > 0) problems.push(`${where}: horizontal scroll ${info.overflow}px`);
      if (errs.length) problems.push(`${where}: ${errs.join(" | ")}`);
      if (!info.title || !info.desc || !info.canonical || !info.og) problems.push(`${where}: missing title, description, canonical or og:image`);
      if (info.h1 !== 1) problems.push(`${where}: ${info.h1} h1 elements`);
      if (!info.ld.length || info.ld.some((r) => r !== "ok")) problems.push(`${where}: JSON-LD ${info.ld}`);
      if (info.font.length) problems.push(`${where}: fonts not loaded: ${info.font.join(", ")}`);
      if (!info.ctas.length) problems.push(`${where}: no contact block`);
      info.links.forEach((l) => seen.add(l.split("#")[0]));
      if (info.title.length > 65 || info.desc.length > 160) problems.push(`${where}: title ${info.title.length} or description ${info.desc.length} chars too long`);
      if (width === WIDTHS[0]) console.log(`${where}: ${info.title.length} char title, ${info.desc.length} char description, CTA ${JSON.stringify([...new Set(info.ctas)])}`);
      if (shots) await tab.screenshot({ path: path.join(shots, `${(page || "index").replace(/\/$/, "").replace(/\//g, "_")}-${width}.png`), fullPage: true });
      await ctx.close();
    }
  }
  const ctx = await browser.newContext();
  for (const url of seen) {
    const r = await ctx.request.get(url);
    if (r.status() !== 200) problems.push(`link ${url} -> ${r.status()}`);
  }
  for (const extra of ["sitemap.xml", "robots.txt", "assets/og.png", "assets/logo.png", "favicon.svg"]) {
    const r = await ctx.request.get(base + extra);
    if (r.status() !== 200) problems.push(`${extra} -> ${r.status()}`);
  }
  await ctx.close();
  return problems;
}

(async () => {
  const [baseArg, shots] = process.argv.slice(2);
  if (shots) fs.mkdirSync(shots, { recursive: true });
  const browser = await chromium.launch();
  let problems;
  if (baseArg) {
    problems = await audit(browser, baseArg.replace(/\/?$/, "/"), shots);
  } else {
    const plain = serve().listen(8787);
    problems = await audit(browser, "http://127.0.0.1:8787/pelagram-ketoan/", shots);
    plain.close();
    const withEmail = serve("hopthu@example.com").listen(8788);
    const tab = await browser.newPage();
    await tab.goto("http://127.0.0.1:8788/pelagram-ketoan/", { waitUntil: "networkidle" });
    const hrefs = await tab.$$eval("[data-contact] a.btn", (as) => as.map((a) => a.href));
    if (hrefs.length < 2 || !hrefs.every((h) => h.startsWith("mailto:hopthu@example.com?subject="))) problems.push("email swap did not produce mailto buttons: " + hrefs);
    else console.log(`email swap: ${hrefs.length} mailto buttons, e.g. ${decodeURIComponent(hrefs[0])}`);
    withEmail.close();
  }
  await browser.close();
  console.log(problems.length ? "PROBLEMS\n" + problems.join("\n") : "OK: no problems");
  process.exit(problems.length ? 1 : 0);
})();
