const assert = require("node:assert"), D = require("./data.js"), E = require("./engine.js"), X = require("./filters.js");
const base = { job: "ai", model: "qwen38-27b", quality: "q4", context: 32768, pace: "chat", budget: 4500 };
const sku = s => D.SYSTEMS.find(x => x.sku === s || (x.others || []).some(o => o.sku === s)), N = o => ({ ...base, ...o });
const near = (v, lo, hi, m) => assert(v >= lo && v <= hi, `${m}: ${v}`);
// data
assert.equal(new Set(D.SYSTEMS.map(s => s.sku)).size, D.SYSTEMS.length);
for (const s of D.SYSTEMS) { assert(/^https:\/\/(www\.)?(apple|lenovo|hp|frame|nvidia)\.(com|work)\//.test(s.url), s.url); assert(D.CHIPS[s.chip], s.chip); assert(s.price > 0 && (!s.was || s.was > s.price), s.sku); assert(s.ram && s.rambw && s.cpu, s.sku); if (s.cat === "laptop" || s.cat === "aio") assert(s.screen >= 8 && s.screen <= 34, s.name + s.screen); assert(D.TYPES[s.cat], s.cat); if (D.CHIPS[s.chip].kind === "card") assert(s.vram === D.CHIPS[s.chip].vram, s.name + " " + s.vram); assert(!/undefined|NaN|  /.test(s.name), s.name); }
// speeds against published measurements
// fit
// more context never speeds up or improves fit
for (const s of D.SYSTEMS) for (const m of D.MODELS) { let p = Infinity; for (const [c] of D.CONTEXTS) { const r = E.rate(s, N({ context: c }), m); assert(r.tps <= p + 1e-9 && Number.isFinite(r.tps), s.sku + m.id); p = r.tps; } }
// threads, memory type and the specs typed in from product pages
for (const s of D.SYSTEMS) { if (s.threads) assert(s.threads >= s.cores && s.threads <= s.cores * 2, s.cpu); if (s.ramType) assert.match(s.ramType, /^(LP)?DDR[45]X?$|^Unified$/); assert(s.brand !== "Apple" || !s.more || s.more.box.length); }
// every product shows what the stock file says, and colors share a row only at the same price
for (const s of D.SYSTEMS) for (const q of [s, ...s.others]) { const t = D.STOCK.items[q.sku]; assert(t, "not in stock.js: " + q.sku); assert.equal(q.stock, t.stock); assert.equal(s.price, t.price); }
assert.equal(D.checkedText(D.STOCK.checked).slice(0, 8), "today at"); assert.equal(D.age(new Date(+new Date(D.STOCK.checked) + 3 * 864e5)), 3);
// an open box unit only matters for sorting when the product is otherwise sold out
for (const s of D.SYSTEMS) assert.equal(E.have(s), E.inStock(s) ? 2 : s.open ? 1 : 0);
// condition: everything is new or refurbished, open box is extra, and the three together show everything
for (const s of D.SYSTEMS) { const all = X.F.cond.get(s, null, {}).filter(Boolean), now = X.F.cond.get(s, null, { oos: 0 }).filter(Boolean); assert(all.includes(s.refurb ? "Refurbished" : "New") && !(all.includes("New") && all.includes("Refurbished"))); assert.equal(all.includes("Open box"), !!s.open);
  assert.equal(now.length, (E.inStock(s) ? 1 : 0) + (s.open ? 1 : 0)); assert.equal(X.cost(s, { openOnly: true }), s.open ? s.open.price : s.price); assert.equal(X.cost(s, {}), s.price); }
for (const p of Object.values(X.PAGES)) assert(p.includes("cond"));
// verdicts
const v = (o, a, b) => E.verdict(N(o), sku(a), sku(b));
// business looks for Windows Pro or macOS
for (const s of D.SYSTEMS) { const r = E.rate(s, N({ job: "business" })); if (r.meets) assert(s.osName === "Windows 11 Pro" || s.os === "macOS", s.name + s.osName); }
// every product is on exactly one everyday page and on the AI page; fit leads every filter list
for (const s of D.SYSTEMS) { const on = f => Object.entries(D.PAGES).filter(([k, p]) => f(p) && D.onPage(k, s)).length, kit = s.cat === "kit" ? 0 : 1; assert.equal(on(p => !p.ai), kit); assert.equal(on(p => p.ai && !p.robot), kit); assert.equal(on(p => p.robot), 1); }
for (const s of D.SYSTEMS) { assert.equal(D.onPage("apple", s) || D.onPage("applelap", s), s.brand === "Apple"); assert.equal(!!D.included(s), /iMac/.test(s.name)); if (/PROLED/.test(s.name)) assert(s.touch && s.oled && s.hz === 120 && s.res === "3K class" && s.display === "PROLED XDR", s.name); assert(!D.onPage("desktop", s) || s.os !== "macOS"); }
// two PCs are never answered with a Mac
for (const a of D.SYSTEMS.filter((s, i) => i % 7 === 0 && s.brand !== "Apple")) for (const job of Object.keys(D.JOBS)) { const i = v({ job }, a.sku, "100209").instead; assert(!i || i.brand !== "Apple"); }
for (const [k, p] of Object.entries(X.PAGES)) { assert.deepEqual(p.filter(k => k !== "game" && k !== "aikind").slice(0, 4), ["fit", "price", "cond", /^apple/.test(k) ? "mac" : "brand"]); assert.equal(new Set(p).size, p.length); }
// a harder kind of gaming never suits more computers, and every mini PC says what is inside
for (const s of D.SYSTEMS) { const g = Object.keys(D.GAMES).slice(0, 5).map(g => E.rate(s, N({ job: "gaming", game: g })).fit !== "no"); assert(g.every((ok, i) => !i || !ok || g[i - 1]), s.name); assert.equal(!!D.inside(s), s.cat === "mini"); }
// level and rank agree, and level follows the order of the ratings
for (const job of ["ai", "school"]) for (const s of D.SYSTEMS) { const n = N({ job }), r = E.rate(s, n); assert.equal(E.levels(n)[r.level], r.label); assert.equal(r.rank, r.level < 2 ? 0 : r.level); }
// Max and Ultra chips count as AI systems, and nothing is left out of the AI pages
for (const s of D.SYSTEMS) if (/^M\d+ (Max|Ultra)/.test(s.chip)) assert(D.isAISystem(s), s.name);
assert.equal(D.SYSTEMS.filter(s => D.onPage("ai", s) || D.onPage("ailap", s)).length, D.SYSTEMS.filter(s => s.cat !== "kit").length);
// products that don't exist yet still land in a filter
// a suggestion is always something in stock
// robotics follows the published requirements
{ const R = (k, task) => E.rate(sku(k), N({ job: "robot", task })), all = task => D.SYSTEMS.map(s => [s, E.rate(s, N({ job: "robot", task }))]);
  assert(R("300101", "kit").meets); assert.equal(R("200205", "kit").fit, "no");
  for (const [s, r] of all("live")) if (r.fit !== "no") assert(D.isNvidia(s) && (s.vram >= 16 || D.CHIPS[s.chip].kind === "unified"), s.name);
  for (const [s, r] of all("sim")) if (r.fit !== "no") assert(D.isNvidia(s) && (s.vram >= 16 || s.chip === "NVIDIA GB10") && s.ram >= 32 && s.cat !== "kit", s.name);
  for (const [s, r] of all("large")) assert(!r.meets, s.name);
  for (const task in D.ROBOT) for (const [s, r] of all(task)) assert(r.label && !/undefined|NaN|null/.test(r.key + r.parts.join()), s.name); }
for (const [k, w] of Object.entries(D.WANTS).slice(1)) { const m = D.MODELS.find(m => m.id === w.start), g = D.MAKE[w.start]; assert(m ? m.uses.includes(w.use) && (!w.long || m.max >= w.context) && D.PACE[w.pace] && D.CONTEXTS.some(c => c[0] === w.context) : g.use === w.use, k); }
// pictures, video and speech: every computer gets a clear answer, more graphics memory never rates worse, and something in stock can do each one
for (const model in D.MAKE) { const n = N({ job: "make", model }), m = D.MAKE[model], R = D.SYSTEMS.map(s => [s, E.rate(s, n)]); assert(m.gmem[0] <= m.gmem[1] && m.why && m.as, model);
  for (const [s, r] of R) { assert(r.label && !/undefined|NaN|null/.test(r.key + r.parts.join() + E.checks(s, n).join()), s.name); if (r.fit !== "no" && m.gmem[0]) assert((s.vram || (D.CHIPS[s.chip].kind === "unified" ? s.ram * 0.75 : 0)) >= m.gmem[0], s.name); }
  }
// more people never makes it faster or easier to fit
for (const s of D.SYSTEMS) for (const model of ["llama-8b", "gpt-oss-120b"]) { let p = -1; for (const [users] of D.USERS) { const r = E.rate(s, N({ model, users })); assert(r.level >= p, s.name); p = r.level; } }
for (const s of D.SYSTEMS) { if (!D.isNvidia(s)) assert.equal(E.rate(s, N({ soft: "cuda" })).fit, "no"); if (s.os !== "macOS") assert.equal(E.rate(s, N({ soft: "mlx" })).fit, "no"); }
// filters: every count equals what ticking that box shows, and no product is missing a value it should have
let f = 0;
for (const page in X.PAGES) for (const job of D.PAGES[page].robot ? ["robot"] : D.PAGES[page].ai ? ["ai"] : Object.keys(D.JOBS)) {
  const n = N({ job, model: "gpt-oss-20b", budget: 1500 }), rows = X.index(page, D.SYSTEMS.filter(s => D.onPage(page, s)).map(s => ({ s, r: E.rate(s, n), hit: true })), n);
  assert(rows.length > 0, page);
  for (const x of rows) { assert(E.levels(n).includes(x.r.label), x.r.label); assert(x.r.says && x.r.parts.every(p => p.length === 2 && !/undefined|NaN|Infinity/.test(p.join())), x.s.name + JSON.stringify(x.r.parts)); }
  const first = X.PAGES[page].map(k => [k, X.options(page, k, rows, {}, n)[0]]).filter(([, o]) => o);
  for (const k of X.PAGES[page]) {
    if (!["reader", "game", "qty", "screen", "touch", "res", "panel"].includes(k) || /lap/.test(page) && !["reader", "game", "qty"].includes(k)) assert(rows.every(x => x.v[k].length || k === "hz"), page + " has a product with no " + k);
    for (const [k0, o0] of [["", null], ...first]) { const p = k0 ? { [k0]: [o0.v] } : {}; for (const o of X.options(page, k, rows, p, n)) { assert.equal(o.count, rows.filter(x => X.matches(x, { ...p, [k]: [o.v] })).length, page + k + o.v); assert(!/[~|:]/.test(o.v), o.v); f++; } }
  }
}
const lap = s => X.index("laptop", [{ s: sku(s), r: E.rate(sku(s), base) }], base)[0].v;
// "choose this one if": swapping the two computers swaps the lists, nothing is said about both, and no pitch for one that can't do the job
{ let c = 0, none = 0, long = 0; const some = D.SYSTEMS.filter((s, i) => i % 9 === 0);
  for (const job of ["ai", "robot", "make", ...Object.keys(D.JOBS)]) for (const a of some) for (const b of some) { if (a === b) continue; const n = N({ job, task: "sim", model: "gpt-oss-20b" }), [x, y] = E.reasons(n, a, b), [y2, x2] = E.reasons(n, b, a); c++;
    assert.deepEqual([x, y], [x2, y2], a.sku + b.sku); assert(x.list.length <= 4 && y.list.length <= 4); assert(!x.list.some(t => y.list.includes(t)), a.sku + b.sku);
    for (const [s, o, l] of [[a, b, x], [b, a, y]]) { const T = l.list.join(); assert(!/undefined|NaN|null|Infinity/.test(T + l.no)); const no = E.rate(s, n).fit === "no", other = E.rate(o, n).fit === "no"; if (no) assert(!l.list.length && l.no && !l.only, s.name); else { assert(!l.no); assert.equal(l.only, other); if (other) assert(!l.list.length); }
      if (/spend/.test(T)) assert(s.price < o.price); if (/in stock/.test(T)) assert(E.inStock(s) && !E.inStock(o)); if (/carry it with/.test(T)) assert(s.cat === "laptop" && o.cat !== "laptop"); if (/of memory/.test(T)) assert(s.ram > o.ram); if (/OLED/.test(T)) assert(s.oled && o.panel && !o.oled); if (/Windows Pro/.test(T)) assert(s.edition === "Pro" && o.edition !== "Pro"); if (/touchscreen/.test(T)) assert(s.touch && !o.touch); if (/iPhone/.test(T)) assert(s.os === "macOS"); if (/buy new/.test(T)) assert(!s.refurb && o.refurb); }
    if (!x.list.length && !x.no && !x.only) none++; long = Math.max(long, ...x.list.map(t => t.length)); }
  console.log("Reasons:", c, "pairs,", (none / c * 100).toFixed(1) + "% with no clear reason, longest", long); }
// three and four at once: the pick is the cheapest that does the job, order doesn't matter, and every reason is true of that computer alone
{ let seed = 7, c = 0, empty = 0, cards = 0; const rnd = k => (seed = (seed * 48271) % 2147483647) % k, jobs = ["ai", "robot", "make", ...Object.keys(D.JOBS)], near = {}; for (const s of D.SYSTEMS) (near[s.cat] = near[s.cat] || []).push(s);
  for (let i = 0; i < 24000; i++) {
    const pool = i % 2 ? D.SYSTEMS : near[["laptop", "desktop", "mini", "aio"][rnd(4)]], L = []; while (L.length < 3 + i % 3 % 2) { const s = pool[rnd(pool.length)]; if (!L.includes(s)) L.push(s); }
    const n = N({ job: jobs[rnd(jobs.length)], task: "sim", model: "gpt-oss-20b", budget: i % 5 ? 0 : 1500 }), V = E.verdictAll(n, L), R = E.reasonsAll(n, L), names = L.map(s => E.label(s, L)); c++;
    assert.equal(new Set(names).size, L.length, names.join()); const ok = L.filter(s => E.rate(s, n).meets); assert.equal(!!V.pick, ok.length > 0); if (V.pick) assert.equal(V.pick.price, Math.min(...ok.map(s => s.price))); if (V.instead) assert(!L.includes(V.instead) && E.inStock(V.instead) && E.rate(V.instead, n).meets);
    assert(V.title && !/undefined|NaN|null|Infinity/.test(V.title + V.why.join())); const rev = [...L].reverse(); assert.deepEqual(E.reasonsAll(n, rev).reverse(), R); 
    const able = L.filter(s => E.rate(s, n).fit !== "no"), all = R.flatMap(r => r.list); assert.equal(new Set(all).size, all.length);
    R.forEach((r, j) => { const s = L[j], o = able.filter(x => x !== s), T = r.list.join(); assert(r.list.length <= 4 && !/undefined|NaN|null/.test(T)); assert.equal(!!r.no, !able.includes(s)); if (r.no) return assert(!r.list.length); assert.equal(r.only, able.length === 1); cards++; if (!r.list.length) empty++;
      if (/spend the least/.test(T)) assert(o.every(x => s.price < x.price)); if (/only one of these in stock/.test(T)) assert(E.inStock(s) && o.every(x => !E.inStock(x))); if (/carry it with/.test(T)) assert(s.cat === "laptop" && o.every(x => x.cat !== "laptop")); if (/most memory/.test(T)) assert(o.every(x => s.ram > x.ram)); if (/most storage/.test(T)) assert(o.every(x => s.ssd > x.ssd)); if (/biggest screen/.test(T)) assert(o.every(x => s.screen > x.screen)); if (/smallest laptop/.test(T)) assert(o.every(x => s.screen < x.screen)); if (/OLED/.test(T)) assert(o.every(x => x.panel && x.panel !== "OLED")); if (/strongest graphics/.test(T)) assert(o.every(x => D.CHIPS[s.chip].tier > D.CHIPS[x.chip].tier)); }); }
  console.log("Groups of 3 and 4:", c, "checked,", Math.round(empty / cards * 100) + "% of computers with nothing that sets them apart"); }
// a spread of pairs across every page gives a usable answer
for (const g of Object.keys(D.GAMES)) { assert(!/[~|:]/.test(g)); for (const s of D.SYSTEMS) { const r = E.rate(s, N({ job: "gaming", game: g })); assert(!/undefined|NaN|null/.test(r.key + r.parts.join()), g + s.name); } }
let k = 0; const some = D.SYSTEMS.filter((s, i) => i % 5 === 0); for (const job of ["ai", "make", ...Object.keys(D.JOBS)]) for (const a of some) for (const b of some) { const r = E.verdict(N({ job }), a, b); assert(r.title && !/undefined|NaN|Infinity|null/.test(r.title + r.why.join()), r.title + r.why); k++; }
console.log("All checks passed:", D.SYSTEMS.length, "products,", f, "filter counts,", k, "comparisons");
