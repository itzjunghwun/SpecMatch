// Which filters each page shows, in order. get() returns the value(s) a product has for that filter.
(function (root) {
  const node = typeof module !== "undefined", E = node ? require("./engine.js") : root.ENGINE, D = node ? require("./data.js") : root.DATA;
  const gb = n => n < 1 ? Math.round(n * 1000) + " GB" : n + " TB";
  const PRICES = [[0, 500, "Under $500"], [500, 1000, "$500 to $999"], [1000, 1500, "$1,000 to $1,499"], [1500, 2000, "$1,500 to $1,999"], [2000, 3000, "$2,000 to $2,999"], [3000, 5000, "$3,000 to $4,999"], [5000, Infinity, "$5,000 and up"]];
  const SCREENS = [[0, 14, '13" and smaller'], [14, 15, '14"'], [15, 16, '15"'], [16, 17, '16"'], [17, 20, '17" and larger'], [20, 26, '24"'], [26, 30, '27"'], [30, Infinity, '32" and larger']];
  // The top range is always open-ended, so a 256 GB or 16 TB computer next year lands in it with no changes here
  const RAM = [[0, 16, "Under 16 GB"], [16, 24, "16 GB"], [24, 48, "24 to 36 GB"], [48, Infinity, "48 GB or more"]];
  const SSD = [[0, 0.5, "256 GB or less"], [0.5, 1, "512 GB"], [1, 2, "1 TB"], [2, Infinity, "2 TB or more"]];
  const VMEM = [[0, 12, "Under 12 GB"], [12, 16, "12 GB"], [16, 24, "16 GB"], [24, Infinity, "24 GB or more"]];
  const ETH = [[0.1, 2, "1 Gbps"], [2, 10, "2.5 to 5 Gbps"], [10, Infinity, "10 Gbps or faster"]];
  const LEVEL = { "Basic": "Web, office and video", "Light": "Photo editing, light games", "Mid-range": "New games, video editing", "High-end": "High detail, 3D work", "Top-end": "4K and heavy 3D" };
  const DISPLAY = { "PROLED XDR": "OLED, touchscreen, 120 Hz", "Liquid Retina XDR": "Mini-LED, 120 Hz", "Liquid Retina": "Standard, MacBook Air and Neo", "4.5K Retina": "iMac", "Retina": "Older MacBook Air" }; // Apple's own screen names
  const bucket = (list, v) => (list.find(([a, b]) => v >= a && v < b) || [])[2];
  const names = list => list.map(x => x[2]);
  // Someone looking only at open box cares about the open box price
  const cost = (s, n) => n.openOnly && s.open ? s.open.price : s.price;
  const F = {
    fit: { label: "Fit for your use", get: (s, r) => r.label, order: n => E.levels(n) },
    aikind: { label: "AI system type", get: s => D.aiKind(s), order: () => Object.keys(D.AI_KINDS), hint: v => D.AI_KINDS[v] },
    game: { label: "Kind of gaming", one: true, hint: v => D.GAMES[v].hint, get: (s, r, n) => n.job === "gaming" && Object.keys(D.GAMES).filter(g => E.rate(s, { ...n, game: g }).fit !== "no"), order: () => Object.keys(D.GAMES) },
    price: { label: "Price", get: (s, r, n) => [bucket(PRICES, cost(s, n)), n.budget && cost(s, n) <= n.budget && "Within my budget"], order: () => ["Within my budget", ...names(PRICES)] },
    screen: { label: "Screen size", get: s => bucket(SCREENS, s.screen), order: () => names(SCREENS) },
    form: { label: "Type", get: s => D.TYPES[s.cat], order: () => Object.values(D.TYPES) },
    touch: { label: "Touchscreen", get: s => s.screen && (s.touch ? "Touchscreen" : "No touchscreen listed"), order: () => ["Touchscreen", "No touchscreen listed"] },
    flip: { label: "Laptop style", get: s => s.flip ? "2-in-1 or tablet" : "Standard laptop", order: () => ["Standard laptop", "2-in-1 or tablet"] },
    res: { label: "Resolution", get: s => s.screen && (s.res ? s.res.replace("4K class", "4K or higher").replace(" class", "").replace("2K", "2K or QHD") : "Not listed"), order: () => ["4K or higher", "3K", "2K or QHD", "Full HD", "HD", "Not listed"] },
    panel: { label: "Panel type", get: s => s.screen && (s.panel || "Not listed"), order: () => ["OLED", "Mini-LED", "IPS", "Not listed"] },
    display: { label: "Display type", get: s => s.display, order: () => [...Object.keys(DISPLAY), "Not listed"], hint: v => DISPLAY[v] },
    hz: { label: "Refresh rate", get: s => [s.hz >= 120 && "120 Hz or higher", s.hz >= 165 && "165 Hz or higher", s.hz >= 240 && "240 Hz or higher", !s.hz && "Not listed"], order: () => ["120 Hz or higher", "165 Hz or higher", "240 Hz or higher", "Not listed"] },
    wifi: { label: "Wi-Fi", get: s => s.wifi ? "Wi-Fi " + s.wifi : "Not listed", sort: (a, b) => newest(b) - newest(a) },
    eth: { label: "Wired network speed", get: s => s.eth ? bucket(ETH, s.eth) : "No port listed", order: () => [...names(ETH).reverse(), "No port listed"] },
    cpu: { label: "Processor", get: s => s.cpuBrand },
    level: { label: "Graphics level", get: s => Object.keys(LEVEL)[E.chip(s).tier], order: () => Object.keys(LEVEL), hint: v => LEVEL[v] },
    gpu: { label: "Graphics chip", get: s => s.gpuGroup, sort: (a, b) => power(b) - power(a) || a.localeCompare(b) },
    vmem: { label: "Graphics memory", get: s => { const k = E.chip(s).kind; return k === "unified" ? "Shared with system memory" : k === "basic" ? "None of its own" : bucket(VMEM, s.vram); }, order: () => [...names(VMEM), "Shared with system memory", "None of its own"] },
    ram: { label: "Memory", get: s => bucket(RAM, s.ram), order: () => names(RAM) },
    ssd: { label: "Storage", get: s => s.ssd ? bucket(SSD, s.ssd) : "Not listed", order: () => [...names(SSD), "Not listed"] },
    qty: { label: "Quantity in stock", get: s => [5, 10, 25].filter(n => parseInt(s.stock) >= n).map(n => `${n} or more`), order: () => ["5 or more", "10 or more", "25 or more"] },
    mac: { label: "Mac model", get: s => s.name.match(/MacBook \w+|iMac|Mac \w+/)?.[0] || "Other Mac", order: () => ["MacBook Neo", "MacBook Air", "MacBook Pro", "iMac", "Mac mini", "Mac Studio"] },
    reader: { label: "Card reader", get: s => s.reader && "Has a card reader" },
    os: { label: "Operating system", get: s => s.os === "Windows" ? ("Windows " + s.edition).trim() : s.os, order: () => ["Windows Home", "Windows Pro", "Windows", "macOS", "Linux", "ChromeOS", "Not listed"] },
    brand: { label: "Brand", get: s => s.brand },
    // A product can be both new and open box. With out of stock switched off, a sold out product with an open box unit counts only as open box.
    cond: { label: "Condition", get: (s, r, n) => [(n.oos !== 0 || E.inStock(s)) && (s.refurb ? "Refurbished" : "New"), s.open && "Open box"], order: () => ["New", "Refurbished", "Open box"], hint: v => ({ "Refurbished": "Pre-owned, restored", "Open box": "Returned or display units" })[v] },
  };
  // Strongest first, worked out from the chip figures, so new graphics chips sort themselves
  const power = g => Math.max(...D.SYSTEMS.filter(s => s.gpuGroup === g).map(s => { const c = E.chip(s); return c.kind === "basic" ? -1 : c.tier * 1e4 + c.bw + (c.vram || 0); }));
  const newest = v => (parseFloat(v.replace("Wi-Fi ", "")) || 0) + (/E$/.test(v) ? 0.5 : 0);
  // Most used first. Fit, price, brand, screen size and memory lead; after that the order follows what
  // 5,042 laptop shoppers asked for: memory, processor, storage, then display quality. Graphics level sits beside them because it decides the use (findyatech.com/laptop-buyer-study, July 2026).
  // Graphics sits higher on Desktops because it is the main thing that separates one tower from another, and on AI because it decides the speed.
  // MAIN comes first, in plain words. The exact specs in MORE follow at the bottom of the same list.
  const MAIN = {
    laptop: ["fit", "game", "price", "cond", "brand", "screen", "ram", "ssd", "level", "cpu", "os", "touch", "flip"],
    desktop: ["fit", "game", "price", "cond", "brand", "form", "screen", "ram", "level", "ssd", "cpu", "os"],
    apple: ["fit", "game", "price", "cond", "mac", "ram", "ssd", "level"],
    applelap: ["fit", "game", "price", "cond", "mac", "screen", "display", "touch", "ram", "ssd", "level"],
    ai: ["fit", "aikind", "price", "cond", "brand", "form", "screen", "ram", "vmem", "level", "ssd", "cpu", "os"],
    ailap: ["fit", "aikind", "price", "cond", "brand", "screen", "ram", "vmem", "level", "ssd", "cpu", "os", "touch", "flip"],
    robot: ["fit", "price", "cond", "brand", "form", "screen", "ram", "vmem", "level", "ssd", "cpu", "os"],
  };
  const MORE = {
    laptop: ["gpu", "res", "panel", "hz", "wifi", "eth", "reader", "qty"], desktop: ["gpu", "touch", "res", "wifi", "eth", "qty"],
    apple: ["gpu", "wifi", "eth", "qty"], applelap: ["gpu", "res", "hz", "wifi", "reader", "qty"], ai: ["gpu", "touch", "res", "wifi", "eth", "qty"],
    ailap: ["gpu", "res", "panel", "hz", "wifi", "eth", "reader", "qty"],
    robot: ["gpu", "wifi", "eth", "qty"],
  };
  const PAGES = Object.fromEntries(Object.keys(MAIN).map(p => [p, [...MAIN[p], ...MORE[p]]]));
  // On pages that mix types, screen filters only appear once a type with a screen is picked
  const relevant = (page, k, picked) => !PAGES[page].includes("form") || !["screen", "touch", "res"].includes(k) || (picked.form || []).some(v => v === "All-in-one" || v === "Laptop") || (picked[k] || []).length > 0;
  const values = (k, s, r, n) => [F[k].get(s, r, n)].flat().filter(Boolean);
  // rows: [{ s, r }]. picked: { key: [values] }. Values in one filter widen the results; separate filters narrow them.
  function index(page, rows, n) { return rows.map(x => ({ ...x, v: Object.fromEntries(PAGES[page].map(k => [k, values(k, x.s, x.r, n)])) })); }
  const matches = (x, picked, skip) => Object.keys(picked).every(k => k === skip || !picked[k].length || (x.v[k] || []).some(v => picked[k].includes(v)));
  function options(page, k, rows, picked, n) {
    const all = {}, now = {};
    for (const x of rows) { const on = x.hit && matches(x, picked, k); for (const v of x.v[k]) { all[v] = (all[v] || 0) + 1; if (on) now[v] = (now[v] || 0) + 1; } }
    const o = F[k].order && F[k].order(n), list = Object.keys(all);
    const at = v => o.indexOf(v) < 0 ? o.length : o.indexOf(v); // a value nobody planned for goes last, never missing
    list.sort(o ? (a, b) => at(a) - at(b) || a.localeCompare(b) : F[k].sort || ((a, b) => all[b] - all[a] || a.localeCompare(b)));
    return list.map(v => ({ v, count: now[v] || 0 }));
  }
  const api = { cost, F, PAGES, relevant, index, matches, options, gb };
  if (typeof module !== "undefined") module.exports = api; else root.FILTERS = api;
})(this);
