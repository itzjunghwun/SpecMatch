// Catalog: specs and prices from each maker's own website, read on 2026-12-17. Built from source/ by build-catalog.js.
// Model sizes: published GGUF file sizes on Hugging Face (GB = 10^9 bytes). Cache sizes: worked out from each model's config.json.
(function (root) {
  const CAPTURED = "December 17, 2026";

  const node = typeof module !== "undefined", { CHIPS } = node ? require("./chips.js") : { CHIPS: root.CHIPS }, CATALOG = node ? require("./catalog.js") : root.CATALOG;
  // Pages, and the kinds of product each one shows
  const PAGES = {
    desktop: { name: "Desktops", noun: "desktops", cats: ["desktop", "aio", "mini"] }, laptop: { name: "Laptops", noun: "laptops", cats: ["laptop"] },
    apple: { name: "Apple Desktops", noun: "Apple desktops", cats: ["desktop", "aio", "mini"], apple: true }, applelap: { name: "Apple Laptops", noun: "Apple laptops", cats: ["laptop"], apple: true },
    ai: { name: "AI Desktops", noun: "AI desktops", cats: ["desktop", "aio", "mini"], ai: true }, ailap: { name: "AI Laptops", noun: "AI laptops", cats: ["laptop"], ai: true },
    robot: { name: "AI Robotics", noun: "robotics computers", cats: ["kit", "desktop", "aio", "mini", "laptop"], ai: true, robot: true },
  };
  // Apple is its own department, so Macs have their own page. The AI pages mix both, because there the question is what runs the model.
  const isApple = s => s.brand === "Apple";
  const onPage = (k, s) => PAGES[k].cats.includes(s.cat) && (PAGES[k].ai || isApple(s) === !!PAGES[k].apple);
  // Computers with the fast memory that larger AI models need. Matched by family, so next year's Max or Ultra chip counts too.
  // This only labels and filters: it never hides a computer or changes its rating.
  const STORE = { name: "the demo store", short: "Demo store", sample: true }; // a pretend store: prices are the makers' own, stock numbers are samples. Set sample to false when real stock is connected
  const AI_KINDS = { "Apple Max and Ultra chips": "MacBook Pro, Mac Studio", "NVIDIA Spark": "Large shared memory", "AMD Ryzen AI Max": "Large shared memory", "16 GB+ graphics card": "Fastest when the model fits", "All other computers": "For smaller AI models" };
  const aiKind = s => /^M\d+ (Max|Ultra)/.test(s.chip) ? "Apple Max and Ultra chips" : /^(NVIDIA|Jetson)/.test(s.chip) ? "NVIDIA Spark" : /^Ryzen AI Max/.test(s.chip) ? "AMD Ryzen AI Max" : s.vram >= 16 ? "16 GB+ graphics card" : "All other computers";
  const isAISystem = s => aiKind(s) !== "All other computers";
  // What comes with it, where the maker says so. Every iMac ships with both (support.apple.com/148298, 148299 and 121556);
  // the 12-core M6 model's keyboard has Touch ID.
  const included = s => /iMac/.test(s.name) ? `Magic Keyboard${s.cpu === "Apple M6" && s.cores === 12 ? " with Touch ID" : ""} and Magic Mouse` : "";
  const TYPES = { desktop: "Desktop", aio: "All-in-one", mini: "Mini PC", laptop: "Laptop", kit: "Robotics kit" };
  const link = p => p.slug; // each product links to its maker's own page
  // Open box units of every color together, linked to the cheapest one
  const openBox = p => { const l = [p, ...(p.others || [])].filter(q => q.open).sort((x, y) => x.open.price - y.open.price); return l.length ? { n: l.reduce((t, q) => t + q.open.n, 0), price: l[0].open.price, url: link(l[0]) } : null; };
  // Prices, stock and open box units come from stock.js, which the page loads again on every refresh. Specs come from catalog.js.
  const STOCK = (node ? require("./stock.js") : root.STOCK) || { checked: null, items: {} };
  const now = p => { const t = STOCK.items[p.sku]; return t ? { ...p, open: null, ...t } : { ...p, stock: STOCK.checked ? "0" : p.stock, open: null }; }; // missing from the stock file means not for sale here
  const rows = CATALOG.flatMap(p => { // colors share a row only while they cost the same
    const { others, id, sku, stock, slug, color, ...rest } = p, by = new Map();
    for (const q of [{ id, sku, stock, slug, color }, ...(others || [])].map(q => now({ ...rest, ...q }))) { const k = q.price + "|" + q.was; by.set(k, [...(by.get(k) || []), q]); }
    return [...by.values()].map(g => { g.sort((x, y) => parseInt(y.stock) - parseInt(x.stock)); return { ...g[0], others: g.slice(1) }; });
  });
  const SYSTEMS = rows.map(p => ({ ...p, open: openBox(p), url: link(p), others: p.others.map(o => ({ ...o, url: link(o) })) }));
  // "today at 8:36 PM", so people can judge how fresh the numbers are
  const CHECKED = STOCK.checked && new Date(STOCK.checked), age = (t = new Date()) => CHECKED ? Math.round((new Date(t).setHours(0, 0, 0, 0) - new Date(CHECKED).setHours(0, 0, 0, 0)) / 864e5) : 99;
  const checkedText = t => { if (!CHECKED) return "on " + CAPTURED; const d = age(t), time = CHECKED.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }); return (d === 0 ? "today" : d === 1 ? "yesterday" : "on " + CHECKED.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })) + " at " + time; };
  const DATE = CHECKED ? CHECKED.toLocaleString("en-US", { month: "long", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" }) : CAPTURED;

  // total/active in billions of parameters. size = file GB per quality level. cache = bytes of context memory per token, cacheFixed in GB.
  const MODELS = [
    { id: "llama32-3b", uses: ["chat"], name: "Llama 3.2 3B", about: "Very small, a popular first try", total: 3.21, active: 3.21, size: { q4: 2.02, q6: 2.64, q8: 3.42 }, cache: 114688, max: 131072 },
    { id: "phi4-mini", uses: ["chat"], name: "Phi-4 Mini 3.8B", about: "Very small, quick answers", total: 3.84, active: 3.84, size: { q4: 2.49, q6: 3.16, q8: 4.08 }, cache: 131072, max: 131072 },
    { id: "qwen35-4b", uses: ["chat", "vision"], name: "Qwen3.5 4B", about: "Small, reads pictures", total: 4.21, active: 4.21, size: { q4: 2.74, q6: 3.53, q8: 4.48 }, cache: 32768, max: 262144 },
    { id: "llama-8b", uses: ["chat"], name: "Llama 3.1 8B", about: "Small general assistant", total: 8.03, active: 8.03, size: { q4: 4.92, q6: 6.6, q8: 8.54 }, cache: 131072, max: 131072 },
    { id: "deepseek-r1-8b", uses: ["chat"], name: "DeepSeek R1 8B", about: "Small, thinks step by step", total: 8.03, active: 8.03, size: { q4: 4.92, q6: 6.6, q8: 8.54 }, cache: 131072, max: 131072 },
    { id: "qwen3-8b", uses: ["chat"], name: "Qwen3 8B", about: "Small general assistant", total: 8.19, active: 8.19, size: { q4: 5.03, q6: 6.73, q8: 8.71 }, cache: 147456, max: 40960 },
    { id: "gemma4-e4b", uses: ["chat", "vision"], name: "Gemma 4 E4B", about: "Small, reads pictures", total: 7.52, active: 4.5, size: { q4: 4.98, q6: 7.07, q8: 8.19 }, cache: 16384, cacheFixed: 0.02, max: 131072 },
    { id: "qwen3-vl-8b", uses: ["vision"], name: "Qwen3-VL 8B", about: "Photos, screenshots and documents", total: 8.19, active: 8.19, size: { q4: 5.03, q6: 6.73, q8: 8.71 }, cache: 147456, max: 262144 },
    { id: "qwen35-9b", uses: ["chat", "vision", "agent"], name: "Qwen3.5 9B", about: "General use, reads pictures", total: 8.95, active: 8.95, size: { q4: 5.68, q6: 7.46, q8: 9.53 }, cache: 32768, max: 262144 },
    { id: "gemma4-12b", uses: ["chat", "vision"], name: "Gemma 4 12B", about: "General use, reads pictures", total: 11.91, active: 11.91, size: { q4: 7.12, q6: 9.79, q8: 12.67 }, cache: 16384, cacheFixed: 0.34, max: 262144 },
    { id: "gemma3-12b", uses: ["chat", "vision"], name: "Gemma 3 12B", about: "General use, reads pictures", total: 12.19, active: 12.19, size: { q4: 7.3, q6: 9.66, q8: 12.51 }, cache: 65536, cacheFixed: 0.34, max: 131072 },
    { id: "deepseek-r1-14b", uses: ["chat"], name: "DeepSeek R1 14B", about: "Thinks step by step", total: 14.77, active: 14.77, size: { q4: 8.99, q6: 12.12, q8: 15.7 }, cache: 196608, max: 131072 },
    { id: "gpt-oss-20b", uses: ["chat", "code", "agent"], name: "gpt-oss 20B", about: "Reasoning, runs on modest hardware", total: 20.9, active: 3.6, size: { q4: 11.62 }, cache: 24576, max: 131072 },
    { id: "mistral-small", uses: ["chat", "vision"], name: "Mistral Small 3.2 24B", about: "General use, reads pictures", total: 23.57, active: 23.57, size: { q4: 14.33, q6: 19.35, q8: 25.05 }, cache: 163840, max: 131072 },
    { id: "devstral-small", uses: ["code", "agent"], name: "Devstral Small 2 24B", about: "Coding agents", total: 23.57, active: 23.57, size: { q4: 14.33, q6: 19.35, q8: 25.06 }, cache: 163840, max: 393216 },
    { id: "qwen38-27b", uses: ["chat", "code", "agent"], name: "Qwen3.8 27B", about: "Coding and writing", total: 27.8, active: 27.8, size: { q4: 16.56, q6: 21.98, q8: 29.05 }, cache: 65536, max: 262144 },
    { id: "inkling2-mini", uses: ["chat", "vision", "agent"], name: "Inkling 2 Mini 26B", about: "New. Assistants and agents", total: 26.2, active: 5.4, size: { q4: 16.61 }, cache: 32768, cacheFixed: 0.17, max: 1048576 },
    { id: "gemma4-26b", uses: ["chat", "vision", "agent"], name: "Gemma 4 26B A4B", about: "General use with image input", total: 25.8, active: 4, size: { q4: 16.95, q6: 23.17, q8: 27.32 }, cache: 20480, cacheFixed: 0.21, max: 262144 },
    { id: "gemma4-31b", uses: ["chat", "vision", "agent"], name: "Gemma 4 31B", about: "Higher-quality writing, image input", total: 31.3, active: 31.3, size: { q4: 18.32, q6: 25.2, q8: 33.15 }, cache: 81920, cacheFixed: 0.84, max: 262144 },
    { id: "qwen3-coder-30b", uses: ["code", "agent"], name: "Qwen3 Coder 30B A3B", about: "Coding, fast", total: 30.53, active: 3, size: { q4: 18.56, q6: 25.09, q8: 32.48 }, cache: 98304, max: 262144 },
    { id: "qwen4-35b", uses: ["chat", "code", "agent"], name: "Qwen4 35B A3B", about: "Released this month. Fast, long documents", total: 56.8, active: 3, size: { q4: 35.18, q6: 50.95, q8: 62.43 }, cache: 20480, max: 1048576 },
    { id: "llama-70b", uses: ["chat"], name: "Llama 3.3 70B", about: "Large general model", total: 70.6, active: 70.6, size: { q4: 42.52, q6: 57.89, q8: 74.98 }, cache: 327680, max: 131072 },
    { id: "qwen3-coder-next", uses: ["code", "agent"], name: "Qwen3 Coder Next 80B", about: "Coding agents", total: 79.7, active: 3, size: { q4: 48.53, q6: 65.61, q8: 84.81 }, cache: 24576, max: 262144 },
    { id: "gpt-oss-120b", uses: ["chat", "code", "agent"], name: "gpt-oss 120B", about: "Strong reasoning, private documents", total: 116.8, active: 5.1, size: { q4: 62.77 }, cache: 36864, max: 131072 },
    { id: "qwen35-122b", uses: ["chat", "vision", "agent"], name: "Qwen3.5 122B A10B", about: "Large, reads pictures", total: 122.1, active: 10, size: { q4: 76.54, q6: 101.01, q8: 129.87 }, cache: 24576, max: 262144 },
    { id: "deepseek-v4-flash", uses: ["chat", "code", "agent"], name: "DeepSeek V4 Flash", about: "Near the top of what one desk can run", total: 284, active: 13, size: { q4: 155.1 }, cache: 88064, max: 1048576 },
  ];
  // What people want AI to do, most common first (sources in README). use: which models it shows. start: the model it begins on.
  // pace and context: sensible settings for that use, filled in when it is picked and free to change.
  const WANTS = {
    any: { name: "Anything" },
    learn: { name: "Answer questions and teach me", use: "chat", start: "gpt-oss-20b", pace: "chat", context: 32768 },
    chat: { name: "Write, edit and translate", use: "chat", start: "gpt-oss-20b", pace: "chat", context: 32768 },
    docs: { name: "Work with long or private files", use: "chat", long: true, start: "gpt-oss-20b", pace: "chat", context: 65536 },
    code: { name: "Write code", use: "code", start: "qwen3-coder-30b", pace: "agent", context: 65536 },
    agent: { name: "Do tasks for me (email, files)", use: "agent", start: "gpt-oss-20b", pace: "agent", context: 65536 },
    vision: { name: "Understand photos and screenshots", use: "vision", start: "gemma4-26b", pace: "chat", context: 32768 },
    image: { name: "Create and edit pictures", use: "image", start: "z-image" },
    video: { name: "Create short videos", use: "video", start: "wan22-5b" },
    speech: { name: "Turn speech into text", use: "speech", start: "whisper-turbo" },
  };
  // Picture, video and speech models. They don't work in tokens, and makers publish memory needs but no comparable speeds, so these are rated on memory.
  // gmem is graphics memory in GB: [a compressed version or settings that save memory, the maker's own figure]. Other figures are rules of thumb.
  const pic = { noKit: true, tested: true, ram: [16, 32], cores: [4, 6], ssd: [0.512, 1] };
  const MAKE = {
    "sdxl": { ...pic, use: "image", name: "Stable Diffusion XL", as: "creating pictures with Stable Diffusion XL", gmem: [6, 8], why: "Its maker says it works on graphics cards with 8 GB of memory. It is older, but still one of the most downloaded." },
    "flux2-klein": { ...pic, use: "image", name: "FLUX.2 klein 4B", as: "creating pictures with FLUX.2 klein", gmem: [8, 13], why: "Its maker lists about 8 GB of graphics memory in one place and about 13 GB in another, so 16 GB is the safe choice." },
    "z-image": { ...pic, use: "image", name: "Z-Image Turbo", as: "creating pictures with Z-Image Turbo", gmem: [10, 16], why: "Its maker says it fits graphics cards with 16 GB of memory. Compressed versions need less." },
    "qwen-image": { ...pic, use: "image", name: "Qwen-Image 2.1", as: "creating pictures with Qwen-Image 2.1", gmem: [10, 16], why: "The most downloaded picture model in December 2026. Its files need about 10 to 14 GB of graphics memory. The license covers research, not business use." },
    "flux2-dev": { ...pic, use: "image", name: "FLUX.2 dev", as: "creating pictures with FLUX.2 dev", ram: [32, 64], gmem: [24, 32], why: "High quality, but large. Its maker shows a compressed version on a 24 GB RTX 4090, and the full one needs a data center card." },
    "wan22-5b": { ...pic, use: "video", name: "Wan 2.2 5B", as: "creating short videos with Wan 2.2 5B", ram: [32, 64], cores: [6, 8], ssd: [1, 2], gmem: [16, 24], why: "Its maker asks for a graphics card with at least 24 GB of memory. Compressed versions need less. Each clip takes minutes." },
    "wan22-14b": { ...pic, use: "video", name: "Wan 2.2 14B", as: "creating short videos with Wan 2.2 14B", ram: [64, 128], cores: [8, 12], ssd: [1, 2], gmem: [24, 80], why: "Its maker asks for at least 80 GB of graphics memory. Compressed versions run on 24 GB cards, slowly." },
    "whisper-turbo": { noKit: true, use: "speech", name: "Whisper Turbo", as: "turning speech into text with Whisper Turbo", ram: [8, 16], cores: [4, 6], ssd: [0.256, 0.512], gmem: [0, 6], why: "For meetings, interviews and captions. Its maker lists about 6 GB of graphics memory. Without it, the processor does the work more slowly." },
    "whisper-large": { noKit: true, use: "speech", name: "Whisper Large", as: "turning speech into text with Whisper Large", ram: [16, 16], cores: [4, 6], ssd: [0.256, 0.512], gmem: [0, 10], why: "More accurate than Turbo and slower. Its maker lists about 10 GB of graphics memory. Without it, the processor does the work much more slowly." },
  };
  // Some AI programs only work with one maker's graphics
  const SOFTWARE = { any: "Any (Ollama, LM Studio)", cuda: "NVIDIA only (CUDA)", mlx: "Mac only (MLX)" };
  const isNvidia = s => /^(RTX|NVIDIA|Jetson)/.test(s.chip);
  // Robotics. gmem is graphics memory in GB, counting shared memory on NVIDIA Spark, Jetson and Macs. Sources:
  // sim: docs.isaacsim.omniverse.nvidia.com/latest/installation/requirements.html
  // live and large: github.com/NVIDIA/Isaac-GR00T, getting_started/hardware_recommendation.md
  // simple, vision and large: huggingface.co/docs/lerobot/main/hardware_guide
  // Where those pages give no figure for memory, cores or storage, the numbers are rules of thumb.
  const ROBOT = {
    kit: { name: "Put AI on a small robot", as: "putting AI on a small robot", kitOnly: true, nvidia: true, ram: [8, 8], gmem: [4, 4], cores: [4, 6], why: "This needs a small, low-power board that can ride on the robot, such as an NVIDIA Jetson kit. Pick another task to find desktops and laptops for simulation and training." },
    live: { name: "Run a large robot model live (GR00T)", as: "running a large robot model live", nvidia: true, live: true, ram: [16, 16], gmem: [16, 16], cores: [6, 8], why: "NVIDIA asks for graphics with at least 16 GB of memory and suggests 10 or more updates a second. It measured about 12 on the Jetson AGX Thor and about 7 on the AGX Orin." },
    sim: { name: "Simulate robots (Isaac Sim)", as: "simulating robots in Isaac Sim", nvidia: true, noKit: true, sim: true, ram: [32, 64], tier: [3, 3], gmem: [16, 16], cores: [4, 8], ssd: [0.128, 0.512], why: "NVIDIA's minimum is an RTX 4080 with 16 GB, 32 GB of memory and 4 processor cores. It suggests an RTX 5080, 64 GB of memory and 8 cores." },
    simple: { name: "Train simple robot skills", as: "training simple robot skills", nvidia: true, macOk: true, noKit: true, ram: [16, 32], gmem: [6, 8], cores: [6, 8], ssd: [0.512, 1], why: "Small models such as ACT need about 2 to 6 GB of graphics memory, so a gaming laptop can do it." },
    vision: { name: "Train robots to see and follow words", as: "training robots to see and follow words", nvidia: true, noKit: true, ram: [32, 32], tier: [2, 3], gmem: [12, 16], cores: [6, 8], ssd: [0.512, 1], why: "Models such as SmolVLA need about 10 to 16 GB of graphics memory. Hugging Face suggests an RTX 4080 or better." },
    large: { name: "Train large robot models (GR00T, pi0)", as: "training large robot models", nvidia: true, noKit: true, ram: [32, 64], gmem: [24, 40], cores: [8, 12], ssd: [1, 2], why: "These need about 24 to 40 GB of graphics memory, and NVIDIA asks for 40 GB or more for GR00T. Many people rent a cloud computer for this step." },
  };
  const QUALITY = { q4: "Standard (4-bit)", q6: "Higher (6-bit)", q8: "Highest (8-bit)" };
  const CONTEXTS = [[8192, "Short chats (8K)"], [32768, "Long chats, a few files (32K)"], [65536, "A report or small codebase (64K)"], [131072, "Large codebase (128K)"]];
  const PACE = { chat: { label: "Chatting back and forth", tps: 15 }, agent: { label: "AI works on its own (agents)", tps: 40 }, batch: { label: "Overnight or in the background", tps: 2 } };
  // Each person chatting at the same moment needs their own working memory, and a share of the speed
  const USERS = [[1, "Just me"], [3, "2 or 3 people"], [8, "A team, up to 8"]];

  // Rules of thumb for everything that isn't a language model. [minimum, recommended]. ssd is in TB.
  const JOBS = {
    everyday: { name: "Home, web and streaming", ram: [8, 16], tier: [0, 0], cores: [4, 4], ssd: [0.128, 0.256] },
    school: { name: "School or college", ram: [8, 16], tier: [0, 0], cores: [4, 6], ssd: [0.256, 0.512] },
    business: { name: "Business and office", ram: [8, 16], tier: [0, 0], cores: [4, 6], ssd: [0.256, 0.512], pro: true },
    dev: { name: "Software development", ram: [16, 32], tier: [0, 0], cores: [6, 8], ssd: [0.512, 1] },
    video: { name: "Photo and video editing", ram: [16, 32], tier: [1, 2], cores: [6, 8], ssd: [0.512, 1] },
    cad: { name: "CAD, 3D and rendering", ram: [32, 64], tier: [2, 3], cores: [6, 8], ssd: [0.512, 1], os: "Windows", osWhy: "SolidWorks, Revit and 3ds Max are Windows-only" },
    gaming: { name: "Gaming", os: "Windows", osWhy: "many games, and most anti-cheat systems, need Windows" },
  };
  // Gaming is rated against one of these, lightest first. "New games at 1080p" is used until the shopper picks one.
  // Rules of thumb, checked against published requirements where there are any: Epic for Fortnite, Microsoft for
  // Flight Simulator 2024 (16 GB minimum, 32 GB recommended), Meta for PC VR (RTX 20 series or better, 16 GB).
  // No game titles on purpose: titles date quickly and would read as a promise that a certain game runs well.
  const GAMES = {
    "Light games": { hint: "Browser, puzzle and older games", ram: [8, 16], tier: [0, 0], cores: [4, 4], ssd: [0.128, 0.256], os: null },
    "Online multiplayer": { hint: "Fast, competitive games", ram: [8, 16], tier: [0, 1], cores: [4, 6], ssd: [0.256, 0.512] },
    "New games at 1080p": { hint: "Standard screens", ram: [16, 16], tier: [1, 2], cores: [6, 6], ssd: [0.512, 1] },
    "New games at 1440p": { hint: "Sharper screens", ram: [16, 32], tier: [2, 3], cores: [6, 6], ssd: [0.512, 1] },
    "New games at 4K and up": { hint: "Sharpest screens", ram: [16, 32], tier: [3, 3], vram: [12, 16], cores: [6, 8], ssd: [0.512, 1] },
    "VR and simulators": { hint: "Headsets, flying and racing", ram: [16, 32], tier: [2, 3], cores: [6, 8], ssd: [0.512, 1] },
  };
  // What a mini PC is built from, in one line. The processor's own suffix says which kind it is:
  // T is Intel's low-power desktop range; H, HX, HS, U and V are laptop ranges, as are the Core Ultra 300 and Core 300 series.
  function inside(s) {
    if (s.cat !== "mini") return "";
    const c = CHIPS[s.chip], cpu = /^Apple/.test(s.cpu) ? "the same Apple chip family as a MacBook" : /^NVIDIA/.test(s.cpu) ? "one NVIDIA chip for processor and graphics"
      : /^Ryzen AI Max/.test(s.cpu) ? "one large AMD chip for processor and graphics" : /T$/.test(s.cpu) ? "a low-power desktop processor" : /^Core Ultra \d 2\d5$/.test(s.cpu) ? "a full desktop processor" : /^N\d/.test(s.cpu) ? "an entry-level low-power processor" : "a laptop processor";
    const gfx = c.kind === "card" ? ` and separate ${s.gpu} graphics` : c.kind === "unified" ? "" : " and built-in graphics";
    const mem = c.kind === "unified" ? ". Memory is shared and can't be added later" : s.lp ? ". Memory usually can't be upgraded" : "";
    return `Small case with ${cpu}${gfx}${mem}.`;
  }
  const api = { STORE, PAGES, isApple, onPage, included, AI_KINDS, aiKind, isAISystem, TYPES, STOCK, DATE, age, checkedText, CHIPS, SYSTEMS, MODELS, MAKE, USERS, QUALITY, CONTEXTS, PACE, JOBS, GAMES, WANTS, SOFTWARE, isNvidia, ROBOT, inside };
  if (typeof module !== "undefined") module.exports = api; else root.DATA = api;
})(this);
