(function (root) {
  // Graphics / unified chips. bw = memory bandwidth in GB/s. tier: 0 basic, 1 light, 2 mid, 3 high, 4 top.
  // kind: "card" = its own memory, "unified" = shares system memory, "basic" = integrated, AI runs from system RAM.
  const CHIPS = {
    "RTX 5090": { kind: "card", vram: 32, bw: 1792, tier: 4 },
    "RTX 5080": { kind: "card", vram: 16, bw: 960, tier: 3 },
    "RTX 5070 Ti": { kind: "card", vram: 16, bw: 896, tier: 3 },
    "RTX 5070": { kind: "card", vram: 12, bw: 672, tier: 3 },
    "RTX 5060 Ti 16GB": { kind: "card", vram: 16, bw: 448, tier: 2 },
    "RTX 5060": { kind: "card", vram: 8, bw: 448, tier: 2 },
    "RX 9070 XT": { kind: "card", vram: 16, bw: 640, tier: 3 },
    "RX 9060 XT 16GB": { kind: "card", vram: 16, bw: 320, tier: 2 },
    "RX 7600": { kind: "card", vram: 8, bw: 288, tier: 2 },
    "RTX 3050": { kind: "card", vram: 6, bw: 168, tier: 1 }, "RX 6400": { kind: "card", vram: 4, bw: 128, tier: 1 },
    "Radeon AI PRO R9700": { kind: "card", vram: 32, bw: 640, tier: 3 },
    "RTX 5090 Laptop": { kind: "card", vram: 24, bw: 896, tier: 4 },
    "RTX 5080 Laptop": { kind: "card", vram: 16, bw: 896, tier: 3 },
    "RTX 5070 Ti Laptop": { kind: "card", vram: 12, bw: 672, tier: 3 },
    "RTX 5070 Laptop": { kind: "card", vram: 8, bw: 384, tier: 2 },
    "RTX 5060 Laptop": { kind: "card", vram: 8, bw: 384, tier: 2 },
    "A18 Pro": { kind: "unified", bw: 60, tier: 1 }, "M5 Ultra": { kind: "unified", bw: 1200, tier: 4 }, "M1": { kind: "unified", bw: 68, tier: 1 }, "M4": { kind: "unified", bw: 120, tier: 1 }, "M5": { kind: "unified", bw: 153, tier: 1 },
    "M6": { kind: "unified", bw: 170, tier: 1 }, "M5 Pro": { kind: "unified", bw: 307, tier: 2 }, "M4 Pro": { kind: "unified", bw: 273, tier: 2 },
    "M5 Max 32-core": { kind: "unified", bw: 460, tier: 3 }, "M5 Max 40-core": { kind: "unified", bw: 614, tier: 3 },
    "Ryzen AI Max+ 395": { kind: "unified", bw: 256, tier: 2 }, "Ryzen AI Max+ 392": { kind: "unified", bw: 256, tier: 2 },
    "Ryzen AI Max+ PRO 495": { kind: "unified", bw: 273, tier: 2 },
    "NVIDIA GB10": { kind: "unified", bw: 273, tier: 2 }, "NVIDIA RTX Spark": { kind: "unified", bw: 300, tier: 2 },
    "Jetson Orin Nano Super": { kind: "unified", bw: 102, tier: 1 }, "Jetson AGX Orin": { kind: "unified", bw: 205, tier: 1 }, "Jetson AGX Thor": { kind: "unified", bw: 273, tier: 2 },
    "Basic graphics": { kind: "basic", tier: 0 },
    "RTX 5060 Ti 8GB": { kind: "card", vram: 8, bw: 448, tier: 2 },
    "RTX 5070 Laptop 12GB": { kind: "card", vram: 12, bw: 384, tier: 3 }, "RTX 5050 Laptop": { kind: "card", vram: 8, bw: 384, tier: 1 },
    "RTX 4070 Laptop": { kind: "card", vram: 8, bw: 256, tier: 2 }, "RTX 2050 Laptop": { kind: "card", vram: 4, bw: 112, tier: 1 },
    "RTX PRO 2000 Laptop": { kind: "card", vram: 8, bw: 384, tier: 2 }, "Arc Pro B70": { kind: "card", vram: 32, bw: 608, tier: 2 },
    "RTX 4050 Laptop": { kind: "card", vram: 6, bw: 192, tier: 1 },
    "Better built-in graphics": { kind: "basic", tier: 1 },
  };
  if (typeof module !== "undefined") module.exports = { CHIPS }; else root.CHIPS = CHIPS;
})(this);
