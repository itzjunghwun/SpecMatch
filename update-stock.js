// Puts new prices and stock into the app. The server uses these same rules on every refresh. By hand: node update-stock.js [file.csv] [--force]
// Columns, in any order: sku, price, was, stock, open_box, open_box_from. Only sku and stock are required.
// The first line can say when it was checked: "# checked: 2026-12-16 20:36". Without it, the file's own saved time is used.
process.env.TZ ||= "America/New_York"; // the store's time, wherever this runs
const fs = require("fs"), path = require("path"), OUT = path.join(__dirname, "stock.js"), FILE = path.join(__dirname, "stock.csv");

const tidy = h => h.trim().toLowerCase().replace(/[ -]/g, "_");
// Splits one line of a spreadsheet, allowing for commas inside quotes
const cells = l => [...l.matchAll(/(?:^|,)(?:"((?:[^"]|"")*)"|([^,]*))/g)].map(m => (m[1] !== undefined ? m[1].replace(/""/g, '"') : m[2]).trim());

// Reads a spreadsheet, or JSON: a list of products, or { "checked": "...", "items": [...] }
function parse(text) {
  text = text.replace(/^\uFEFF/, "");
  let said, list;
  if (/^\s*[[{]/.test(text)) {
    const j = JSON.parse(text), l = Array.isArray(j) ? j : j.items; said = j.checked;
    if (!Array.isArray(l)) throw new Error("The feed has no list of products.");
    list = l.map(o => [JSON.stringify(o), Object.fromEntries(Object.entries(o || {}).map(([k, v]) => [tidy(k), v === null || v === undefined ? "" : String(v).trim()]))]);
    if (list.length && !list.some(([, r]) => "sku" in r && "stock" in r)) throw new Error("The feed needs at least a sku and a stock for each product.");
  } else {
    said = (text.match(/^# checked: (.+)$/m) || [])[1];
    const lines = text.split(/\r?\n/).filter(l => l.trim() && !l.startsWith("#")), head = cells(lines.shift() || "").map(tidy);
    if (!head.includes("sku") || !head.includes("stock")) throw new Error("The file needs at least a sku and a stock column.");
    list = lines.map(l => { const c = cells(l); return [l, c.length > head.length ? {} : Object.fromEntries(head.map((h, i) => [h, c[i] || ""]))]; });
  }
  const items = {}, bad = [], num = v => +String(v || "").replace(/[$,]/g, "") || 0;
  for (const [line, r] of list) {
    const sku = (r.sku || "").padStart(6, "0");
    if (!/^\d{6}$/.test(sku) || !/^\d+\+?$/.test(r.stock || "")) { bad.push(line); continue; } // never guess a stock count
    const price = num(r.price), was = num(r.was), n = num(r.open_box), from = num(r.open_box_from);
    items[sku] = { stock: r.stock, ...(price > 0 ? { price, was: was > price ? was : null } : {}), ...(n > 0 && from > 0 ? { open: { n, price: from } } : {}) };
  }
  if (!Object.keys(items).length) throw new Error("No usable rows, so nothing was changed.");
  const when = said && new Date(String(said).trim().replace(/^(\d{4}-\d\d-\d\d) /, "$1T"));
  if (said && isNaN(when)) throw new Error("Can't read the checked time: " + said);
  return { items, bad, when };
}

// Works out the new stock, or says why not. at = the time to use when the numbers don't say their own. live = they were read from the store's system just now.
function update(text, old, { at, live = false, force = false } = {}) {
  const { items, bad, when: said } = parse(text), when = said || at, before = Object.keys(old.items), was = new Date(old.checked || 0);
  // Products missing from the file show as out of stock, so a half-finished export must not get in by accident
  const missing = before.filter(k => !items[k]).length;
  if (missing > before.length / 4 && !force) throw new Error(`${missing} of ${before.length} products are missing, so nothing was changed. Add --force if that is right.`);
  const differs = f => [...new Set([...before, ...Object.keys(items)])].filter(k => f(old.items[k] || {}) !== f(items[k] || {})).length;
  const changed = { stock: differs(t => t.stock), price: differs(t => t.price), open: differs(t => JSON.stringify(t.open)) };
  const same = !changed.stock && !changed.price && !changed.open && !differs(t => t.was);
  if (when > Date.now() + 6e4) throw new Error(`The checked time, ${when.toLocaleString()}, is in the future, so nothing was changed.`);
  // The time customers see only moves when newer numbers really arrive
  if (!force && same && (when <= was || !said && !live)) return { stock: old, isNew: false, bad };
  if (!force && when <= was) throw new Error(`These numbers are from ${when.toLocaleString()}, which isn't newer than the stock already loaded, so nothing was changed.`);
  return { stock: { checked: when.toISOString(), changed, items }, isNew: true, bad };
}

const asScript = s => `// Made by update-stock.js. The page loads this again on every refresh.\n(function (r) { const s = ${JSON.stringify(s).replace(/"(\d{6})":\{/g, '\n"$1":{')}; if (typeof module !== "undefined") module.exports = s; else r.STOCK = s; })(this);\n`;
const load = (file = OUT) => { if (!fs.existsSync(file)) return { checked: null, items: {} }; delete require.cache[require.resolve(file)]; return require(file); };
const save = (s, file = OUT) => { fs.writeFileSync(file + ".tmp", asScript(s)); fs.renameSync(file + ".tmp", file); }; // swapped in one step, so a refresh never reads half a file
const tell = ({ stock: s, bad }) => `${Object.keys(s.items).length} products, updated ${new Date(s.checked).toLocaleString()}. Changed: ${s.changed.stock} stock counts, ${s.changed.price} prices, ${s.changed.open} open box.${bad.length ? ` Skipped ${bad.length} unreadable rows.` : ""}`;
module.exports = { parse, update, asScript, load, save, tell, FILE, OUT };

if (require.main === module) {
  const file = process.argv.slice(2).find(a => a !== "--force") || FILE;
  try {
    const r = update(fs.readFileSync(file, "utf8"), load(), { at: fs.statSync(file).mtime, force: process.argv.includes("--force") });
    if (r.isNew) save(r.stock);
    console.log(r.isNew ? tell(r) : `No new numbers in this file. The update time stays at ${new Date(r.stock.checked).toLocaleString()}.`);
    if (r.bad.length) console.log(r.bad.slice(0, 10).join("\n"));
  } catch (e) { console.error("Not updated. " + e.message); process.exitCode = 1; }
}
