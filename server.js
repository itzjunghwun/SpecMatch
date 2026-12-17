// Runs the app and keeps its stock current: node server.js, then open http://localhost:4173
// Every refresh asks this server for stock, and the server checks its source first. No packages to install.
//
// Settings, all optional, given as environment variables:
//   STOCK_FEED_URL   an approved stock feed (CSV or JSON, same columns as stock.csv). Without it, stock.csv is the source.
//   STOCK_FEED_KEY   sent to the feed as "Authorization: Bearer ...". Keep it out of the files.
//   STOCK_EVERY      fewest seconds between two checks of the feed, however many people refresh. Normally 60.
//   PORT, HOST       normally 4173 and 127.0.0.1, which only this computer can open. Online hosts usually need HOST=0.0.0.0.
const http = require("http"), fs = require("fs"), path = require("path"), zlib = require("zlib"), crypto = require("crypto"), U = require("./update-stock.js");

// Only these files can be opened from outside. Everything else in the folder stays private.
const PUBLIC = { "index.html": "text/html", "styles.css": "text/css", "app.js": "text/javascript", "catalog.js": "text/javascript", "chips.js": "text/javascript", "data.js": "text/javascript", "engine.js": "text/javascript", "filters.js": "text/javascript" };
const SAFE = { "X-Content-Type-Options": "nosniff", "X-Frame-Options": "DENY", "Referrer-Policy": "strict-origin-when-cross-origin" };
const WAIT = 4000, SLOW = 15000, BIG = 10e6; // how long a refresh waits for new stock, how long the feed gets in all, and the largest answer accepted

// Keeps the newest good numbers. check() brings in newer ones if there are any, and never loses the old ones when something goes wrong.
function stockSource({ feed = "", key = "", every = 60, file = U.FILE, out = U.OUT, log = console.log } = {}) {
  if (feed && !/^https:|^http:\/\/(localhost|127\.0\.0\.1)[:/]/.test(feed)) throw new Error("STOCK_FEED_URL must start with https://");
  let stock = U.load(out), tried = -Infinity, seen = 0, busy = null, problem = "";
  const take = (text, o) => { const r = U.update(text, stock, o); if (!r.isNew) return; stock = r.stock; log("Stock: " + U.tell(r)); try { U.save(stock, out); } catch (e) { log("Couldn't save stock.js, so a restart begins from the older copy. " + e.message); } };
  async function fromFeed() {
    const asked = new Date(), r = await fetch(feed, { redirect: "error", signal: AbortSignal.timeout(SLOW), headers: { Accept: "application/json, text/csv", ...(key ? { Authorization: "Bearer " + key } : {}) } });
    if (!r.ok) throw new Error("The feed answered " + r.status);
    let size = 0; const parts = []; for await (const p of r.body) { if ((size += p.length) > BIG) throw new Error("The feed's answer is too large"); parts.push(p); }
    take(Buffer.concat(parts).toString("utf8"), { at: asked, live: true });
  }
  function fromFile() { const t = fs.statSync(file).mtimeMs; if (t === seen) return; seen = t; take(fs.readFileSync(file, "utf8"), { at: new Date(t) }); }
  async function check() {
    if (busy) return busy; // many people refreshing at once share one check
    if (feed && performance.now() - tried < every * 1000) return;
    tried = performance.now();
    busy = (async () => { try { await (feed ? fromFeed() : fromFile()); problem = ""; } catch (e) { if (e.message !== problem) log("Stock not updated, keeping the last good numbers. " + e.message); problem = e.message; } finally { busy = null; } })();
    return busy;
  }
  return { check, get: () => stock, ok: () => !problem, from: feed ? "feed" : "file" };
}

function makeServer({ root = __dirname, ...options } = {}) {
  const source = stockSource(options), packed = new Map();
  // Squeezes each file once and remembers it until it changes
  function pack(name, text, mark) {
    const had = packed.get(name); if (had && had.mark === mark) return had;
    const body = Buffer.from(text()), p = { mark, body, zip: zlib.gzipSync(body), tag: `"${crypto.createHash("sha1").update(body).digest("base64url")}"` }; packed.set(name, p); return p;
  }
  const server = http.createServer(async (req, res) => {
    const send = (code, type, body, more = {}) => { res.writeHead(code, { ...SAFE, "Content-Type": type + "; charset=utf-8", "Content-Length": Buffer.byteLength(body), ...more }); res.end(req.method === "HEAD" ? undefined : body); };
    const give = (p, type, cache) => {
      const more = { "Cache-Control": cache, ETag: p.tag, Vary: "Accept-Encoding" };
      if (req.headers["if-none-match"] === p.tag) { res.writeHead(304, { ...SAFE, ...more }); return res.end(); }
      /\bgzip\b/.test(req.headers["accept-encoding"] || "") ? send(200, type, p.zip, { ...more, "Content-Encoding": "gzip" }) : send(200, type, p.body, more);
    };
    try {
      if (req.method !== "GET" && req.method !== "HEAD") return send(405, "text/plain", "Not allowed", { Allow: "GET, HEAD" });
      const url = new URL(req.url, "http://x"), name = url.pathname === "/" ? "index.html" : url.pathname.slice(1);
      if (name === "stock.js") {
        let t; await Promise.race([source.check(), new Promise(r => t = setTimeout(r, WAIT))]); clearTimeout(t); // a slow feed never holds the page up for long
        const s = source.get(); return give(pack(name, () => U.asScript(s), s), PUBLIC["app.js"], "no-store");
      }
      if (name === "health") { const s = source.get(); return send(200, "application/json", JSON.stringify({ ok: source.ok(), source: source.from, checked: s.checked, products: Object.keys(s.items).length }), { "Cache-Control": "no-store" }); }
      if (!Object.hasOwn(PUBLIC, name)) return send(404, "text/plain", "Not found");
      const f = path.join(root, name);
      give(pack(name, () => fs.readFileSync(f), fs.statSync(f).mtimeMs), PUBLIC[name], "no-cache");
    } catch (e) { if (e instanceof URIError || e.code === "ERR_INVALID_URL") return send(400, "text/plain", "Bad request"); console.error(e); if (!res.headersSent) send(500, "text/plain", "Something went wrong"); else res.end(); }
  });
  server.source = source; return server;
}
module.exports = { makeServer };

if (require.main === module) {
  const { PORT = 4173, HOST = "127.0.0.1", STOCK_FEED_URL, STOCK_FEED_KEY, STOCK_EVERY } = process.env;
  const server = makeServer({ feed: STOCK_FEED_URL, key: STOCK_FEED_KEY, every: +STOCK_EVERY || 60 });
  server.listen(+PORT, HOST, async () => { await server.source.check(); const s = server.source.get(); console.log(`System Compare: http://${HOST === "0.0.0.0" ? "localhost" : HOST}:${PORT}\nStock from ${STOCK_FEED_URL ? "the feed" : "stock.csv"}, last updated ${s.checked ? new Date(s.checked).toLocaleString() : "never"}`); });
  for (const s of ["SIGINT", "SIGTERM"]) process.on(s, () => { server.close(() => process.exit(0)); server.closeAllConnections(); });
}
