// Checks the server against a pretend store feed: node test-server.js
const assert = require("node:assert"), http = require("http"), fs = require("fs"), os = require("os"), path = require("path"), U = require("./update-stock.js"), { makeServer } = require("./server.js");
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "stock-")), out = path.join(dir, "stock.js"), csv = path.join(dir, "stock.csv");
const up = s => new Promise(r => s.listen(0, "127.0.0.1", () => r(s.address().port))), wait = ms => new Promise(r => setTimeout(r, ms)), logs = [], log = t => logs.push(t);
const raw = (port, p, o = {}) => new Promise((ok, no) => http.request({ port, host: "127.0.0.1", path: p, ...o }, r => { const b = []; r.on("data", d => b.push(d)).on("end", () => ok({ status: r.statusCode, headers: r.headers, text: Buffer.concat(b).toString() })); }).on("error", no).end());
const stockOf = t => { const m = { exports: {} }; new Function("module", t)(m); return m.exports; };
const base = [["000001", 100, 5], ["000002", 200, 0], ["000003", 300, 9], ["000004", 400, 2]], first = { checked: "2026-01-01T12:00:00.000Z", items: Object.fromEntries(base.map(([k, price, n]) => [k, { stock: String(n), price, was: null }])) };
(async () => {
  let asked = 0, reply, auth; // the pretend feed
  const feed = http.createServer((q, r) => { asked++; auth = q.headers.authorization; reply(r); }), fp = await up(feed);
  const list = f => r => r.end(JSON.stringify({ items: base.map(([sku, price, stock]) => ({ sku, price, stock, ...(f[sku] || {}) })) }));
  U.save(first, out);
  const app = makeServer({ feed: `http://127.0.0.1:${fp}/`, key: "secret-key", every: 0.2, out, log }), port = await up(app), get = async () => stockOf((await raw(port, "/stock.js")).text);

  reply = list({ "000001": { stock: 4 }, "000002": { stock: "25+", open_box: 1, open_box_from: "149.96" } });
  let s = await get(); assert.equal(s.items["000001"].stock, "4"); assert.equal(s.items["000002"].stock, "25+"); assert.deepEqual(s.items["000002"].open, { n: 1, price: 149.96 }); assert(Date.now() - new Date(s.checked) < 5000, "the refresh that asked gets the new numbers"); assert.equal(auth, "Bearer secret-key");
  assert.equal(U.load(out).items["000001"].stock, "4", "kept for a restart");
  const n = asked; await Promise.all(Array.from({ length: 100 }, get)); assert.equal(asked, n, "100 refreshes inside the limit don't reach the feed");
  await wait(250); await Promise.all(Array.from({ length: 100 }, get)); assert.equal(asked, n + 1, "100 refreshes at once make one request");
  const good = (await get()).checked;
  const bad = { "an error": r => { r.statusCode = 500; r.end(); }, "not a feed": r => r.end("<html>Sign in</html>"), "broken JSON": r => r.end('{"items":['), "empty": r => r.end(), "half the products": r => r.end(JSON.stringify(base.slice(0, 2).map(([sku, , stock]) => ({ sku, stock })))), "dropped connection": r => r.destroy(), "sent elsewhere": r => { r.writeHead(302, { Location: "http://127.0.0.1:1/" }); r.end(); }, "a future time": r => r.end(JSON.stringify({ checked: "2099-01-01T00:00:00Z", items: base.map(([sku, , stock]) => ({ sku, stock })) })), "too large": r => r.end("x".repeat(11e6)) };
  for (const [what, f] of Object.entries(bad)) { await wait(220); reply = f; const x = await get(); assert.equal(x.checked, good, what + " must not move the time"); assert.equal(x.items["000001"].stock, "4", what + " must not change stock"); assert.equal(JSON.parse((await raw(port, "/health")).text).ok, false, what); }
  await wait(220); reply = () => {}; let t = Date.now(); assert.equal((await get()).checked, good); assert(Date.now() - t < 4600, "a silent feed holds the page up 4 seconds at most");
  t = Date.now(); await wait(12000); reply = r => r.end("sku,price,stock\n1,\"1,099.99\",3\n2,200,0\n3,300,abc\n4,400,2\n"); s = await get(); assert.equal(s.items["000001"].price, 1099.99); assert.equal(s.items["000003"], undefined, "an unreadable count is skipped, never guessed"); assert.equal(JSON.parse((await raw(port, "/health")).text).ok, true, "recovers by itself");
  assert(!logs.join().includes("secret-key") && !(await raw(port, "/health")).text.includes("secret"), "the key stays private");

  // only the app's own files can be opened
  for (const p of ["/", "/index.html", "/app.js?v=9", "/catalog.js", "/styles.css"]) assert.equal((await raw(port, p)).status, 200, p);
  for (const p of ["/stock.csv", "/server.js", "/README.md", "/source/desktop1.txt", "/.claude/launch.json", "/../../etc/passwd", "/%2e%2e/server.js", "/..%2fserver.js", "/toString", "/__proto__"]) assert.equal((await raw(port, p)).status, 404, p);
  assert.equal((await raw(port, "//")).status >= 400, true); assert.equal((await raw(port, "/", { method: "POST" })).status, 405); assert.equal((await raw(port, "/", { method: "HEAD" })).text, "");
  const a = await raw(port, "/app.js", { headers: { "accept-encoding": "gzip" } }); assert.equal(a.headers["content-encoding"], "gzip"); assert.equal((await raw(port, "/app.js", { headers: { "if-none-match": a.headers.etag } })).status, 304); assert.equal((await raw(port, "/stock.js")).headers["cache-control"], "no-store");
  app.close(); app.closeAllConnections(); feed.close(); feed.closeAllConnections();
  assert.throws(() => makeServer({ feed: "http://example.com/stock" }), /https/);

  // without a feed: save stock.csv, refresh, and the numbers are there
  U.save(first, out); const row = n => `sku,price,stock\n1,100,${n}\n2,200,0\n3,300,9\n4,400,2\n`; fs.writeFileSync(csv, row(5));
  const app2 = makeServer({ file: csv, out, log }), p2 = await up(app2), get2 = async () => stockOf((await raw(p2, "/stock.js")).text);
  assert.equal((await get2()).checked, first.checked, "same numbers, same time"); await wait(20); fs.writeFileSync(csv, row(7)); s = await get2(); assert.equal(s.items["000001"].stock, "7"); assert(s.checked > first.checked);
  app2.close(); app2.closeAllConnections(); fs.rmSync(dir, { recursive: true });
  console.log("All server checks passed");
})().catch(e => { console.error(e); process.exit(1); });
