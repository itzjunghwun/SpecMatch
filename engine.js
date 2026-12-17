// Pure logic: no page access, so it can be tested with `node test.js`.
(function (root) {
  const D = typeof module !== "undefined" ? require("./data.js") : root.DATA;
  const GIB = 1.0737;          // memory is sold in GiB, model files are listed in GB
  const RUNTIME_GB = 1;        // working space the AI software itself needs
  const EFFICIENCY = 0.65;     // share of rated memory bandwidth reached in practice
  const SPILL_EFFICIENCY = 0.5; // lower again when the model is split across system memory
  const CPU_EFFICIENCY = 0.35;  // lowest with no graphics card at all: a deliberately cautious figure
  const OVERHEAD_S = 0.003;    // fixed time per token
  const MARGIN = 0.25;         // how far off an estimate may reasonably be
  const money = n => "$" + n.toLocaleString("en-US", { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
  const round = n => n >= 20 ? Math.round(n / 5) * 5 : n >= 10 ? Math.round(n) : Math.round(n * 10) / 10;
  const GAME = "New games at 1080p";
  // The job, with the needs of the chosen kind of gaming filled in
  const getJob = n => n.job === "robot" ? D.ROBOT[n.task] || D.ROBOT.kit : n.job === "make" ? D.MAKE[n.model] || D.MAKE["z-image"] : n.job === "gaming" ? { ...D.JOBS.gaming, ...(D.GAMES[n.game] || D.GAMES[GAME]) } : D.JOBS[n.job];
  const jobName = n => n.job === "robot" || n.job === "make" ? getJob(n).as : (n.job === "gaming" && D.GAMES[n.game] ? n.game : D.JOBS[n.job].name).replace(/^[A-Z](?=[a-z])/, c => c.toLowerCase());
  const chip = s => D.CHIPS[s.chip];

  function getModel(n) {
    if (n.model !== "custom") return D.MODELS.find(m => m.id === n.model) || D.MODELS.find(m => m.id === "gpt-oss-20b");
    const p = Math.min(2000, Math.max(0.5, +n.customB || 30));
    return { id: "custom", name: "a " + p + "B model", total: p, active: p, size: { q4: p * 0.6, q6: p * 0.82, q8: p * 1.06 }, cache: 4096 * Math.sqrt(p) * 9, max: 1048576, custom: true };
  }
  function need(n, model = getModel(n)) {
    const q = model.size[n.quality] ? n.quality : "q4";
    const ctx = Math.min(n.context, model.max);
    const file = model.size[q], cache = (model.cache * ctx / 1e9 + (model.cacheFixed || 0)) * (n.users || 1);
    return { q, ctx, file, cache, total: file + cache + RUNTIME_GB, active: file * model.active / model.total };
  }
  // Tokens a second needed in all: what one person needs, for everyone using it at the same moment
  const goal = n => D.PACE[n.pace].tps * (n.users || 1);
  // Memory the AI model can use at full speed, in GB
  function fastMemory(s) {
    const c = chip(s);
    if (c.kind === "card") return (c.vram - 1) * GIB;
    if (c.kind === "basic") return 0;
    if (/^NVIDIA GB10/.test(s.chip)) return s.ram * 0.93 * GIB;
    if (s.ram === 192) return 160 * GIB;
    if (s.os === "macOS" && s.ram <= 36) return s.ram * 0.67 * GIB;
    return s.ram * 0.75 * GIB;
  }
  function rateAI(s, n, model) {
    const w = need(n, model), fast = fastMemory(s), c = chip(s);
    if (s.os === "ChromeOS") return { fit: "no", tps: 0, fast, w, reason: "Made for web apps, not local AI" };
    if (n.soft === "cuda" && !D.isNvidia(s)) return { fit: "no", tps: 0, fast, w, reason: "Your software needs NVIDIA graphics" };
    if (n.soft === "mlx" && s.os !== "macOS") return { fit: "no", tps: 0, fast, w, reason: "Your software needs a Mac" };
    if (w.total <= fast) return { fit: "full", tps: 1 / (w.active / (c.bw * EFFICIENCY) + OVERHEAD_S), fast, w };
    const spare = c.kind === "unified" ? 0 : Math.max(0, s.ram * GIB - 6);
    if (w.total <= fast + spare) {
      const onCard = Math.max(0, fast - RUNTIME_GB - w.cache) / w.file, share = Math.min(1, onCard);
      const t = (share ? w.active * share / (c.bw * EFFICIENCY) : 0) + w.active * (1 - share) / (s.rambw * (c.kind === "basic" ? CPU_EFFICIENCY : SPILL_EFFICIENCY)) + OVERHEAD_S;
      return { fit: "spill", tps: 1 / t, fast, w, share };
    }
    return { fit: "no", tps: 0, fast, w, most: fast + spare };
  }
  const GRAPHICS = ["basic graphics", "light graphics", "mid-range graphics", "high-end graphics", "top-end graphics"];
  const size = v => v < 1 ? Math.round(v * 1000) + " GB" : v + " TB";
  function rateJob(s, n) {
    const j = getJob(n), osList = [].concat(j.os || []), osOk = !osList.length || osList.includes(s.os), osText = osList.join(" or "), c = chip(s), miss = [], short = [], parts = [];
    if (!osOk) miss.push(s.os === "Not listed" ? `${osText} (none is listed)` : `${osText} (it runs ${s.os})`);
    const spark = /^NVIDIA GB10/.test(s.chip), gmem = c.kind === "card" ? s.vram : c.kind === "unified" ? Math.floor(s.ram * 0.75) : 0;
    if (j.kitOnly && s.cat !== "kit") miss.push("a robotics kit, because this is too big to ride on a small robot");
    else if (j.noKit && s.cat === "kit") miss.push("a full computer");
    else if (j.nvidia && !D.isNvidia(s)) { if (j.macOk && s.os === "macOS") short.push("NVIDIA graphics, because Macs train much more slowly"); else miss.push("NVIDIA graphics"); }
    else if (j.sim && c.kind === "unified" && !spark) miss.push("an RTX graphics card or a DGX Spark");
    if (n.job === "make" && s.os === "ChromeOS") miss.push("Windows, macOS or Linux");
    else if (j.tested && gmem && !D.isNvidia(s)) short.push("NVIDIA graphics, which these makers test on");
    if (j.live && s.chip === "NVIDIA RTX Spark") short.push("a chip NVIDIA has tested with GR00T");
    if (n.task === "large" && n.job === "robot" && c.kind === "unified" && s.cat !== "kit" && D.isNvidia(s)) short.push("a dedicated training card, because NVIDIA does not list this chip for training");
    if (j.live && s.chip === "Jetson AGX Orin") short.push("a faster board for quick movements");
    const tier = j.sim && spark ? 3 : n.job === "video" && s.os === "macOS" ? Math.min(4, c.tier + 1) : c.tier; // Apple chips have dedicated video hardware
    const use = [["cores", "Processor", s.cores, v => v + " cores", v => v + " processor cores"],
      ["ram", "Memory", s.ram, v => v + " GB", v => v + " GB of memory"],
      ["ssd", "Storage", s.ssd, size, v => size(v) + " of storage"],
      ["tier", "Graphics", tier, v => GRAPHICS[v].replace(" graphics", ""), v => GRAPHICS[v]],
      ["gmem", c.kind === "unified" ? "Shared memory" : "Graphics memory", gmem, v => v + " GB", v => v + " GB of graphics memory"],
      ["vram", "Video memory", s.vram, v => v + " GB", v => v + " GB of video memory"]].filter(([k]) => j[k] && (k !== "vram" || s.vram));
    let extra = 0;
    for (const [k, label, have, say, want] of use) {
      const [min, rec] = j[k], cap = t => t[0].toUpperCase() + t.slice(1);
      if (have == null) { parts.push([label, k === "ssd" ? "Not listed" : "Core count not listed"]); continue; }
      if (k === "gmem" && !have) { (min ? miss : short).push(want(min || rec)); parts.push([label, min ? `None of its own, needs ${say(min)}` : `None of its own, ${say(rec)} is better`]); continue; }
      if (have < min) { miss.push(want(min)); parts.push([label, `${cap(say(have))}, needs ${say(min)}`]); }
      else if (have < rec) { short.push(want(rec)); parts.push([label, `${cap(say(have))}, ${say(rec)} is better`]); }
      else { const more = k === "ssd" ? false : ["tier", "vram", "gmem"].includes(k) ? have > rec : have >= rec * 2; extra += more; if (k !== "tier" || rec) parts.push([label, `${cap(say(have))}, ${more ? "more than enough" : "enough"}`]); }
    }
    if (j.kitOnly && s.cat !== "kit") miss.length = 1; // size rules it out, so the other parts don't matter
    if (osList.length) parts.push(["System", osOk ? `${s.osName}, good` : `${s.os === "Not listed" ? "None listed" : s.osName}, needs ${osText}`]);
    if (j.pro && !miss.length) {
      const ok = s.os === "macOS" || s.edition === "Pro" && !/Windows 10/.test(s.osName);
      if (!ok) short.push("Windows 11 Pro");
      parts.push(["System", ok ? `${s.osName}, good` : `${s.os === "Not listed" ? "None listed" : s.osName}, 11 Pro is better`]);
    }
    return { fit: miss.length ? "no" : short.length ? "spill" : "full", miss, short, parts, extra };
  }
  // Ratings, best first
  const LEVELS = {
    ai: [["Excellent", "At least twice the speed you need"], ["Good", "Fits, and fast enough for this use"], ["Workable", "Fast enough, but the model doesn't fully fit"], ["Almost there", "Just under the speed you need"], ["Slow", "Works if you can wait"], ["Very slow", "Only for jobs left running"], ["Won't run", "Not enough memory"]],
    job: [["Excellent", "Well above what is recommended"], ["Good", "Meets every recommendation"], ["Fair", "One part is below recommended"], ["Basic", "Will run, with little to spare"], ["Not suited", "Missing something this use needs"]],
  };
  const levels = n => LEVELS[n.job === "ai" ? "ai" : "job"].map(x => x[0]);
  const pace = t => t >= 100 ? "Near instant" : t >= 40 ? "Very fast" : t >= 15 ? "Fast" : t >= 6 ? "Reading pace" : t >= 2 ? "Slow" : "Very slow";
  function memoryLine(r, s) {
    const spare = r.fast - r.w.total, card = chip(s).kind === "card";
    if (r.fit === "full") return r.fast >= r.w.total * 1.1 ? `${r.fast >= r.w.total * 1.6 ? "Fits easily" : "Fits"}, ${Math.max(1, Math.round(spare))} GB to spare` : "Just fits";
    if (r.fit === "spill") return card && r.share >= 0.05 ? `${Math.round(r.share * 100)}% fits on the graphics card` : "Runs from ordinary memory";
    return `Needs ${r.w.total.toFixed(0)} GB, has ${Math.max(0, r.most || r.fast).toFixed(0)} GB`;
  }
  // One answer per computer: does it do the job, and how well
  function rate(s, n, model) {
    let r, i;
    if (n.job === "ai") {
      r = rateAI(s, n, model); const target = goal(n), x = r.tps / target;
      r.meets = r.fit !== "no" && x >= 1; r.close = r.fit !== "no" && Math.abs(x - 1) <= MARGIN;
      i = r.fit === "no" ? 6 : x >= 1 ? (r.fit === "spill" ? 2 : x >= 2 ? 0 : 1) : x >= 1 - MARGIN ? 3 : r.tps >= 2 ? 4 : 5;
      r.parts = r.reason ? [] : [...(r.fit === "no" ? [] : [["Speed", `${pace(r.tps)}, ~${round(r.tps)} tokens/s`]]), ["Memory", memoryLine(r, s)]];
      r.tone = i < 2 ? "good" : i < 5 ? "mid" : "bad";
    } else {
      r = rateJob(s, n); r.meets = r.fit === "full";
      i = r.fit === "no" ? 4 : r.meets ? (r.extra >= 2 ? 0 : 1) : r.short.length === 1 ? 2 : 3;
      r.tone = i < 2 ? "good" : i < 4 ? "mid" : "bad";
    }
    // The one thing worth showing without opening the details
    r.key = n.job === "ai" ? (r.fit === "no" ? (r.parts[0] || [])[1] : r.parts[0][1]) : r.miss.length ? "Needs " + r.miss.join(" and ") : r.short.length ? "Better with " + r.short.join(" and ") : "";
    const L = LEVELS[n.job === "ai" ? "ai" : "job"][i];
    r.label = L[0]; r.says = r.reason || L[1]; r.rank = i < 2 ? 0 : i; r.level = i; // rank treats the top two alike; level is the exact place in the list
    return r;
  }
  const inStock = s => parseInt(s.stock) > 0;
  const have = s => inStock(s) ? 2 : s.open ? 1 : 0; // for sorting: in stock, then only an open box unit, then nothing
  // cats limits the search to the kinds of product being compared: a laptop shopper isn't helped by a desktop
  function cheapest(n, cats, newOnly, apple) {
    return D.SYSTEMS.filter(s => inStock(s) && (!cats || cats.includes(s.cat)) && !(newOnly && s.refurb) && (apple == null || D.isApple(s) === apple))
      .map(s => ({ s, r: rate(s, n) })).filter(x => x.r.meets).sort((x, y) => x.r.rank - y.r.rank || x.s.price - y.s.price).map(x => x.s)[0] || null; // full fits first
  }
  const full = s => `${s.name} (${s.ram} GB${s.refurb ? ", refurbished" : ""})`;
  // Two versions of one model share a name, so add whatever sets them apart
  function apart(s, o) {
    if (s.name !== o.name) return s.name;
    if (s.ram !== o.ram) return `${s.name} with ${s.ram} GB`;
    const k = ["cpu", "gpu"].find(k => s[k] !== o[k]); if (k && s[k]) return `${s.name} with ${s[k]}`;
    if (s.ssd && o.ssd && s.ssd !== o.ssd) return `${s.name} with ${s.ssd < 1 ? s.ssd * 1000 + " GB" : s.ssd + " TB"} of storage`;
    return `${money(s.price)} ${s.name}`;
  }

  function explainOne(n, x) {
    const spd = x => `about ${round(x.r.tps)} tokens a second`;
    return n.job === "ai"
      ? x.r.fit === "no" ? `${full(x.s)}: ${x.r.reason ? x.r.reason.toLowerCase() : `the model needs ${x.r.w.total.toFixed(0)} GB and it can give it ${x.r.fast.toFixed(0)} GB at full speed`}.`
        : x.r.fit === "spill" ? `${full(x.s)}: ${chip(x.s).kind === "basic" ? "with no graphics card, the model runs from ordinary memory at" : "only part of the model fits on the graphics card, so it runs at"} ${spd(x)}.`
        : `${full(x.s)}: the whole model fits in fast memory and runs at ${spd(x)}.`
      : x.r.fit === "no" ? `${full(x.s)} is missing ${x.r.miss.join(" and ")}.`
        : x.r.fit === "spill" ? `${full(x.s)} works, but ${x.r.short.join(" and ")} would be better.`
        : `${full(x.s)} meets every recommendation.`;
  }
  // Is the dearer of two machines worth the difference?
  function verdict(n, a, b) {
    const ai = n.job === "ai", job = ai ? getModel(n).name : jobName(n);
    const [lo, hi] = (a.price <= b.price ? [a, b] : [b, a]).map(s => ({ s, r: rate(s, n) }));
    const gap = +(hi.s.price - lo.s.price).toFixed(2), target = ai && goal(n);
    const cheap = cheapest(n, [a.cat, b.cat], !a.refurb && !b.refurb, ai || D.isApple(a) !== D.isApple(b) ? null : D.isApple(a)), why = [], L = apart(lo.s, hi.s), H = apart(hi.s, lo.s);
    let pick = null, title, kind;
    const explain = x => explainOne(n, x);

    if (a.sku === b.sku) return { kind: "same", title: "Pick two different systems to compare.", why: [], gap: 0, pick: null };
    why.push(explain(lo), explain(hi));
    if (lo.r.meets && hi.r.meets) {
      kind = "save"; pick = lo.s;
      title = gap ? `Save the ${money(gap)}. The ${L} is enough.` : "Same price, and both do the job.";
      if (ai && hi.r.tps > lo.r.tps * 1.3) why.push(`The extra money makes replies about ${(hi.r.tps / lo.r.tps).toFixed(1)} times faster, but you are already past the ${target} tokens a second you need.`);
      else if (gap) why.push(`For ${ai ? "this model" : job} alone, the extra money buys no real gain.`);
    } else if (hi.r.meets) {
      kind = "worth"; pick = hi.s; title = gap ? `The extra ${money(gap)} is worth it.` : `Get the ${H}.`;
    } else if (lo.r.meets) {
      kind = "save"; pick = lo.s; title = `Get the ${L}. It costs less and suits this use better.`;
    } else if (lo.r.fit === "no" && hi.r.fit === "no") {
      kind = "neither"; title = ai ? `Neither one can run ${job}.` : `Neither one is suited to ${job}.`;
    } else {
      kind = "neither"; title = ai ? `Neither one reaches the speed you need.` : `Neither one meets every recommendation.`;
      if (ai && hi.r.tps > lo.r.tps * 1.3) why.push(`The ${H} gets closer.`);
    }
    if (pick) {
      const r = pick === lo.s ? lo.r : hi.r;
      if (!inStock(pick)) why.push(`The ${pick === lo.s ? L : H} was out of stock at ${D.STORE.name} when checked${pick.open ? `, but had an open box unit from ${money(pick.open.price)}` : ""}.`);
      if (r.close) why.push("This is a close call: the estimate is within 25% of your target. Try the model in store before deciding.");
      if (n.budget && pick.price > n.budget) why.push(`It is ${money(+(pick.price - n.budget).toFixed(2))} over your ${money(n.budget)} budget.`);
    }
    const bare = [lo.s, hi.s].find(s => !s.screen), built = [lo.s, hi.s].find(s => s.screen);
    if (bare && built) why.push(`The ${bare === lo.s ? L : H} doesn't include a screen${/Mac mini|Mac Studio/.test(bare.name) ? ", keyboard or mouse" : ""}. Add the cost of ${/Mac mini|Mac Studio/.test(bare.name) ? "those unless you have them" : "a monitor unless you have one"}.`);
    let instead = null;
    if (cheap && cheap.sku !== lo.s.sku && (!pick || cheap.price < pick.price)) instead = cheap;
    if (kind === "worth" && instead && gap) title = `Between these two, the extra ${money(gap)} is worth it.`;
    return { kind, title, why, gap, pick, instead, cheap, lo: lo.s, hi: hi.s, L, H };
  }
  // "Choose this one if...": the few differences that could change someone's mind. Rules:
  //  - only facts from the listings. If either side isn't listed, that difference is skipped
  //  - only differences big enough to notice
  //  - each difference is given to one side only, or as a matching pair (carry it / small desk)
  //  - a computer that can't do the job gets a plain reason why not, and no list
  //  - the most useful first, and never more than four
  const MOST = 4;
  function reasons(n, a, b) {
    const ai = n.job === "ai", r = [rate(a, n), rate(b, n)], out = [[], []], S = [a, b];
    const gb = v => v < 1 ? Math.round(v * 1000) + " GB" : v + " TB", lap = s => s.cat === "laptop", both = f => f(a) && f(b);
    const give = (i, text) => { if (i >= 0) out[i].push(text(S[i], S[1 - i])); };
    const only = f => f(a) === f(b) ? -1 : f(a) ? 0 : 1;                    // the side for which f is true, when it is true for just one
    const more = (f, times) => !f(a) || !f(b) ? -1 : f(a) >= f(b) * times ? 0 : f(b) >= f(a) * times ? 1 : -1;
    const gap = Math.abs(a.price - b.price), cheap = a.price < b.price ? 0 : 1;
    if (gap >= 40 && gap >= Math.min(a.price, b.price) * 0.04) give(cheap, () => `You want to spend ${money(Math.round(gap))} less`);
    give(only(inStock), () => `You want it soon. It was in stock at ${D.STORE.name} when checked, and the other wasn't`);
    give(only(s => s.cat === "kit"), () => "It has to fit on a robot");
    if (!a.cat.includes("kit") && !b.cat.includes("kit")) {
      give(only(lap), () => "You need to carry it with you");
      if (!lap(a) && !lap(b)) give(only(s => !!s.screen), () => "You don't have a monitor. The screen is built in");
    }
    if (ai) {
      if (r[0].fit !== "no" && r[1].fit !== "no") give(more(s => r[S.indexOf(s)].tps, 1.4), () => `You want faster answers, about ${(Math.max(r[0].tps, r[1].tps) / Math.min(r[0].tps, r[1].tps)).toFixed(1)} times as fast`);
      const m = reach(n, a, b), win = [m.filter(x => x.a.meets && !x.b.meets), m.filter(x => x.b.meets && !x.a.meets)], i = win[0].length >= win[1].length + 2 ? 0 : win[1].length >= win[0].length + 2 ? 1 : -1;
      if (i >= 0) give(i, () => `You may want to run more or larger AI models later, such as ${win[i][win[i].length - 1].m.name}`);
      give(only(D.isNvidia), () => "Your AI programs need NVIDIA graphics");
    }
    const mac = s => s.os === "macOS", win = s => s.os === "Windows";
    if (only(mac) >= 0 && only(win) >= 0) { give(only(mac), () => "You prefer a Mac, or want it to work closely with an iPhone"); give(only(win), () => "You need programs that only run on Windows"); }
    if (both(win)) give(only(s => s.edition === "Pro"), () => "You need Windows Pro, which many workplaces ask for");
    const tier = s => chip(s).tier, g = tier(a) > tier(b) ? 0 : tier(b) > tier(a) ? 1 : -1;
    // Two cards from the same RTX series: the higher number is the faster card
    const num = s => { const m = /^RTX (\d\d)(\d\d)( Ti)?/.exec(s.chip); return m && chip(s).kind === "card" ? { series: m[1] + /Laptop/.test(s.chip), n: +m[2] + (m[3] ? 5 : 0), name: s.gpu } : null; }, N1 = num(a), N2 = num(b);
    const kits = both(s => s.cat === "kit");
    if (g < 0 && N1 && N2 && N1.series === N2.series && N1.n !== N2.n) { const i = N1.n > N2.n ? 0 : 1; give(i, () => `You want a faster graphics card, ${[N1, N2][i].name} instead of ${[N1, N2][1 - i].name}`); }
    if (kits && g >= 0) give(g, () => "You want the robot to think and react faster");
    if (kits) give(more(s => s.ram, 1.5), (s, o) => `You plan to run larger AI models on the robot. It has ${s.ram} GB of memory instead of ${o.ram}`);
    if (!kits && g >= 0 && tier(S[g]) >= 2) give(g, s => mac(s) ? "You want stronger graphics for video or 3D work" : "You want stronger graphics for games, video or 3D work");
    if (!ai && !kits) give(more(s => s.ram, 1.5), (s, o) => `You keep a lot of programs or tabs open. It has ${s.ram} GB of memory instead of ${o.ram}`);
    if (!kits) give(more(s => s.ssd, 1.9), (s, o) => `You store a lot of files, photos or games. It has ${gb(s.ssd)} of storage instead of ${gb(o.ssd)}`);
    if (both(s => !!s.screen)) {
      if (both(lap) && Math.abs(a.screen - b.screen) >= 1) { const i = a.screen > b.screen ? 0 : 1; give(i, (s, o) => `You want a bigger screen, ${s.screen}" instead of ${o.screen}"`); give(1 - i, () => "You want a smaller laptop to carry"); }
      give(only(s => !!s.flip), () => "You want to use it like a tablet too");
      if (!a.flip && !b.flip) give(only(s => !!s.touch), () => "You want a touchscreen");
      if (both(s => !!s.panel)) give(only(s => s.panel === "OLED"), () => "You want the richest colors and darkest blacks. It has an OLED screen");
      if (both(s => s.hz > 0) && Math.abs(a.hz - b.hz) >= 45) give(a.hz > b.hz ? 0 : 1, (s, o) => `You want smoother motion in games, ${s.hz} Hz instead of ${o.hz}`);
    }
    if (!lap(a) && !lap(b)) {
      if (both(s => s.cat === "mini" || s.cat === "desktop")) give(only(s => s.cat === "mini"), () => "You have little desk space");
      give(only(s => s.cat === "desktop" && !D.isApple(s)), () => "You may want to upgrade parts later. Full-size desktops are the easiest to upgrade");
    }
    give(only(s => !s.refurb), () => "You'd rather buy new than refurbished");
    return S.map((s, i) => ({ no: r[i].fit === "no" ? r[i].key || r[i].reason || "Missing something this use needs" : "", only: r[i].fit !== "no" && r[1 - i].fit === "no", list: r[0].fit === "no" || r[1].fit === "no" ? [] : out[i].slice(0, MOST) }));
  }
  // ---- Three or four at once ----
  const join = l => l.length > 1 ? l.slice(0, -1).join(", ") + " and " + l[l.length - 1] : l[0];
  // A name that can't be mistaken for another computer in the same comparison
  function label(s, all) {
    if (all.length === 2) return apart(s, all[0] === s ? all[1] : all[0]);
    const same = all.filter(o => o !== s && o.name === s.name), gb = v => v < 1 ? Math.round(v * 1000) + " GB" : v + " TB"; if (!same.length) return s.name;
    for (const [k, say] of [["ram", v => `with ${v} GB`], ["cpu", v => `with ${v}`], ["gpu", v => `with ${v}`], ["ssd", v => `with ${gb(v)} of storage`], ["price", v => `at ${money(v)}`]]) if (s[k] && same.every(o => o[k] !== s[k])) return `${s.name} ${say(s[k])}`;
    return `${s.name}, SKU ${s.sku}`;
  }
  // Same idea as verdict(): the cheapest one that does the job
  function verdictAll(n, all) {
    if (all.length === 2) return verdict(n, all[0], all[1]);
    const ai = n.job === "ai", job = ai ? getModel(n).name : jobName(n), name = s => label(s, all), X = all.map(s => ({ s, r: rate(s, n) })).sort((x, y) => x.s.price - y.s.price), ok = X.filter(x => x.r.meets), why = [];
    const pick = ok.length ? ok[0].s : null; let title, kind = pick ? "pick" : "neither";
    if (ok.length > 1) title = `Get the ${name(pick)}. It does the job for the lowest price.`;
    else if (pick) title = `Get the ${name(pick)}. It's the only one ${ai ? "that's fast enough" : "that meets every recommendation"}.`;
    else if (X.every(x => x.r.fit === "no")) title = ai ? `None of these can run ${job}.` : `None of these is suited to ${job}.`;
    else title = ai ? "None of these reaches the speed you need." : "None of these meets every recommendation.";
    if (ai) X.forEach(x => why.push(explainOne(n, x)));
    else { if (ok.length > 1) why.push(`${ok.length === X.length ? `All ${X.length}` : `${ok.length} of the ${X.length}`} meet every recommendation${ok.length === X.length ? "" : ": " + join(ok.map(x => name(x.s)))}.`); else if (ok.length) why.push(explainOne(n, ok[0])); X.filter(x => !x.r.meets).forEach(x => why.push(explainOne(n, x))); }
    if (!pick) { const best = Math.min(...X.map(x => x.r.level)), near = X.filter(x => x.r.level === best); if (near.length === 1 && near[0].r.fit !== "no") why.push(`The ${name(near[0].s)} comes closest.`); }
    else {
      if (!inStock(pick)) why.push(`The ${name(pick)} was out of stock at ${D.STORE.name} when checked${pick.open ? `, but had an open box unit from ${money(pick.open.price)}` : ""}.`);
      if (ok[0].r.close) why.push("This is a close call: the estimate is within 25% of your target. Try the model in store before deciding.");
      if (n.budget && pick.price > n.budget) why.push(`It is ${money(+(pick.price - n.budget).toFixed(2))} over your ${money(n.budget)} budget.`);
    }
    const bare = all.filter(s => !s.screen && s.cat !== "kit"); if (bare.length && all.some(s => s.screen)) why.push(`No screen included with the ${join(bare.map(name))}. Add the cost of a monitor unless you have one.`);
    const apple = all.every(D.isApple) ? true : all.some(D.isApple) || ai ? null : false, cheap = cheapest(n, [...new Set(all.map(s => s.cat))], all.every(s => !s.refurb), apple);
    return { kind, title, why, pick, instead: cheap && !all.includes(cheap) && (!pick || cheap.price < pick.price) ? cheap : null };
  }
  // Same rules as reasons(), but a computer has to stand out from all the others to earn a reason
  function reasonsAll(n, all) {
    if (all.length === 2) return reasons(n, all[0], all[1]);
    const ai = n.job === "ai", r = all.map(s => rate(s, n)), out = all.map(() => []), ids = all.map((s, i) => i).filter(i => r[i].fit !== "no"), S = ids.map(i => all[i]), gb = v => v < 1 ? Math.round(v * 1000) + " GB" : v + " TB";
    if (ids.length > 1) {
      const give = (s, text) => { if (s) out[all.indexOf(s)].push(text); }, every = f => S.every(f), lap = s => s.cat === "laptop", tier = s => chip(s).tier;
      const only = f => { const l = S.filter(f); return l.length === 1 ? l[0] : null; };
      const top = (f, times, plus = 0) => { if (!every(f)) return null; const l = [...S].sort((x, y) => f(y) - f(x)); return f(l[0]) >= f(l[1]) * times + plus && f(l[0]) > f(l[1]) ? l[0] : null; };
      const P = [...S].sort((x, y) => x.price - y.price), gap = P[1].price - P[0].price;
      if (gap >= 40 && gap >= P[0].price * 0.04) give(P[0], `You want to spend the least. It costs ${money(Math.round(gap))} less than the next one`);
      give(only(inStock), `You want it soon. It was the only one of these in stock at ${D.STORE.name} when checked`);
      give(only(s => s.cat === "kit"), "It has to fit on a robot"); give(only(lap), "You need to carry it with you");
      if (!S.some(lap)) give(only(s => !!s.screen), "You don't have a monitor. The screen is built in");
      if (ai) {
        give(top(s => rate(s, n).tps, 1.4), "You want the fastest answers of these");
        const count = s => D.MODELS.filter(m => rate(s, n, m).meets).length, t = top(count, 1, 2); if (t) give(t, `You may want to run more or larger AI models later. It handles ${count(t)} of the ${D.MODELS.length} listed here`);
        give(only(D.isNvidia), "Your AI programs need NVIDIA graphics");
      }
      const mac = s => s.os === "macOS", win = s => s.os === "Windows";
      if (every(s => mac(s) || win(s))) { give(only(mac), "You prefer a Mac, or want it to work closely with an iPhone"); give(only(win), "You need programs that only run on Windows"); }
      if (every(win)) give(only(s => s.edition === "Pro"), "You need Windows Pro, which many workplaces ask for");
      const kits = every(s => s.cat === "kit"), best = Math.max(...S.map(tier)), lead = S.filter(s => tier(s) === best);
      if (kits) { if (lead.length === 1) give(lead[0], "You want the robot to think and react the fastest"); const t = top(s => s.ram, 1.5); if (t) give(t, `You plan to run larger AI models on the robot. It has the most memory, ${t.ram} GB`); }
      else {
        if (best >= 2 && lead.length === 1) give(lead[0], mac(lead[0]) ? "You want the strongest graphics of these, for video or 3D work" : "You want the strongest graphics of these, for games, video or 3D work");
        else if (best >= 2) { // several in the same class: only compare cards from one RTX series
          const L = lead.map(s => { const m = /^RTX (\d\d)(\d\d)( Ti)?/.exec(s.chip); return m && { s, series: m[1] + /Laptop/.test(s.chip), n: +m[2] + (m[3] ? 5 : 0) }; });
          if (L.every(Boolean) && new Set(L.map(x => x.series)).size === 1) { L.sort((x, y) => y.n - x.n); if (L[0].n > L[1].n) give(L[0].s, `You want the fastest graphics card of these, an ${L[0].s.gpu}`); }
        }
        if (!ai) { const t = top(s => s.ram, 1.5); if (t) give(t, `You keep a lot of programs or tabs open. It has the most memory, ${t.ram} GB`); }
        const t = top(s => s.ssd, 1.9); if (t) give(t, `You store a lot of files, photos or games. It has the most storage, ${gb(t.ssd)}`);
      }
      if (every(s => !!s.screen)) {
        if (every(lap)) { const big = top(s => s.screen, 1, 0.9), small = top(s => 100 - s.screen, 1, 0.9); if (big) give(big, `You want the biggest screen of these, ${big.screen}"`); if (small) give(small, `You want the smallest laptop to carry, ${small.screen}"`); }
        give(only(s => !!s.flip), "You want to use it like a tablet too"); if (!S.some(s => s.flip)) give(only(s => !!s.touch), "You want a touchscreen");
        if (every(s => !!s.panel)) give(only(s => s.panel === "OLED"), "You want the richest colors and darkest blacks. It's the only one with an OLED screen");
        const t = top(s => s.hz, 1, 45); if (t) give(t, `You want the smoothest motion in games, ${t.hz} Hz`);
      }
      if (!S.some(lap)) { if (every(s => s.cat === "mini" || s.cat === "desktop")) give(only(s => s.cat === "mini"), "You have little desk space"); give(only(s => s.cat === "desktop" && !D.isApple(s)), "You may want to upgrade parts later. Full-size desktops are the easiest to upgrade"); }
      give(only(s => !s.refurb), "You'd rather buy new than refurbished");
    }
    return all.map((s, i) => ({ no: r[i].fit === "no" ? r[i].key || r[i].reason || "Missing something this use needs" : "", only: r[i].fit !== "no" && ids.length === 1, list: out[i].slice(0, MOST) }));
  }
  // Which models each machine handles
  const reachAll = (n, all) => D.MODELS.map(m => ({ m, r: all.map(s => rate(s, n, m)) }));
  // Which models one machine handles and the other does not
  function reach(n, a, b) {
    return D.MODELS.map(m => ({ m, a: rate(a, n, m), b: rate(b, n, m) }));
  }
  function checks(s, n) {
    const out = [], c = chip(s);
    if (n.job === "ai") {
      if (s.os === "macOS") out.push("No NVIDIA CUDA. Fine for LM Studio and Ollama, a problem for some training tools.");
      if (/^R|^Radeon|^Ryzen/.test(s.chip) && c.kind !== "basic" && !/^RTX/.test(s.chip)) out.push("Uses AMD ROCm or Vulkan, not CUDA. Check that your software supports it.");
      if (c.kind === "unified") out.push("Memory is built in and can't be added later.");
      if (s.ssd && s.ssd < 1) out.push(`${s.ssd * 1000} GB of storage fills up fast with AI models.`);
    } else if (n.job === "make") {
      if (D.MAKE[n.model]?.tested && !D.isNvidia(s)) out.push("Picture and video tools such as ComfyUI support it, but makers publish figures for NVIDIA cards. Try it first if you can.");
      if (c.kind === "unified") out.push("Memory is built in and can't be added later.");
      if (s.ssd && s.ssd < 1) out.push(`${s.ssd * 1000} GB of storage fills up fast with AI models.`);
    } else if (c.kind === "unified") out.push("Memory is built in and can't be added later.");
    if (s.cat === "mini" && c.kind === "card" && !/^RTX 5070 Laptop/.test(s.chip)) out.push("The listing doesn't say whether the graphics are the laptop or desktop version. Laptop versions are slower.");
    if (n.job === "gaming" && n.game === "VR and simulators") out.push("If you use a VR headset, check that its maker supports this graphics chip.");
    if (n.job === "robot") {
      if (s.cat === "kit") out.push("A bare developer board. Robot parts, cameras and storage may be separate.");
      else if (s.os === "Windows" && n.task !== "kit") out.push(n.task === "sim" ? "Isaac Sim runs on Windows 11 or Ubuntu Linux." : "Most robotics tools are made for Ubuntu Linux. Plan to install it.");
      if (s.cat === "laptop" && n.task === "sim") out.push("Laptop graphics are slower than the desktop cards NVIDIA lists.");
    }
    if (s.vguess) out.push("The listing doesn't say how much graphics memory it has. It is rated as the 8 GB version.");
    if (D.isApple(s) && s.cpuBrand === "Intel") out.push("An older Mac with an Intel processor. It can't run the latest macOS.");
    if (/^Arc Pro/.test(s.chip) && n.job === "ai") out.push("Fewer AI programs support Intel graphics. Check that yours does.");
    if (!inStock(s)) out.push(s.open ? "Regular stock was sold out when checked, but an open box unit was listed." : "Out of stock when checked. Ask about other stores or the next delivery.");
    if (s.refurb) out.push("Refurbished. Check the warranty length.");
    if (/Windows 10/.test(s.osName)) out.push("Listed with Windows 10, which no longer gets free security updates. Plan to upgrade it to Windows 11.");
    if (s.os === "Not listed") out.push("No operating system is listed. It may need a Windows license.");
    if (s.cat === "laptop" && !s.eth) out.push("No wired network port is listed. An adapter may be needed.");
    if (s.arm && s.os === "Windows") out.push("Arm processor: check that every program you need runs on it.");
    if (s.os === "Linux") out.push("Ships with Linux, not Windows.");
    if (inStock(s) && parseInt(s.stock) <= 2) out.push(`Only ${s.stock} in stock.`);
    return out;
  }
  const api = { goal, levels, apart, jobName, money, round, chip, getModel, need, fastMemory, rate, GAME, getJob, inStock, have, cheapest, verdict, reasons, reach, label, verdictAll, reasonsAll, reachAll, join, checks, full };
  if (typeof module !== "undefined") module.exports = api; else root.ENGINE = api;
})(this);
