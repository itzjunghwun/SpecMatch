// Turns the saved listing text in source/ into catalog.js. Run: node build-catalog.js
// Line format: id|sku|price|was|stock|brand|name|slug|spec;spec;...
const fs = require("fs"), { CHIPS } = require("./chips.js");
const CORES = { "Ryzen 5 220": 6, "Ryzen 7 250": 8, "13450HX": 10, "14650HX": 16, "13620H": 10, "5625U": 6, "PRO 495": 16, "356H": 16, "366H": 16, "285": 24, "9500F": 6, "11500T": 6, "9700T": 8, "9700": 8, "10500": 6, "9500": 6, "H 255": 8, "13100": 4, "8500": 6, "8400": 6, "8400T": 6, "10600": 6, "10600K": 6, "8700": 6, "8700T": 6, "5500": 6, "8700G": 8, "10505": 6, "11400T": 6, "11700": 8, "290HX": 24, "AI 330": 4, "1315U": 6, "1265U": 10, "1165G7": 4, "125H": 14, "235U": 12, "14700HX": 20, "155H": 16, "155U": 12, "8845HS": 8, "7320U": 4, "8540U": 6, "Max+ 392": 12, "9800X3D": 8, "7500X3D": 6, "14400F": 10, "14400": 10, "14400T": 10, "7600X3D": 6, "9850X3D": 8, "265KF": 20, "265": 20, "265F": 20, "265T": 20, "9900X3D": 12, "270K Plus": 24, "7700X": 8, "9950X": 16, "9950X3D": 16, "5600X3D": 6, "13500T": 14, "7640HS": 6, "Max+ 395": 16, "MAX+ 395": 16, "MAX+ 392": 12, "7600X": 6, "10500T": 6, "10700": 8, "10700T": 8, "9960X": 24, "9955HX": 16, "9955HX3D": 16, "8745H": 8, "285HX": 24, "14700F": 20, "14700T": 20, "14700": 20, "235T": 14, "235": 14, "3500U": 4, "6600H": 6, "14500T": 14, "Ryzen 7 170": 8, "8500T": 6, "Ultra 7 355": 8, "12600H": 12, "Ultra 5 325": 8, "9500T": 6, "Ultra 5 225": 10, "7800X3D": 8, "14100": 4, "336H": 12, "8945HX": 16, "285K": 24, "Ryzen 5 150": 6, "N150": 4, "7730U": 8, "226V": 8, "14900F": 24, "13500H": 12, "HX 470": 12, "386H": 16, "210H": 8, "13420H": 8, "Ultra 5 322": 6, "8700F": 8, "12500T": 6, "225H": 14, "5825U": 8, "290HX Plus": 24, "14900HX": 24, "356H": 16, "AI 5 340": 6, "7430U": 6, "12450H": 8, "388H": 16, "358H": 16, "PRO 495": 16, "GB10": 20, "9900X": 12, "256V": 8, "1335U": 10, "8500G": 6, "7520U": 4, "240H": 10, "150U": 10, "E-2434": 4, "8940HX": 16, "275HX": 24, "258V": 8, "255U": 12, "13620H": 10, "7735U": 8, "Ryzen 5 240": 6, "AI 7 350": 8, "PRO 350": 8, "225U": 12, "268V": 8, "Ryzen 7 250": 8, "N4500": 2, "8840HS": 8, "1365U": 10, "255H": 16, "8745HX": 8, "220U": 10, "Ryzen 7 260": 8, "1235U": 10, "1270P": 12, "251HX": 18, "1135G7": 4, "AI 9 365": 10, "1334U": 10, "13650HX": 14, "270H": 14, "285H": 16, "7330U": 4, "120U": 10, "N305": 8, "165U": 12, "135U": 12, "Ultra 5 335": 8, "366H": 16, "265U": 12, "1185G7": 4, "Z2 Extreme": 8, "288V": 8, "Kompanio 540": 8, "AI 7 445": 6, "AI 5 430": 4, "Core 5 320": 6, "8400F": 6, "5600G": 6 };
// Threads, from the chip makers' own spec pages (see README). Every Ryzen here runs two per core. Intel varies, so each model is listed;
// Core Ultra 200 and 300 chips not listed run one per core. Anything uncertain stays blank.
const THREADS = { "13450HX": 16, "14650HX": 24, "1235U": 12, "1265U": 12, "12450H": 12, "12500T": 12, "12600H": 16, "1270P": 16, "13100": 8, "1315U": 8, "1334U": 12, "1335U": 12, "1365U": 12, "13420H": 12, "13500H": 16, "13500T": 20, "13620H": 16, "13650HX": 20, "14100": 8, "14400": 16, "14400F": 16, "14400T": 16, "14500T": 20, "14700": 28, "14700F": 28, "14700T": 28, "14700HX": 28, "14900F": 32, "14900HX": 32,
  "8400": 6, "8400T": 6, "8500": 6, "8500T": 6, "8700": 12, "8700T": 12, "9500": 6, "9500T": 6, "9700": 8, "9700T": 8, "10500": 12, "10500T": 12, "10505": 12, "10600": 12, "10600K": 12, "10700": 16, "10700T": 16, "11400T": 12, "11500T": 12, "11700": 16, "1135G7": 8, "1165G7": 8, "1185G7": 8,
  "125H": 18, "135U": 14, "155H": 22, "155U": 14, "165U": 14, "225U": 14, "235U": 14, "255U": 14, "265U": 14, "120U": 12, "150U": 12, "220U": 12, "210H": 12, "Core 7 240H": 16, "270H": 20, "Core 5 320": 6, "N150": 4, "N305": 8, "N4500": 2, "E-2434": 8 };
const threads = (cpu, cores) => { const k = Object.keys(THREADS).find(k => new RegExp("(^|[ -])" + k + "$").test(cpu)); return k ? THREADS[k] : !cores ? null : /Ryzen/.test(cpu) ? cores * 2 : /Core Ultra [579X]+ (2|3)/.test(cpu) && !/240H/.test(cpu) ? cores : null; };
// Full specs typed in from product pages
const DETAILS = {};
for (const block of fs.readFileSync("source/details.txt", "utf8").split(/\n\s*\n/)) {
  const d = {}; for (const l of block.split("\n")) { const m = l.match(/^([a-z ]+): (.+)$/); if (m) d[m[1]] = m[2].trim(); }
  if (d.sku) { const { sku, ...rest } = d; for (const k of ["ports", "box"]) if (rest[k]) rest[k] = rest[k].split(";").map(t => t.trim()).filter(Boolean); DETAILS[sku] = rest; }
}
const files = fs.readdirSync("source").filter(f => f.endsWith(".txt") && f !== "details.txt").map(f => f.slice(0, -4)).sort(), seen = new Set(), warn = [], out = [];

for (const f of files) for (const line of fs.readFileSync(`source/${f}.txt`, "utf8").split("\n")) {
  const [id, sku, price, was, stock, brand0, rawName, slug0, specText] = line.split("|");
  if (!id || seen.has(id) || !+price) continue; // no price. Out-of-stock items stay in, marked as such
  if (!specText.trim()) { warn.push("no specs, left out: " + rawName); continue; }
  seen.add(id);
  const brand = brand0 || (/^(MacBook|iMac|Mac )/.test(rawName) ? "Apple" : /^Yeston/.test(rawName) ? "Yeston" : /^F7A/.test(rawName) ? "ACEMAGIC" : rawName.split(" ")[0]);
  const slug = slug0 || (brand0 + " " + rawName).toLowerCase().replace(/["'.,;:]/g, "").replace(/[^a-z0-9()]+/g, "-").replace(/^-|-$/g, "");
  const spec = specText.split(";").map(s => s.trim()).filter(Boolean), all = spec.join("; "), p = { id, sku, price: +price, was: +was > +price ? +was : null, stock, brand: brand === "Sapphire Technology" ? "Sapphire" : brand === "IBuyPower" ? "iBUYPOWER" : brand };
  const color = (rawName.match(/ - ([^-]+)$/) || [])[1], find = re => spec.find(s => re.test(s));
  p.refurb = /refurb/i.test(rawName);

  if (f === "robot1") { // Jetson kits: small Arm boards that run NVIDIA's own Linux
    const n = re => +((all.match(re) || [])[1] || 0);
    p.cat = "kit"; p.name = p.brand + " " + rawName; p.cpu = /Neoverse/.test(all) ? "Arm Neoverse-V3AE" : "Arm Cortex-A78AE"; p.cpuBrand = "NVIDIA"; p.cores = n(/(\d+)-Core/); p.arm = true; p.os = "Linux"; p.osName = "Jetson Linux"; p.edition = "";
    p.ram = n(/(\d+)GB LPDDR5/); p.ssd = n(/; (\d+)GB$/) / 1000 || null; p.chip = rawName.replace(" Developer Kit", ""); p.gpu = `${n(/(\d+) CUDA/)}-core Jetson`; p.gpuGroup = "NVIDIA Jetson";
    p.rambw = (CHIPS[p.chip] || {}).bw; p.eth = n(/(\d+)GbE/); p.wifi = ""; p.reader = false; p.lp = true;
    if (!CHIPS[p.chip]) warn.push("chip " + p.chip);
  } else {
    const isLap = f.startsWith("laptop");
    let cpu = find(/^(Intel (Core|N\d|Xeon|Cel)|AMD (Ryzen|AI)|Apple [AM]\d|Snapdragon|NVIDIA (Grace|GB|RTX Spark|RTX N1X)|Intel Arc G3|MediaTek Komp|\d+ core Arm)/) || "";
    if (/^20 core Arm/.test(cpu)) cpu = "NVIDIA GB10";
    cpu = cpu.replace(/ \(?[\d.]+ ?GHz\)?.*/, "").replace(/ \d+- ?Core (CPU|Chip)| Superchip| Platform| \(?\d+-[cC]ore\)?/g, "").replace(/\d+th Gen |\d+th /, "").replace(/^AMD AI/, "AMD Ryzen AI").replace("RTX N1X Spark", "RTX Spark N1X").replace("MAX+", "Max+").replace(/ X[12][PE]\S*| XIP\S*/, "").replace(/(Core i\d) (\d|N)/, "$1-$2");
    const cpuRaw = find(/Core (CPU|Chip)|(Snapdragon|N1X|RTX Spark|Grace).*-[cC]ore/) || "";
    p.cpu = cpu.replace(/^(Intel|AMD) /, "");
    p.cpuBrand = /^Apple/.test(cpu) ? "Apple" : /^Intel/.test(cpu) ? "Intel" : /^AMD/.test(cpu) ? "AMD" : /^Snap/.test(cpu) ? "Qualcomm Snapdragon" : /^NVIDIA/.test(cpu) ? "NVIDIA" : "Other";
    p.cores = +((/^Apple|^Snap|^NVIDIA/.test(cpu) && (cpuRaw.match(/(\d+)- ?[cC]ore/) || [])[1]) || 0) || null;
    if (!p.cores) { const k = Object.keys(CORES).filter(k => new RegExp("(^|[ -])" + k.replace("+", "\\+") + "$").test(cpu)).sort((a, b) => b.length - a.length)[0]; p.cores = k ? CORES[k] : /Grace/.test(cpu) ? 20 : /X2 Elite/.test(cpu) ? 12 : /X2 Plus/.test(cpu) ? 6 : /^Snapdragon X/.test(cpu) ? 8 : null; }
    p.arm = /^(Snap|NVIDIA|MediaTek)/.test(cpu);
    const osS = find(/Windows|macOS|Ubuntu|DGX OS|Chrome ?OS/i) || "";
    p.os = /macOS/.test(osS) || p.brand === "Apple" || p.cpuBrand === "Apple" ? "macOS" : /Ubuntu|DGX/.test(osS) || /Linux/.test(rawName) ? "Linux" : /Chrome/i.test(osS) || /Chromebook/i.test(rawName) ? "ChromeOS" : /Windows/.test(osS + rawName) ? "Windows" : "Not listed";
    p.osName = p.os === "Windows" ? ((osS + " " + rawName).match(/Windows \d+(?: Home| Pro)?/) || ["Windows"])[0] : p.os;
    p.edition = (p.osName.match(/Home|Pro/) || [])[0] || "";
    const ram = spec.find(s => /\d+GB.*(RAM|Memory$|LPDDR|DDR\d)/.test(s) && !/GeForce|Radeon|GDDR/.test(s)) || "";
    p.ram = +(ram.match(/(\d+)GB/) || [])[1] || 0;
    const mt = +(ram.match(/DDR\d\w?-(\d{4,5})/i) || [])[1], one = /N150|N305|N4500/.test(cpu) ? 0.5 : /Threadripper/.test(cpu) ? 2 : 1;
    p.rambw = Math.round((mt ? mt * 16 / 1000 : /DDR4/.test(ram) ? 51 : /LPD+R5/i.test(ram) ? 120 : /Snapdragon/.test(cpu) ? 135 : 85) * one);
    const ssd = spec.map(s => s.match(/^(?:Samsung 9100 PRO )?(\d+)(TB|GB)(?: (?:\(SED\)|UFS|eMMC|M\.2|PCIe|NVMe|SSD|Solid).*)?$/)).find(Boolean);
    p.ssd = ssd ? (ssd[2] === "TB" ? +ssd[1] : +ssd[1] / 1000) : 0;

    const n = rawName.replace(/"/g, '"');
    p.cat = isLap ? "laptop" : /All-in-One|iMac| AIO\b/i.test(n) ? "aio" : /\bmini\b(?!-1U)|NUC|NucBox|Micro\b|Cubi|Halo Developer|DGX Spark|GX10|MS-S1|MS-0|EVO-X|MFF|Tiny|AI Supercomputer/i.test(n) && !/Rackmount/.test(n) || /[^X]\d{4,5}T$/.test(cpu) ? "mini" : "desktop";

    const g = spec.filter(s => /GeForce|Radeon|Graphics|GPU|Adreno|Blackwell|Arc Pro/i.test(s) && !/Motherboard/.test(s))[0] || "", dg = !/-core GPU/i.test(g) && g.match(/(RTX PRO \d{4}|Arc Pro B\d+|RTX \d{4} ?(?:Ti)?|RX \d{4} ?(?:XT)?|AI Pro R9700)/i), gb = +(g.match(/(\d+)GB/) || [])[1];
    if (p.cpuBrand === "Apple") {
      const c = cpu.replace("Apple ", ""), gc = (g.match(/(\d+)-Core GPU/) || [])[1];
      p.chip = c === "M5 Max" ? `M5 Max ${gc === "32" ? 32 : 40}-core` : c; p.gpu = `${c}${gc ? `, ${gc}-core` : ""}`; p.gpuGroup = "Apple " + c;
      p.rambw = (CHIPS[p.chip] || {}).bw; if (c === "M6" && p.ram <= 16) p.rambw = 153;
    } else if (dg) {
      let m = dg[1].replace(/(\d{4}) ?(Ti|XT)/i, "$1 $2").trim(); if (/R9700/.test(m)) m = "Radeon AI PRO R9700";
      const lap = (isLap || p.cat === "mini") ? " Laptop" : "";
      p.chip = [`${m}${lap} ${gb}GB`, m + lap, `${m} ${gb}GB`, m].find(k => CHIPS[k]) || `?${m}${lap} ${gb}GB`; p.vram = gb || (CHIPS[p.chip] || {}).vram; p.gpu = m; p.gpuGroup = m;
      if (!CHIPS[p.chip] && m === "RTX 5060 Ti") { p.chip = "RTX 5060 Ti 8GB"; p.vram = 8; p.vguess = true; } // sold with 8 or 16 GB and the listing doesn't say: assume the smaller
    } else if (/Ryzen AI Max/.test(cpu)) { p.chip = cpu.replace("AMD ", ""); p.gpu = g.replace(/\s+/g, " ").replace("AMD ", "").replace(" Graphics", ""); p.gpuGroup = "Ryzen AI Max (shared memory)"; }
    else if (/^NVIDIA/.test(cpu)) { p.chip = /GB10/.test(cpu) ? "NVIDIA GB10" : "NVIDIA RTX Spark"; p.gpu = p.chip; p.gpuGroup = "NVIDIA Spark (shared memory)"; }
    else { p.chip = /B390|Arc|[78]90M|880M|780M|Z2/.test(g + cpu) ? "Better built-in graphics" : "Basic graphics"; p.gpu = g.replace(/^(Intel|AMD|Qualcomm) /, m => m).replace(/ Graphics$| GPU$/, "").replace("Aderno", "Adreno") || "Built-in graphics"; p.gpu = p.gpu.replace(/^.*(Qualcomm Adreno).*$/, "$1").replace(/^Intel$/, "Intel graphics").replace(/^Integrated$/, "Built-in graphics"); p.gpuGroup = "Built-in graphics"; }
    if (!CHIPS[p.chip]) warn.push("chip " + p.chip + ": " + rawName + " / " + g);

    const net = spec.filter(s => /LAN|Network|Ethernet|10G SP|^10GbE/i.test(s)).join(" ");
    p.eth = net ? Math.max(0, ...[...net.matchAll(/([\d.]+) ?GbE/g)].map(m => +m[1]), /10G SP/.test(net) ? 10 : 0, /E3100/.test(net) ? 2.5 : 0, /E2600|10\/100|Gigabit/.test(net) ? 1 : 0) : 0;
    const w = spec.filter(s => /wi-?fi|802\.11|wireless/i.test(s) && !/Motherboard/.test(s)).join(" ");
    p.wifi = /wi-?fi 7|802\.11be/i.test(w) ? "7" : /6E/.test(w) ? "6E" : /wi-?fi 6|802\.11ax/i.test(w) ? "6" : /wi-?fi 5|11ac/i.test(w) ? "5" : "";

    const d = find(/display/i) || spec.find(s => /^\d\d(\.\d+)?"/.test(s)) || "", scr = isLap || p.cat === "aio";
    if (scr) {
      const size = +(d.match(/^([\d.]+)"/) || [])[1] || +((n.match(/(\d\d(?:\.\d)?)"/g) || []).pop() || "").replace('"', "");
      const t = d + " " + n;
      Object.assign(p, { screen: size || 0, touch: /touch|PixelSense/i.test(d) || /2-in-1|touch/i.test(n), hz: +(t.match(/(\d{2,3})Hz/) || [])[1] || 0, oled: /OLED/i.test(t), panel: /OLED/i.test(t) ? "OLED" : /Retina XDR/.test(d) ? "Mini-LED" : /IPS|Retina/i.test(d) ? "IPS" : "", flip: /2-in-1|360|Surface Pro|Yoga .*2/i.test(n),
        res: /4K|4\.5K|UHD\b|UHD\+/.test(t) ? "4K class" : /3(\.\d)?K|2\.8K/.test(t) ? "3K class" : /2(\.5)?K|QHD|WQXGA|Retina|XDR/.test(t) ? "2K class" : /FHD|Full HD|WUXGA/.test(t) ? "Full HD" : /\bHD\b/.test(t) ? "HD" : "" });
      // Apple listings give the screen's marketing name only. Every Liquid Retina XDR MacBook Pro is 3K class with a 120 Hz refresh rate; the 15" Air is 2880 pixels wide.
      if (/Retina XDR/.test(d)) { p.res = "3K class"; p.hz = 120; } else if (/MacBook Air/.test(n) && size > 15) p.res = "3K class";
      // PROLED XDR is Apple's tandem OLED: touch, 120 Hz and 3K class (apple.com/macbook-pro/proled-xdr-display/specs)
      if (/PROLED/.test(d + n)) Object.assign(p, { res: "3K class", hz: 120, touch: true, oled: true, panel: "OLED" });
      if (brand === "Apple") p.display = /PROLED/.test(d + n) ? "PROLED XDR" : /Liquid Retina XDR/.test(d) ? "Liquid Retina XDR" : /Liquid Retina/.test(d) ? "Liquid Retina" : /4\.5K/.test(d) ? "4.5K Retina" : /Retina/.test(d) ? "Retina" : "Not listed";
      if (!p.screen) warn.push("no screen: " + rawName);
    }
    if (/LPDDR/.test(all)) p.lp = true; // this kind of memory normally can't be swapped or added to
    if (!p.ssd) p.ssd = null; // not stated in the listing
    if (!p.ram || !p.cpu || !p.ssd) warn.push(`ram ${p.ram} cpu ${p.cpu} ssd ${p.ssd}: ${rawName} / ${all}`);
    p.reader = /SD|Card Reader/.test(all.replace(/SSD/g, ""));

    let nm = n.replace("Surface Laptop", "Surface Lap~").replace(/\(Refurbished\) ?-.*$/, "").replace(/ ?- [^-]+$/, "").replace(/\d+(\.\d+)?" ?/g, "").replace(/ ?(Platinum Collection|\((?:Certified |Factory )?Refurbished\)?|Full System|All-in-One Desktop Computer|(Gaming )?Laptop Computer|Gaming Laptop|Laptop|Desktop Computer|Gaming PC|Copilot\+ PC|Next Gen AI|Linux OS|WUXGA|WQXGA|FHD\+?|2K|3K up to 120Hz OLED|300Hz|240Hz|2-in-1|Computer)(?= |$)/g, "");
    if (brand === "Apple") nm = nm.replace("with PROLED XDR Display", "PROLED XDR").replace(/ ?\b[MZ][A-Z0-9]{4,8}(LL\/A)?(?= |$)/g, "") + (/MacBook|iMac/.test(nm) && p.screen ? ` ${Math.floor(p.screen)}"` : "");
    p.name = (nm.startsWith(brand) ? nm : p.brand + " " + nm).replace("Surface Lap~", "Surface Laptop").replace(/\s+/g, " ").trim();
  }
  const memText = spec.filter(s => !/GeForce|Radeon|GDDR|RTX|Arc Pro/.test(s)).join(";").match(/\b(LP)?DDR(\d)(x)?(?:-(\d{4,5}))?/i);
  if (memText) { p.ramType = `${memText[1] ? "LP" : ""}DDR${memText[2]}${memText[3] ? "X" : ""}`; p.ramSpeed = +memText[4] || null; } else if (/Unified Memory/.test(all)) p.ramType = "Unified";
  p.threads = threads(p.cpu, p.cores); if (DETAILS[sku]) { p.more = DETAILS[sku]; delete DETAILS[sku]; if (p.more.threads) { if (p.threads && p.threads !== +p.more.threads) warn.push("threads differ: " + rawName); p.threads = +p.more.threads; } }
  if (color) p.color = color.trim();
  p.slug = slug; out.push(p);
}

// Same machine, same price, different color: one row with a list of colors
const groups = new Map();
for (const p of out) {
  const { id, sku, stock, slug, color, ...rest } = p, key = color ? JSON.stringify(rest) : id;
  if (groups.has(key)) groups.get(key).push(p); else groups.set(key, [p]);
}
const final = [...groups.values()].map(g => { g.sort((a, b) => parseInt(b.stock) - parseInt(a.stock)); const p = g[0]; if (g.length > 1) p.others = g.slice(1).map(({ id, sku, stock, slug, color }) => ({ id, sku, stock, slug, color })); return p; });
fs.writeFileSync("catalog.js", `// Generated by build-catalog.js. Do not edit by hand.\n(function (r) { const c = [\n${final.map(p => JSON.stringify(p)).join(",\n")}\n]; if (typeof module !== "undefined") module.exports = c; else r.CATALOG = c; })(this);\n`);
for (const k in DETAILS) warn.push("details.txt has a SKU that is not in the listings: " + k);
const by = {}; final.forEach(p => by[p.cat] = (by[p.cat] || 0) + 1);
console.log(out.length, "products,", final.length, "rows", by); if (warn.length) console.log("CHECK:\n" + warn.join("\n"));
