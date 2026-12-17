(function () {
  const D = window.DATA, E = window.ENGINE, X = window.FILTERS, $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const bySku = k => D.SYSTEMS.find(s => s.sku === k || s.others.some(o => o.sku === k));
  const DEFAULT = { view: "find", page: "desktop", job: "everyday", want: "any", model: "gpt-oss-20b", soft: "any", task: "kit", customB: "30", quality: "q4", context: 32768, pace: "chat", users: 1, budget: 0, a: "", b: "", c: "", d: "", q: "", sort: "match", show: 25, oos: 1, at: 1, f: "" };
  // S.f is kept as text in the address and as picked = { filter: [values] } here
  let S = { ...DEFAULT }, listY = 0, picked = {};
  const open = {}, long = new Set(); // which filter groups are open, and which lists are fully shown

  // Up to four products to compare, kept in order with no gaps and no repeats
  const SLOTS = ["a", "b", "c", "d"], MAX = SLOTS.length;
  const ids = () => SLOTS.map(k => S[k]).filter(Boolean), chosen = () => ids().map(bySku);
  function setIds(l) { l = [...new Set(l.filter(Boolean))]; SLOTS.forEach((k, i) => S[k] = l[i] || ""); }

  // The address bar holds the whole comparison, so a link can be shared or bookmarked
  function read() {
    const p = new URLSearchParams(location.hash.slice(1)); S = { ...DEFAULT };
    for (const [k, v] of p) if (k in DEFAULT) S[k] = typeof DEFAULT[k] === "number" ? Math.max(0, +v || 0) : v;
    if (S.job === "ai") S.page = "ai"; // links made before AI had its own page
    if (S.page === "ai" && /(^|~)form:Laptop(~|$)/.test(S.f)) S.page = "ailap"; // and before AI laptops had theirs
    if (!Object.hasOwn(D.JOBS, S.job)) S.job = "everyday";
    if (S.model !== "custom" && !D.MODELS.some(m => m.id === S.model) && !Object.hasOwn(D.MAKE, S.model)) S.model = DEFAULT.model;
    if (!Object.hasOwn(D.WANTS, S.want)) S.want = "any";
    if (!Object.hasOwn(D.SOFTWARE, S.soft)) S.soft = "any";
    if (!Object.hasOwn(D.ROBOT, S.task)) S.task = "kit";
    if (!Object.hasOwn(D.PACE, S.pace)) S.pace = "chat";
    if (!Object.hasOwn(D.QUALITY, S.quality)) S.quality = "q4";
    if (!D.USERS.some(u => u[0] === S.users)) S.users = 1;
    if (!D.CONTEXTS.some(c => c[0] === S.context)) S.context = 32768;
    if (!["find", "compare"].includes(S.view)) S.view = "find";
    if (S.page === "apple" && /mac:[^~]*MacBook/.test(S.f)) S.page = "applelap"; // and before Mac laptops did
    if (S.page === "mini") { S.page = "desktop"; S.f = ["form:Mini PC", S.f].filter(Boolean).join("~"); } // links made when mini PCs had their own page
    if (!Object.hasOwn(D.PAGES, S.page)) S.page = "desktop";
    if (![25, 50, 100].includes(S.show)) S.show = 25;
    S.oos = S.oos && !/(^|~)avail:In stock(~|$)/.test(S.f) ? 1 : 0; // out of stock was a filter before it was a button
    picked = {}; S.f.split("~").forEach(t => { const [k, v] = t.split(":"); if (v && X.PAGES[S.page].includes(k)) picked[k] = v.split("|"); });
    if (/(^|~)deal:[^~]*Open box available/.test(S.f)) picked.cond = [...new Set([...(picked.cond || []), "Open box"])]; // open box was once under a Deals filter
    // Links made before Apple had its own page, or with choices that have since been renamed
    if ((S.page === "desktop" || S.page === "laptop") && picked.brand?.join() === "Apple") { S.page = S.page === "laptop" ? "applelap" : "apple"; delete picked.brand; }
    for (const k in picked) { const o = X.F[k].order && k !== "fit" && X.F[k].order(S), l = o ? picked[k].filter(v => o.includes(v)) : picked[k]; if (l.length && X.PAGES[S.page].includes(k)) picked[k] = l; else delete picked[k]; }
    if (picked.game && (S.job !== "gaming" || !Object.hasOwn(D.GAMES, picked.game[0]))) delete picked.game;
    setIds(SLOTS.map(k => bySku(S[k])?.sku));
  }
  const hash = o => {
    const p = new URLSearchParams(), v = { ...S, ...o };
    for (const k in DEFAULT) if (String(v[k]) !== String(DEFAULT[k])) p.set(k, v[k]);
    return "#" + p;
  };
  function write(push) {
    S.f = Object.entries(picked).filter(([, v]) => v.length).map(([k, v]) => k + ":" + v.join("|")).join("~");
    const h = hash(); if (h !== (location.hash || "#")) history[push ? "pushState" : "replaceState"](null, "", h === "#" ? location.pathname + location.search : h);
  }
  const isRobot = () => !!D.PAGES[S.page].robot, onAI = () => !!D.PAGES[S.page].ai && !isRobot();
  const isMake = () => onAI() && Object.hasOwn(D.MAKE, S.model), isAI = () => onAI() && !isMake(); // isAI: rating chat models. isMake: pictures, video and speech
  const openOnly = () => S.view === "find" && picked.cond?.join() === "Open box"; // then prices, sorting and budget use the open box price
  const N = () => ({ ...S, job: isAI() ? "ai" : isRobot() ? "robot" : isMake() ? "make" : S.job, game: picked.game && picked.game[0], openOnly: openOnly() }); // what the engine needs to know
  const lower = t => t.replace(/^(?!Mac |Wi-Fi)[A-Z](?=[a-z])/, c => c.toLowerCase()), pageName = () => D.PAGES[S.page].noun;
  const opts = (list, sel) => list.map(([v, t]) => `<option value="${esc(v)}"${String(v) === String(sel) ? " selected" : ""}>${esc(t)}</option>`).join("");

  function fillForm() {
    $("job").innerHTML = opts(Object.entries(D.JOBS).map(([k, j]) => [k, j.name]), S.job);
    $("game").innerHTML = opts([["", "Any"], ...Object.keys(D.GAMES).map(g => [g, g])], picked.game ? picked.game[0] : "");
    $("show").innerHTML = opts([25, 50, 100].map(v => [v, "Show " + v]), S.show);
    $("task").innerHTML = opts(Object.entries(D.ROBOT).map(([k, j]) => [k, j.name]), S.task);
    $("want").innerHTML = opts(Object.entries(D.WANTS).map(([k, w]) => [k, w.name]), S.want);
    $("soft").innerHTML = opts(Object.entries(D.SOFTWARE), S.soft);
    // The models that suit what they want to do. Pictures, video and speech have their own.
    const want = D.WANTS[S.want], made = Object.entries(D.MAKE).filter(([, m]) => m.use === want.use), fits = m => !want.use || m.uses.includes(want.use) && (!want.long || m.max >= 65536);
    if (want.use && (made.length ? !made.some(([k]) => k === S.model) : S.model !== "custom" && !D.MODELS.some(m => m.id === S.model && fits(m)))) S.model = want.start;
    if (!want.use && Object.hasOwn(D.MAKE, S.model)) S.want = $("want").value = D.MAKE[S.model].use; // a shared link with only the model in it
    const groups = [["Small, under 8 GB", 0, 8], ["Medium, 8 to 25 GB", 8, 25], ["Large, over 25 GB", 25, Infinity]], list = made.length ? made : Object.entries(D.MAKE).filter(([, m]) => m.use === D.WANTS[S.want].use);
    $("model").innerHTML = list.length ? opts(list.map(([k, m]) => [k, m.name]), S.model) : groups.map(([t, lo, hi]) => [t, D.MODELS.filter(m => fits(m) && m.size.q4 >= lo && m.size.q4 < hi)]).filter(g => g[1].length).map(([t, l]) => `<optgroup label="${t}">${opts(l.map(m => [m.id, m.name]), S.model)}</optgroup>`).join("") + opts([["custom", "Another model"]], S.model);
    $("pace").innerHTML = opts(Object.entries(D.PACE).map(([k, p]) => [k, p.label]), S.pace);
    $("context").innerHTML = opts(D.CONTEXTS, S.context); $("users").innerHTML = opts(D.USERS, S.users);
    const sizes = E.getModel(S).size; if (!sizes[S.quality]) S.quality = "q4";
    $("quality").innerHTML = opts(Object.entries(D.QUALITY).filter(([k]) => sizes[k]), S.quality);
    document.querySelectorAll(".ai").forEach(x => x.hidden = !(x.classList.contains("llm") ? isAI() : onAI())); document.querySelector(".robot").hidden = !isRobot(); document.querySelector(".use").hidden = !!D.PAGES[S.page].ai; if (S.model !== "custom") $("custom-field").hidden = true;
    $("customB").value = S.customB; if (document.activeElement !== $("budget")) $("budget").value = S.budget || "";
  }

  const shows = s => S.oos || E.inStock(s) || !!s.open; // an open box unit can be bought even when new ones are gone
  const stock = s => E.inStock(s) ? s.stock + " in stock" : s.open ? `${s.refurb ? "Refurbished" : "New"}: out of stock` : "Out of stock";
  const openLink = s => `<a class="open" href="${s.open.url}" target="_blank" rel="noopener">${s.open.n} open box from ${E.money(s.open.price)}<span class="vh">, ${esc(s.name)}</span>${out}</a>`;
  const rated = s => E.rate(s, N());
  const tone = r => r.tone;
  const speed = r => r.fit === "no" ? "" : `~${E.round(r.tps)} tokens/s`;
  const gfx = s => s.vguess ? `${s.gpu}, memory not listed` : s.vram ? `${s.gpu}, ${s.vram} GB` : E.chip(s).kind === "unified" ? `${s.gpu}, shared memory` : s.gpu;
  const res = s => ({ "4K class": "4K", "3K class": "3K", "2K class": "2K" })[s.res] || s.res;
  const net = s => [s.wifi && "Wi-Fi " + s.wifi, s.eth && s.eth + " Gbps wired"].filter(Boolean).join(", ") || "Not listed";
  const screen = s => [`${s.screen}"`, [s.display === "4.5K Retina" ? "" : res(s), s.display && s.display !== "Not listed" ? s.display : s.panel].filter(Boolean).join(" "), s.hz && s.hz + " Hz", s.touch && "touch"].filter(Boolean).join(", ");
  const out = `<svg class="out" viewBox="0 0 12 12" width="11" height="11" aria-hidden="true"><path d="M4 2H2v8h8V8M6.5 1.5h4v4M10.5 1.5 5.5 6.5" fill="none" stroke="currentColor" stroke-width="1.4"/></svg><span class="vh"> (opens the maker's site in a new tab)</span>`;
  const ram = s => `${s.ram} GB${s.ramType ? " " + (s.ramType === "Unified" ? "unified" : s.ramType) : ""}`;
  const ramType = s => s.ramType === "Unified" ? "Unified, shared with graphics" : s.ramType ? s.ramType + (s.ramSpeed ? `, ${s.ramSpeed} MT/s` : "") : "Not listed";
  const bullets = l => `<ul>${l.map(t => `<li>${esc(t)}</li>`).join("")}</ul>`;
  const onPage = (s, what) => `<a href="${s.url}" target="_blank" rel="noopener">See product page<span class="vh"> for ${what} of ${esc(s.name)}</span>${out}</a>`;
  // Only products typed into source/details.txt have these
  const EXTRA = [["Max memory", "memory max"], ["Memory slots", "memory slots"], ["SSD type", "storage type"], ["Camera", "camera"], ["Brightness", "brightness"], ["Bluetooth", "bluetooth"], ["Keyboard", "keyboard"], ["Power", "power"], ["Battery", "battery"], ["Battery life", "battery life"], ["Weight", "weight"], ["Size", "size"], ["Warranty", "warranty"]];
  const specs = s => [["Processor", s.cpu], ["Memory", ram(s)], ["Storage", s.ssd ? X.gb(s.ssd) : "Not listed"], ["Graphics", s.vram ? gfx(s) : s.gpu], ["System", s.osName], ...(s.screen ? [["Screen", screen(s)]] : [])];
  const dl = (list, c = "") => `<dl class="${c}">${list.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>`;
  // A simple drawing of the kind of computer. Product photos belong to their makers, so none are copied.
  const ICONS = { laptop: "M14 22h52v32H14zM6 58h68l-4 6H10z", desktop: "M26 8h28v64H26zM32 18h16M32 26h16M40 58a4 4 0 1 0 0 1", mini: "M12 30h56v22H12zM20 42h8M56 42h4", aio: "M8 10h64v42H8zM34 52h12l4 14H30z", kit: "M14 18h52v44H14zM24 28h12v12H24zM44 28h12M44 36h12M24 50h32" };
  const photo = s => `<svg class="ico" viewBox="0 0 80 80" width="84" height="84" aria-hidden="true"><path d="${ICONS[s.cat] || ICONS.desktop}" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/></svg>`;

  // Everything past the main specs waits here, so the list stays easy to read
  function more(s, r) {
    const id = "i-" + s.sku, c = E.chip(s), none = "Not listed";
    const all = [["Processor", s.cpu + (s.cores ? `, ${s.cores} cores` : "")], ["CPU threads", s.threads || none], ["Memory", `${s.ram} GB${c.kind === "unified" ? ", shared with graphics" : ""}`], ["Memory type", s.ramType === "Unified" ? "Unified" : ramType(s)], ["Storage", s.ssd ? X.gb(s.ssd) : none], ["Graphics", s.vram ? gfx(s) : s.gpu], ["System", s.osName],
      ...(s.screen ? [["Screen", [`${s.screen}"`, s.display, res(s)].filter(Boolean).join(", ")], ["Panel", s.panel || none], ["Refresh", s.hz ? s.hz + " Hz" : none], ["Touch", s.touch ? "Yes" : none]] : []),
      ["Wi-Fi", s.wifi ? "Wi-Fi " + s.wifi : none], ["Wired", s.eth ? s.eth + " Gbps" : "No port listed"], ...(s.cat === "laptop" ? [["Card slot", s.reader ? "Yes" : none]] : []), ...(D.included(s) ? [["In the box", D.included(s)]] : []), ["Condition", s.refurb ? "Refurbished" : "New"], ...(s.more ? EXTRA.filter(([, k]) => s.more[k]).map(([t, k]) => [t, s.more[k]]) : [])];
    return `<details class="info" data-g="${id}"${open[id] ? " open" : ""}><summary id="g-${id}"><span class="shut">Show specs and rating</span><span class="opened">Hide specs and rating</span><span class="vh"> for ${esc(s.name)}</span></summary><div class="extra"><div><h3>Why it is rated ${esc(r.label)}</h3>${dl(r.parts)}</div>${s.more ? `<div><h3>Ports and connections</h3>${bullets(s.more.ports)}</div><div><h3>What's included</h3>${bullets(s.more.box)}</div>` : `<div><h3>Ports and what's included</h3><p>${onPage(s, "ports and box contents")}</p></div>`}${s.open ? `<div><h3>Open box</h3><p>A return, demo or store display, sold for less. It may be missing the box or accessories. The product page shows each unit's condition and warranty.</p><button class="link" data-act="openbox">What open box means</button></div>` : ""}${s.others.length ? `<div><h3>Colors</h3><p>${esc(s.color)}. Also in ${s.others.map(o => `<a href="${o.url}" target="_blank" rel="noopener">${esc(o.color)}</a>${parseInt(o.stock) ? "" : " (out of stock)"}`).join(", ")}</p></div>` : ""}<div class="wide"><h3>All specs</h3>${dl(all)}</div></div></details>`;
  }

  function renderNav() {
    const link = (k, c = "", text = D.PAGES[k].name, on = S.page === k) => `<a id="nav-${k}" class="${c}" href="${esc(hash({ page: k, view: "find", at: 1, f: picked.game ? "game:" + picked.game[0] : "", q: "", sort: S.page === k ? S.sort : "match" }))}"${on ? ` aria-current="${S.view === "find" ? "page" : "true"}"` : ""}>${text}</a>`;
    // Apple and AI each split into desktops and laptops. Coming from a laptop page opens the laptop half.
    const here = D.PAGES[S.page], lap = here.cats.join() === "laptop", size = k => D.SYSTEMS.filter(s => D.onPage(k, s) && shows(s)).length;
    $("nav").innerHTML = link("desktop") + link("laptop") + link(lap ? "applelap" : "apple", "", "Apple", !!here.apple) + link(lap ? "ailap" : "ai", "", "AI<span class=\"long\">&nbsp;computers</span>", !!here.ai);
    const tabs = here.ai ? ["ai", "ailap", "robot"] : here.apple ? ["apple", "applelap"] : [];
    $("tabs").hidden = !tabs.length; $("tabs").setAttribute("aria-label", here.ai ? "AI computers" : "Apple");
    $("tabs").innerHTML = tabs.map(k => link(k, "", `${D.PAGES[k].name} <small>${size(k)}</small>`).replace(`id="nav-${k}"`, `id="tab-${k}"`)).join("");
  }
  const find = s => [s.name, s.cpu, s.gpu, s.sku, s.osName, D.TYPES[s.cat], s.color, ...s.others.flatMap(o => [o.sku, o.color]), s.ram + "gb", s.ramType, s.vram && s.vram + "gb", s.touch && "touchscreen", s.oled && "oled", s.display, D.included(s) && "keyboard mouse"].join(" ").toLowerCase();
  const terms = () => S.q.toLowerCase().split(/\s+/).filter(Boolean), hits = s => { const t = find(s); return terms().every(w => t.includes(w)); };
  // The search box looks in the page you're on. When nothing is there, point to the pages that have it.
  function elsewhere() {
    const l = S.q ? ["desktop", "laptop", "apple", "applelap"].filter(k => k !== S.page).map(k => [k, D.SYSTEMS.filter(s => D.onPage(k, s) && shows(s) && hits(s)).length]).filter(x => x[1]) : [];
    return l.length ? `<p>Found on other pages: ${l.map(([k, n]) => `<a href="${esc(hash({ page: k, view: "find", at: 1, f: "", sort: "match" }))}">${D.PAGES[k].name} (${n})</a>`).join(", ")}</p>` : "";
  }
  function renderFind() {
    const ai = isAI(), n = N(), w = ai && E.need(S), m = E.getModel(S), j = !ai && E.getJob(n), job = ai ? m.name : E.jobName(n), name = pageName();
    const all = X.index(S.page, D.SYSTEMS.filter(s => D.onPage(S.page, s) && shows(s)).map(s => ({ s, r: rated(s) })), n);
    $("oos").setAttribute("aria-checked", !!S.oos);
    for (const x of all) x.hit = hits(x.s);
    const good = all.filter(x => x.r.rank === 0), cost = s => X.cost(s, n), inB = good.filter(x => !S.budget || cost(x.s) <= S.budget);
    const P = D.PAGES[S.page]; $("find-title").textContent = P.ai ? "AI computers" : P.apple ? "Apple" : P.name; // the buttons beside it say which kind
    const gb = t => X.gb(t).replace("0.512 TB", "512 GB"), facts = l => l.filter(Boolean).map(([n, t]) => `<b>${esc(n)}</b> ${esc(t)}`).join(", ");
    const needs = ai ? `It needs about <b>${w.total.toFixed(0)} GB</b> of memory and <b>${Math.round(E.goal(S) * 0.75)} words</b> a second${S.users > 1 ? " for everyone together" : ""}.`
      : isRobot() || isMake() ? esc(j.why)
      : `<b>Recommended${S.job === "gaming" && !n.game ? ` for ${esc(lower(E.GAME))}` : ""}:</b> ${facts([[j.cores[1], "processor cores"], [j.ram[1] + " GB", "memory"], [gb(j.ssd[1]), "storage"], j.tier[1] && [["", "light", "mid-range", "high-end"][j.tier[1]], `graphics${j.vram ? ` with ${j.vram[1]} GB of video memory` : ""}`], j.pro && ["Windows Pro or macOS", ""], j.os && [[].concat(j.os).join(" or "), `because ${j.osWhy}`]])}`.trim() + ".";
    $("find-note").innerHTML = (ai ? `<p><b>If you only use ChatGPT or Copilot in a browser, any computer works.</b> These ratings are for running AI on the computer itself.</p>` : "") + `<p><b>${inB.length} of ${all.length}</b> ${inB.length === 1 ? "is" : "are"} a good or excellent match for <b>${esc(job)}</b>${S.budget ? " within " + E.money(S.budget) : ""}. ${needs} <button class="link" data-act="how">How ratings work</button></p>`;
    showTimes();
        $("sort-speed").textContent = ai ? "Fastest for this model" : "Strongest graphics"; $("sort").value = S.sort;

    const focus = document.activeElement && document.activeElement.id;
    const group = k => {
      const o = X.options(S.page, k, all, picked, n), on = picked[k] || [], id = S.page + "-" + k;
      if (!X.relevant(S.page, k, picked) || o.length < (k === "fit" ? 1 : 2) && !on.length) return "";
      const isOpen = open[id] ?? true, one = X.F[k].one, big = o.length > 12, show = big && !long.has(id) ? o.filter((x, i) => i < 10 || on.includes(x.v)) : o;
      return `<details data-g="${id}"${isOpen ? " open" : ""}><summary id="g-${id}"><span>${X.F[k].label}</span>${on.length ? `<small aria-label="${on.length} selected">${on.length}</small>` : ""}</summary><div role="group" aria-label="${X.F[k].label}">${on.length && !one ? `<button class="link" data-clear="${k}" id="clear-${k}">Clear ${esc(lower(X.F[k].label))}</button>` : ""}${one ? `<label class="opt"><input type="radio" name="one-${k}" id="f-${k}-any" data-f="${k}" value=""${on.length ? "" : " checked"}><span>Any</span></label>` : ""}${show.map(({ v, count }) => { const c = on.includes(v), dead = !count && !c; return `<label class="opt${dead ? " none" : ""}"><input type="${one ? "radio" : "checkbox"}"${one ? ` name="one-${k}"` : ""} id="f-${k}-${esc(v)}" data-f="${k}" value="${esc(v)}"${c ? " checked" : ""}${dead ? " disabled" : ""}><span>${esc(v)}${X.F[k].hint && X.F[k].hint(v) ? `<em>${esc(X.F[k].hint(v))}</em>` : ""}</span><small>${count}</small></label>`; }).join("")}${big ? `<button class="link" data-long="${id}" id="long-${id}" aria-expanded="${long.has(id)}">${long.has(id) ? "Show fewer" : `Show all ${o.length}`}</button>` : ""}</div></details>`;
    };
    const list1 = X.PAGES[S.page], cut = ai ? list1.indexOf("cond") + 1 : list1.length; // the AI settings sit between the everyday filters and the specs
    $("facets").innerHTML = list1.slice(0, cut).map(group).join(""); $("facets-more").innerHTML = list1.slice(cut).map(group).join("");
    const chips = [...Object.entries(picked).flatMap(([k, v]) => v.map(t => [k, t, ["fit", "eth", "level", "qty"].includes(k) || /^Not listed/.test(t) ? `${X.F[k].label}: ${t}` : k === "ram" ? t + " memory" : k === "ssd" ? t + " storage" : t])), ...(S.q ? [["q", "", `"${S.q}"`]] : [])];
    $("applied").innerHTML = chips.map(([k, v, t]) => `<button class="chip" data-un="${k}" data-v="${esc(v)}" aria-label="Remove filter ${esc(t)}">${esc(t)}<svg viewBox="0 0 10 10" width="8" height="8" aria-hidden="true"><path d="M1 1l8 8M9 1 1 9" stroke="currentColor" stroke-width="1.6"/></svg></button>`).join("") + (chips.length > 1 ? `<button class="link" data-act="clear">Clear all</button>` : "");
    $("clear-all").hidden = !chips.length; $("open-filters").textContent = chips.length ? `Filters (${chips.length})` : "Filters";

    const over = x => S.budget && cost(x.s) > S.budget ? 1 : 0;
    const saved = s => n.openOnly ? s.price - cost(s) : (s.was || s.price) - s.price;
    const sorts = { match: (x, y) => (x.r.level + over(x) * 2.5) - (y.r.level + over(y) * 2.5) || (n.openOnly ? 0 : E.have(y.s) - E.have(x.s)) || cost(x.s) - cost(y.s), price: (x, y) => cost(x.s) - cost(y.s), "price-desc": (x, y) => cost(y.s) - cost(x.s), speed: (x, y) => (ai ? y.r.tps - x.r.tps : x.r.level - y.r.level || E.chip(y.s).tier - E.chip(x.s).tier) || cost(x.s) - cost(y.s), ram: (x, y) => y.s.ram - x.s.ram || cost(x.s) - cost(y.s), save: (x, y) => saved(y.s) - saved(x.s) };
    const list = all.filter(x => x.hit && X.matches(x, picked)).sort(sorts[S.sort] || sorts.match);
    const pages = Math.max(1, Math.ceil(list.length / S.show)); S.at = Math.min(pages, Math.max(1, Math.round(S.at)));
    const from = (S.at - 1) * S.show, shown = list.slice(from, from + S.show);
    $("count").innerHTML = pages > 1 ? `<span class="range">${from + 1} to ${from + shown.length} of </span>${list.length} products` : `${list.length} ${list.length === 1 ? "product" : "products"}`;
    $("pager").innerHTML = pager(pages); $("pager-top").innerHTML = pages > 1 ? `${step(S.at - 1, "prev", "Previous page", S.at < 2)}<span>${S.at} of ${pages}</span>${step(S.at + 1, "next", "Next page", S.at >= pages)}` : "";
    $("show-results").textContent = `Show ${list.length} ${list.length === 1 ? "product" : "products"}`;
    $("results").innerHTML = list.length ? `<table class="list"><caption class="vh">${esc(name)} at ${D.STORE.name}</caption><thead><tr><th colspan="2">Select up to ${MAX}</th><th>Product and rating</th><th>Price</th></tr></thead><tbody>${shown.map(({ s, r }) => {
      const on = ids().includes(s.sku), tags = [s.refurb && `<b class="refurb">Refurbished</b>`, s.cat !== "laptop" && D.TYPES[s.cat], ai && D.isAISystem(s) && `<b class="aisys">AI system</b>`].filter(Boolean);
      return `<tr class="${on ? "on" : ""}"><td class="pick"><label><input type="checkbox" id="c-${s.sku}" data-pick="${s.sku}"${on ? " checked" : ""} aria-label="Compare ${esc(s.name)}, ${E.money(cost(s))}${n.openOnly ? " open box" : ""}"></label></td><td class="pic">${photo(s)}</td>
      <td class="what"><h2 class="pname"><a class="name" href="${s.url}" target="_blank" rel="noopener">${esc(s.name)}${out}</a></h2>${tags.length ? `<span class="tags">${tags.join(" ")}</span>` : ""}<div class="skuline">SKU <span class="sku">${s.sku}</span></div><div class="rate"><b class="pill ${tone(r)}">${esc(r.label)}</b> ${esc([r.says, r.key].filter(Boolean).join(". "))}</div>${D.inside(s) ? `<div class="inside">${esc(D.inside(s))}</div>` : ""}${D.included(s) ? `<div class="inside"><b>Keyboard and mouse included</b></div>` : ""}${dl(specs(s), "specs")}${more(s, r)}</td>
      <td class="cost">${n.openOnly ? `<span class="price">${E.money(s.open.price)}</span><div class="stock">${s.open.n} open box</div><div class="sub">${s.refurb ? "Refurbished" : "New"}: ${E.money(s.price)}, ${E.inStock(s) ? s.stock + " in stock" : "out of stock"}</div>` : `<span class="price">${E.money(s.price)}</span>${s.was ? ` <span class="was"><span class="vh">was </span>${E.money(s.was)}</span>` : ""}<div class="stock${E.inStock(s) ? "" : " none"}">${stock(s)}</div>${s.open ? openLink(s) : ""}`}${over({ s }) ? `<div class="over">${E.money(+(cost(s) - S.budget).toFixed(2))} over budget</div>` : ""}<a class="btn view" href="${n.openOnly ? s.open.url : s.url}" target="_blank" rel="noopener" tabindex="-1">View at ${esc(s.brand)}<span class="vh">: ${esc(s.name)}</span></a></td>
</tr>`; }).join("")}</tbody></table>`
      : `<div class="empty"><h2>No ${esc(name)} match ${S.q ? `"${esc(S.q)}"${chips.length > 1 ? " with those filters" : ""}` : "those filters"}.</h2>${elsewhere() || "<p>Remove one above, or start over.</p>"}${S.oos ? "" : `<button class="btn alt" data-act="oos">Include out of stock</button> `}<button class="btn" data-act="clear">Clear all filters</button></div>`;
    if (focus && $(focus) && document.activeElement !== $(focus)) $(focus).focus({ preventScroll: true });
  }

  // << < 1 2 3 ... 10 > >>   The first, last and current pages always show, and the row keeps the same length
  const ICON = { first: "M6 1 1 6l5 5M11 1 6 6l5 5", prev: "M8 1 3 6l5 5", next: "M4 1l5 5-5 5", last: "M1 1l5 5-5 5M6 1l5 5-5 5" };
  const step = (to, icon, label, off) => `<button class="pg" data-go="${to}" aria-label="${label}" title="${label}"${off ? " disabled" : ""}><svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true"><path d="${ICON[icon]}" fill="none" stroke="currentColor" stroke-width="1.7"/></svg></button>`;
  const phone = matchMedia("(max-width:700px)");
  function pager(n) {
    if (n < 2) return "";
    const at = S.at, size = phone.matches ? 5 : 7, side = (size - 5) / 2, set = new Set([1, n]); // the first and last pages and the gaps take 4 places
    let a = at - side, b = at + side;
    if (n <= size) { a = 1; b = n; } else if (at <= side + 3) { a = 1; b = size - 2; } else if (at >= n - side - 2) { a = n - size + 3; b = n; }
    for (let i = a; i <= b; i++) set.add(i);
    let prev = 0, out = "";
    for (const i of [...set].sort((x, y) => x - y)) { if (i - prev > 1) out += `<li class="gap" aria-hidden="true">&hellip;</li>`; out += `<li><button class="pg" data-go="${i}" aria-label="Page ${i}"${i === at ? ' aria-current="page"' : ""}>${i}</button></li>`; prev = i; }
    return `<ul><li>${step(1, "first", "First page", at < 2)}</li><li>${step(at - 1, "prev", "Previous page", at < 2)}</li>${out}<li>${step(at + 1, "next", "Next page", at >= n)}</li><li>${step(n, "last", "Last page", at >= n)}</li></ul>`;
  }

  // The filter panel scrolls by itself, so it must always fit the part of the window it can be seen in
  function fitFilters() {
    const main = $("main").getBoundingClientRect(), top = Math.max(0, $("filters").parentElement.getBoundingClientRect().top + 8), view = innerHeight - $("tray").offsetHeight;
    const end = main.height > innerHeight ? Math.min(view, main.bottom) : view;
    $("filters").style.setProperty("--fmax", Math.max(240, Math.round(end - top)) + "px");
  }
  addEventListener("scroll", fitFilters, { passive: true }); addEventListener("resize", fitFilters);

  // What this refresh brought. The time never moves unless stock.js holds a newer reading of the store's numbers.
  const news = (() => {
    const at = D.STOCK.checked, now = Object.fromEntries(Object.entries(D.STOCK.items).map(([k, t]) => [k, [t.stock, t.price]])); let had = null;
    try { had = JSON.parse(sessionStorage.getItem("stock-seen")); } catch {}
    try { if (at) sessionStorage.setItem("stock-seen", JSON.stringify({ at, items: now })); } catch {}
    if (!at || !had || !had.items) return "";
    if (at > had.at) { // compared with what this person last saw, because the stock may have been updated many times since
      const count = (i, t) => { const n = Object.keys({ ...now, ...had.items }).filter(k => (now[k] || [])[i] !== (had.items[k] || [])[i]).length; return n ? [`${n} ${t}${n === 1 ? "" : "s"}`] : []; }, l = [...count(0, "stock count"), ...count(1, "price")];
      return l.length ? `New since your last look: ${l.join(" and ")} changed.` : "The numbers are the same as before."; }
    return performance.getEntriesByType("navigation")[0]?.type === "reload" ? "No newer stock numbers yet." : "";
  })();
  // Two separate times: when the store's numbers were read, and when this page last looked for newer ones. The second is never shown if that failed.
  let looked = new Date();
  const refreshed = () => D.STOCK.checked ? `Page refreshed at ${looked.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}. ${news}`.trim() : "";
  function showTimes() {
    $("checked").innerHTML = D.STORE.sample ? `<b>Prices from each maker's website on ${esc(D.DATE.replace(/ at .*|, \d+:.*/, ""))}.</b> Stock numbers are samples for a demo store.` : D.STOCK.checked ? `<b>Prices and stock last updated ${esc(D.checkedText())}.</b> ${refreshed()}${D.age() > 1 ? " Confirm on the product page before you buy." : ""}` : `Current stock couldn't be loaded. These numbers are from ${esc(D.DATE)}, so confirm on the product page.`;
    $("checked").className = !D.STORE.sample && D.age() > 1 ? "old" : ""; $("news").textContent = D.STORE.sample ? "" : refreshed();
  }
  let full = false;
  function renderTray() {
    if (ids().length < MAX) full = false;
    const L = S.view === "find" ? chosen() : [], x = `<svg viewBox="0 0 10 10" width="10" height="10" aria-hidden="true"><path d="M1 1l8 8M9 1 1 9" stroke="currentColor" stroke-width="1.6"/></svg>`;
    $("tray").innerHTML = L.length ? `<div><p${full ? ' class="full"' : ""}>${full ? FULL : `<b>${L.length} of ${MAX}</b> selected${L.length < 2 ? "<span>. Select at least one more</span>" : ""}`}</p><ul>${L.map(s => `<li><b>${esc(E.label(s, L.length > 1 ? L : [s, s]))}</b><button data-drop="${s.sku}" aria-label="Remove ${esc(s.name)}">${x}</button></li>`).join("")}</ul><button class="link" data-act="untick">Clear</button><button class="btn" data-view="compare"${L.length > 1 ? "" : " disabled"}>Compare${L.length > 1 ? " " + L.length : ""}</button></div>` : "";
  }

  function picker(k, sel, text = "Choose a product") {
    const cats = new Set([...D.PAGES[S.page].cats, ...chosen().map(s => s.cat)]), taken = ids(), label = s => `${s.name}${s.ram ? ", " + s.ram + " GB" : ""}, ${E.money(s.price)}${s.refurb ? ", refurbished" : ""}${E.inStock(s) ? "" : ", out of stock"}`;
    const all = !!D.PAGES[S.page].apple, groups = Object.entries(D.TYPES).filter(([c]) => all || cats.has(c)).map(([c, t]) => [t + "s", s => s.cat === c && !D.isApple(s)]); groups[all ? "unshift" : "push"](["Apple", D.isApple]);
    return `<select id="pick-${k}" data-col="${k}" aria-label="${sel ? "Product " + (k + 1) : text}">${sel ? "" : `<option value="">${text}</option>`}${groups.map(([t, ok]) => `<optgroup label="${t}">${D.SYSTEMS.filter(ok).sort((x, y) => x.price - y.price).map(s => `<option value="${s.sku}"${s.sku === sel ? " selected" : taken.includes(s.sku) ? " disabled" : ""}>${esc(label(s))}</option>`).join("")}</optgroup>`).join("")}</select>`;
  }
  // When each one makes sense, in plain words: one answer per column. Left out when none can do the job, because the headline already says so
  function choose(L) {
    const R = E.reasonsAll(N(), L); if (R.every(r => r.no)) return null;
    return R.map(r => r.no ? `<b>Not a match.</b> ${esc(r.no)}.` : r.only ? "It's the only one here that can do what you need." : r.list.length ? `<ul>${r.list.map(t => `<li>${esc(t)}.</li>`).join("")}</ul>` : L.length > 2 ? "Nothing makes it stand out from the others for this use." : "No clear advantage for this use. Choose it if you like its look or brand.");
  }
  function renderCompare() {
    const L = chosen(), box = $("view-compare"), ai = isAI(), focus = document.activeElement && document.activeElement.id;
    const back = `<a class="back" href="${esc(hash({ view: "find" }))}"><svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true"><path d="M7.5 1.5 3 6l4.5 4.5" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>Back to ${pageName()}</a>`;
    if (L.length < 2) {
      box.innerHTML = `${back}<h1>Choose at least two products</h1><div class="start">${picker(0, S.a)}${picker(1, S.b)}</div>`;
    } else {
      const v = E.verdictAll(N(), L), many = L.length > 2;
      const cols = L.map((s, i) => ({ i, s, r: rated(s) }));
      // Every comparison has the same columns and the same rows, whether it holds two, three or four products
      const row = (label, f, c = "") => `<div class="r ${c}" role="row"><div class="k" role="rowheader"><span>${label}</span></div>${cols.map(x => `<div class="c${v.pick === x.s ? " win" : ""}" role="cell">${f(x) || "Not listed"}</div>`).join("")}</div>`;
      const group = (t, sub = "") => `<div class="r g" role="row"><div class="k" role="rowheader"><span>${t}${sub ? `<small>${sub}</small>` : ""}</span></div></div>`;
      const why = choose(L);
      // Both bars mean the same thing: how much of what you need this computer has. Full is enough. The words beside them say it too.
      const bar = (have, need, good) => `<div class="meter${good ? "" : " low"}" aria-hidden="true"><i style="width:${good ? 100 : Math.min(96, Math.round(have / need * 100))}%"></i></div>`;
      const w = ai && E.need(S), target = ai && E.goal(S), words = t => E.round(t * 0.75);
      const R = ai ? E.reachAll(N(), L) : [], cell = r => r.fit === "no" ? `<span class="sub">Won't fit</span>` : `<span class="${tone(r)}">${E.round(r.tps)}</span>`;
      const counts = L.map((s, i) => R.filter(x => x.r[i].meets).length), most = Math.max(...counts), top = L.filter((s, i) => counts[i] === most).map(s => E.label(s, L));
      const reachLine = !most ? "None of these reaches the speed you need with any model on this list." : `${top.length === L.length ? "They each handle" : `The ${esc(E.join(top))} ${top.length > 1 ? "each handle" : "handles"} the most:`} ${most} of ${R.length} models at the speed you need.`;
      const extra = EXTRA.filter(([, k]) => L.some(s => s.more && s.more[k]));
      const rows = [
        group("How well it fits", ai ? `Speeds are estimates. A full bar means it has enough for ${esc(E.getModel(S).name)}.` : ""),
        row("Rating", x => `<b class="pill ${tone(x.r)}">${esc(x.r.label)}</b><div class="sub">${esc(x.r.says)}</div>${ai ? "" : dl(x.r.parts)}`),
        why ? row("Choose it if", x => why[x.i]) : "",
        ai ? row(`Fast memory<small>${Math.round(w.total)} GB needed</small>`, x => { const ok = x.r.fast >= x.r.w.total; return `<div class="stat">${Math.round(x.r.fast)} GB</div>${bar(x.r.fast, x.r.w.total, ok)}<div class="sub">${esc(x.r.reason || (x.r.fit === "no" ? `Too big, even using all its memory (${Math.round(x.r.most || x.r.fast)} GB)` : x.r.parts[x.r.parts.length - 1][1]))}</div>`; }) : "",
        ai ? row(`Speed<small>${target} tokens a second needed</small>`, x => x.r.fit === "no" ? `<div class="stat">Won't run</div>${bar(0, 1, false)}` : `<div class="stat">${E.round(x.r.tps)} tokens a second</div>${bar(x.r.tps, target, x.r.meets)}<div class="sub">${x.r.meets ? esc(x.r.parts[0][1].split(",")[0]) : Math.min(99, Math.round(x.r.tps / target * 100)) + "% of what you need"}, about ${words(x.r.tps)} words a second</div>`) : "",
        row("Check before buying", x => { const l = E.checks(x.s, N()); return l.length ? bullets(l) : "Nothing to flag"; }),
        group("Main specs"),
        row("Type", x => `${D.TYPES[x.s.cat]}${D.inside(x.s) ? `<div class="sub">${esc(D.inside(x.s))}</div>` : ""}`),
        row("Processor", x => `${esc(x.s.cpu)}${x.s.cores ? `, ${x.s.cores} cores` : ""}`),
        row("CPU threads", x => x.s.threads),
        row("Memory", x => x.s.ram + " GB"),
        row("Memory type", x => esc(ramType(x.s))),
        row("Storage", x => x.s.ssd && X.gb(x.s.ssd)),
        row("Graphics", x => esc(gfx(x.s))),
        row("System", x => x.s.os === "Not listed" ? "None listed" : x.s.osName),
        row("Screen", x => x.s.screen ? esc(screen(x.s)) : "None, add a monitor"),
        group("Connections and what's included"),
        row("Network", x => esc(net(x.s))),
        row("Ports", x => x.s.more ? bullets(x.s.more.ports) : onPage(x.s, "ports")),
        row("Keyboard and mouse", x => D.included(x.s) ? "Included: " + esc(D.included(x.s)) : x.s.cat === "laptop" ? "Built in" : /^Apple/.test(x.s.name) ? "Not included" : "Check the listing"),
        row("What's included", x => x.s.more ? bullets(x.s.more.box) : onPage(x.s, "box contents")),
        ...(extra.length ? [group("More details"), ...extra.map(([t, k]) => row(t, x => x.s.more ? esc(x.s.more[k] || "Not listed") : "On product page"))] : []),
        group("Stock and buying", `Updated ${esc(D.checkedText())}`),
        row("Condition", x => x.s.refurb ? `<b class="refurb">Refurbished</b>` : "New"),
        row("Stock", x => `<span class="stock${E.inStock(x.s) ? "" : " none"}">${stock(x.s)}</span>`),
        row("Open box", x => x.s.open ? `${openLink(x.s)}<div class="sub">${E.money(+(x.s.price - x.s.open.price).toFixed(2))} less than ${x.s.refurb ? "refurbished" : "new"}</div>` : "None listed"),
        row("Official listing", x => `<a class="btn view" href="${x.s.url}" target="_blank" rel="noopener">View at ${esc(x.s.brand)}<span class="vh">: ${esc(x.s.name)} (opens in a new tab)</span></a>`),
        ...(ai ? [group("Speed with other models, in tokens a second", `${reachLine} Green meets your goal of ${E.goal(S)}.`), ...R.map(m => row(esc(m.m.name), x => cell(m.r[x.i]), m.m.id === S.model ? "cur" : ""))] : []),
      ].join("");
      const head = cols.map(x => `<div class="c${v.pick === x.s ? " win" : ""}" role="cell"><div class="tag"><span>${v.pick === x.s ? "Recommended" : "Option " + (x.i + 1)}</span><button class="link" data-drop="${x.s.sku}" aria-label="Remove ${esc(x.s.name)}">Remove</button></div>${picker(x.i, x.s.sku)}<a class="shot" href="${x.s.url}" target="_blank" rel="noopener" tabindex="-1" aria-hidden="true">${photo(x.s)}</a></div>`).join("");
      const names = cols.map(x => `<div class="c${v.pick === x.s ? " win" : ""}" role="columnheader"><a class="name" href="${x.s.url}" target="_blank" rel="noopener">${esc(x.s.name)}${out}</a><div class="skuline">SKU <span class="sku">${x.s.sku}</span></div><div><span class="price">${E.money(x.s.price)}</span>${x.s.was ? ` <span class="was"><span class="vh">was </span>${E.money(x.s.was)}</span>` : ""}</div></div>`).join("");
      box.innerHTML = `${back}<div class="verdict"><div class="top"><h1>${esc(v.title)}</h1><div class="actions"><button class="btn alt" data-act="copy">Copy summary</button><button class="btn alt" data-act="link">Copy link</button><button class="btn alt" data-act="print">Print</button></div></div>${v.why.length ? `<ul>${v.why.map(t => `<li>${esc(t)}</li>`).join("")}</ul>` : ""}
        ${v.instead ? `<div class="instead"><p><b>${v.pick ? "A cheaper way to do the same job" : "This one does the job"}: ${esc(E.full(v.instead))}, ${E.money(v.instead.price)}.</b> ${esc(rated(v.instead).tps ? `Runs at ${speed(rated(v.instead))}.` : "It meets every recommendation.")}${rated(v.instead).close ? " Its speed is close to your goal, so try the model first if you can." : ""}${S.budget && v.instead.price > S.budget ? ` It is ${E.money(+(v.instead.price - S.budget).toFixed(2))} over budget.` : ""}</p><button class="btn" data-swap="${v.instead.sku}">Add to comparison</button></div>` : ""}</div>
        <div class="side"><h2>Side by side</h2>${L.length < MAX ? picker(L.length, "", "Add another product") : ""}</div>${ai ? `<p class="sub">AI settings: ${esc([D.USERS.find(u => u[0] === S.users)[1], D.PACE[S.pace].label, D.CONTEXTS.find(c => c[0] === S.context)[1], D.QUALITY[S.quality]].map((t, i) => i ? lower(t) : t).join("; "))}. To change them, go back to ${pageName()}.</p>` : ""}${many ? `<p class="sub swipe">Swipe sideways to see all ${L.length}.</p>` : ""}
        <div class="wide n${L.length}"${many ? ' role="region" aria-label="Side by side comparison" tabindex="0"' : ""}><div class="cols n${L.length}" role="table" aria-label="Side by side" style="--n:${L.length}"><div class="r top-row" role="row"><div class="k" role="cell"></div>${head}</div><div class="r names" role="row"><div class="k" role="cell"><span>Product</span></div>${names}</div>${rows}</div></div>${L.some(s => s.cat === "laptop") ? `<p class="sub">Also compare battery life and weight on the product pages, or try them in the store.</p>` : ""}`;
    }
    if (focus && $(focus) && document.activeElement !== $(focus)) $(focus).focus({ preventScroll: true });
  }

  function summary() {
    const L = chosen(), v = E.verdictAll(N(), L), line = s => `${E.full(s)}: ${E.money(s.price)}, SKU ${s.sku}${s.open ? `, ${s.open.n} open box from ${E.money(s.open.price)}` : ""}, ${rated(s).label.toLowerCase()}${isAI() && rated(s).tps ? ", " + speed(rated(s)) : ""}`;
    return [`Use: ${isAI() ? E.getModel(S).name + ", " + D.PACE[S.pace].label.toLowerCase() + (S.users > 1 ? ", " + lower(D.USERS.find(u => u[0] === S.users)[1]) : "") : isRobot() ? "Robotics, " + D.ROBOT[S.task].as : isMake() ? "AI, " + D.MAKE[S.model].as : D.JOBS[S.job].name + (S.job === "gaming" ? ", " + lower(N().game || E.GAME) : "")}`, S.budget ? `Budget: ${E.money(S.budget)}` : "", "", ...L.map(line), "", v.title, ...v.why.map(t => "- " + t), ...E.reasonsAll(N(), L).flatMap((r, i) => r.list.length ? ["", `Choose the ${E.label(L[i], L)} if:`, ...r.list.map(t => "- " + t)] : []), "", v.instead ? `Also consider: ${line(v.instead)}` : "", "", `${D.STORE.name} store prices and stock from ${D.DATE}.${isAI() ? " Speeds are estimates." : ""}`, location.protocol.startsWith("http") ? location.href : ""].filter((t, i, l) => t || l[i - 1]).join("\n").trim();
  }
  let timer;
  // The limit message takes over the count in the bottom bar, so it never covers the products
  const FULL = `<b>${MAX} is the most you can compare.</b> Remove one first.`;
  function limit() {
    full = true; renderTray(); $("say").textContent = ""; $("say").textContent = `${MAX} is the most you can compare. Remove one first.`;
    clearTimeout(limit.t); limit.t = setTimeout(() => { full = false; $("say").textContent = ""; const p = document.querySelector("#tray .full"); if (p) { p.className = ""; p.innerHTML = `<b>${ids().length} of ${MAX}</b> selected`; } }, 6000);
  }
  const toast = t => { $("toast").textContent = t; clearTimeout(timer); timer = setTimeout(() => $("toast").textContent = "", 2500); };
  async function copy(text, done) {
    try { await navigator.clipboard.writeText(text); } catch {
      const t = document.createElement("textarea"); t.value = text; document.body.append(t); t.select(); const ok = document.execCommand("copy"); t.remove(); if (!ok) return toast("Couldn't copy. Use Print instead.");
    }
    toast(done);
  }

  function render(push) {
    document.body.className = "v-" + S.view + (S.view === "find" && S.a ? " has-tray" : "") + (document.body.classList.contains("sheet") ? " sheet" : "");
    $("view-find").hidden = S.view !== "find"; $("view-compare").hidden = S.view !== "compare";
    $("game-field").hidden = !!D.PAGES[S.page].ai || S.job !== "gaming" || S.view !== "compare"; // on product pages this is the first filter instead
    if (document.activeElement !== $("q")) $("q").value = S.q;
    $("q").placeholder = `Search ${pageName()} by name, processor or SKU`;
    S.view === "find" ? renderFind() : renderCompare();
    renderTray(); write(push); renderNav(); fitFilters();
    const at = document.querySelector("#nav [aria-current]") || $("nav").firstChild, bar = $("nav"); if (bar.scrollWidth > bar.clientWidth) bar.scrollLeft = at.offsetLeft - bar.offsetLeft - 60;
    document.title = (S.view === "compare" ? "Comparison" : D.PAGES[S.page].name) + " - System Compare";
  }

  $("form").addEventListener("submit", e => e.preventDefault());
  const answer = e => {
    const { name, value } = e.target;
    if (name === "game") { if (value) picked.game = [value]; else delete picked.game; return render(); }
    if (!(name in S)) return;
    S[name] = typeof DEFAULT[name] === "number" ? Math.max(0, +value || 0) : value; S.at = 1;
    if (name === "budget" && !S.budget && picked.price) picked.price = picked.price.filter(v => v !== "Within my budget");
    if (["task", "want", "model", "soft"].includes(name)) delete picked.fit;
    if (name === "want" && !D.WANTS[value].use && Object.hasOwn(D.MAKE, S.model)) S.model = DEFAULT.model;
    if (name === "want" && D.WANTS[value].use) { const w = D.WANTS[value]; if (w.pace) { S.pace = w.pace; S.context = w.context; } else S.model = w.start; }
    if (name === "job") { delete picked.fit; delete picked.game; }
    if (e.target.type !== "number") fillForm();
    render();
  };
  $("form").addEventListener("input", answer); $("ai-settings").addEventListener("input", answer);
  // On a product page the list follows each letter. From a comparison, Enter or the button opens the list with that search.
  $("q").addEventListener("input", e => { if (S.view !== "find") return; S.q = e.target.value; S.at = 1; render(); });
  $("search").addEventListener("submit", e => {
    e.preventDefault(); if (S.view === "find") return $("main").focus();
    S.q = $("q").value.trim(); if (!S.q) return $("q").focus(); picked = {}; S.view = "find"; S.at = 1; render(true); last = S.view + S.page + S.at; scrollTo(0, 0); $("main").focus({ preventScroll: true });
  });
  $("sort").addEventListener("change", e => { S.sort = e.target.value; S.at = 1; render(); });
  // Keep the first product on screen in view when the page size changes
  $("show").addEventListener("change", e => { const first = (S.at - 1) * S.show; S.show = +e.target.value; S.at = Math.floor(first / S.show) + 1; render(); });
  $("oos").addEventListener("click", () => { S.oos = S.oos ? 0 : 1; S.at = 1; render(); });
  phone.addEventListener("change", () => S.view === "find" && renderFind());
  document.addEventListener("change", e => {
    const t = e.target;
    if (t.dataset.f) { const k = t.dataset.f, l = picked[k] || []; if (k === "game") delete picked.fit; picked[k] = X.F[k].one ? [t.value].filter(Boolean) : t.checked ? [...l, t.value] : l.filter(v => v !== t.value); if (!picked[k].length) delete picked[k]; S.at = 1; render(); }
    else if (t.dataset.col) { const l = ids(); l[+t.dataset.col] = t.value; setIds(l); render(); }
    else if (t.dataset.pick) {
      const k = t.dataset.pick;
      if (!t.checked) setIds(ids().filter(x => x !== k));
      else if (ids().length >= MAX) { t.checked = false; return limit(); }
      else setIds([...ids(), k]);
      render();
    }
  });
  // The address after # holds the page state, so the skip link moves focus itself instead of changing it
  document.querySelector(".skip").addEventListener("click", e => { e.preventDefault(); $("main").scrollIntoView(); $("main").focus({ preventScroll: true }); });
  document.addEventListener("click", e => {
    const t = e.target.closest("button"); if (!t) return;
    if (t.dataset.long) { long.has(t.dataset.long) ? long.delete(t.dataset.long) : long.add(t.dataset.long); render(); }
    else if (t.dataset.clear) { delete picked[t.dataset.clear]; S.at = 1; render(); $("g-" + S.page + "-" + t.dataset.clear).focus({ preventScroll: true }); }
    else if (t.dataset.go) { S.at = +t.dataset.go; render(true); $("view-find").scrollIntoView(); $("main").focus({ preventScroll: true }); }
    else if (t.dataset.view) { listY = scrollY; S.view = t.dataset.view; render(true); last = S.view + S.page + S.at; scrollTo(0, 0); $("main").focus({ preventScroll: true }); }
    else if (t.dataset.drop) { setIds(ids().filter(x => x !== t.dataset.drop)); render(); (document.querySelector("[data-drop]") || $("main")).focus({ preventScroll: true }); }
    else if (t.dataset.swap) { // add it, or when all four places are full, take the place of the dearest one that isn't recommended
      const L = chosen(), v = E.verdictAll(N(), L), out = L.length < MAX ? null : L.filter(s => s !== v.pick).sort((x, y) => y.price - x.price)[0];
      setIds(out ? ids().map(k => k === out.sku ? t.dataset.swap : k) : [...ids(), t.dataset.swap]); if (out) toast(`Replaced ${out.name}`); render(true); scrollTo(0, 0); $("main").focus({ preventScroll: true }); }
    else if (t.dataset.un) { const k = t.dataset.un; if (k === "q") { S.q = $("q").value = ""; } else { picked[k] = (picked[k] || []).filter(v => v !== t.dataset.v); if (!picked[k].length) delete picked[k]; } S.at = 1; render(); ($("applied").querySelector("button") || $("main")).focus({ preventScroll: true }); }
    else switch (t.dataset.act) {
      case "how": { const d = $("ratings"); d.open = true; d.scrollIntoView(); d.querySelector("summary").focus({ preventScroll: true }); break; }
      case "help": { const d = $("help"); d.open = true; d.scrollIntoView(); d.querySelector("summary").focus({ preventScroll: true }); break; }
      case "openbox": { const d = $("openbox"); d.open = true; d.scrollIntoView(); d.querySelector("summary").focus({ preventScroll: true }); break; }
      case "oos": S.oos = 1; render(); break;
      case "open-filters": sheet(true); break;
      case "close-filters": sheet(false); break;
      case "clear": picked = {}; S.q = $("q").value = ""; S.at = 1; render(); ($("filters").contains(t) ? $("filters-title") : $("main")).focus({ preventScroll: true }); break;
      case "untick": setIds([]); render(); $("main").focus({ preventScroll: true }); break;
      case "copy": copy(summary(), "Summary copied"); break;
      case "link": copy(location.href, "Link copied"); break;
      case "print": print(); break;
    }
  });
  // Remember which filter groups are open, so ticking a box doesn't collapse the list
  document.addEventListener("toggle", e => { const g = e.target.dataset && e.target.dataset.g; if (g && e.target.isConnected) open[g] = e.target.open; }, true);
  // On small screens the filters open as a full-screen panel
  const behind = () => [document.querySelector("header"), $("needs-band"), $("main"), $("tray"), document.querySelector("footer")];
  function sheet(open) {
    document.body.classList.toggle("sheet", open); behind().forEach(x => x.inert = open);
    const f = $("filters"); if (open) { f.setAttribute("role", "dialog"); f.setAttribute("aria-modal", "true"); $("filters-title").focus(); } else { f.removeAttribute("role"); f.removeAttribute("aria-modal"); $("open-filters").focus({ preventScroll: true }); }
  }
  matchMedia("(max-width:900px)").addEventListener("change", e => { if (!e.matches) { if (document.body.classList.contains("sheet")) sheet(false); } });
  document.addEventListener("error", e => { if (e.target.tagName === "IMG") e.target.style.visibility = "hidden"; }, true);
  document.addEventListener("keydown", e => {
    if (e.key === "Escape" && document.body.classList.contains("sheet")) return sheet(false); if (e.key === "/" && !/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) { e.preventDefault(); $("q").focus(); } });
  let last = ""; // listY: how far down the list someone was when they opened a comparison
  const boot = () => {
    read(); fillForm(); render();
    const at = S.view + S.page + S.at; if (last && last !== at) { const returning = /^compare/.test(last) && S.view === "find"; scrollTo(0, returning ? listY : 0); listY = 0; $("main").focus({ preventScroll: true }); } last = at;
  };
  addEventListener("popstate", boot); addEventListener("hashchange", boot);
  $("store").textContent = D.STORE.short + (D.STORE.sample ? ", sample stock" : "");
  $("captured").textContent = D.STORE.sample ? D.DATE.replace(/ at .*|, \d+:.*/, "") : D.DATE; showTimes();
  // A page left open all day checks for newer stock when someone comes back to it. The address holds the filters, so nothing is lost.
  document.addEventListener("visibilitychange", () => {
    if (document.hidden || !D.STOCK.checked) return;
    const had = D.STOCK.checked, t = document.createElement("script"); t.src = "stock.js?t=" + Date.now();
    t.onload = () => { t.remove(); if (!window.STOCK) return; if (window.STOCK.checked > had) return location.reload(); looked = new Date(); showTimes(); }; t.onerror = () => t.remove(); document.head.append(t);
  });
  boot();
})();
