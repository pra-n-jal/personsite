import { PRNG, hashChunk, hashString } from "./math";

export const CHUNK_WIDTH = 1600;
export const WALL_HEIGHT = 1080;

export const PALETTE = {
  black: "#080808",
  paper: "#E8E3D7",
  cobalt: "#1749E8",
  darkGrey: "#2c2b29",
  midGrey: "#6a6864",
  lightGrey: "#a8a59e",
};

const ARCHETYPES = [
  "monumental",
  "archival_crowds",
  "constructivist_void",
  "technical_apparatus",
  "ruined_facade",
] as const;

type Archetype = (typeof ARCHETYPES)[number];

export type ChunkElement =
  | { type: "fold_crease"; x: number; y: number; w: number; h: number; axis: "h" | "v" }
  | {
      type: "black_field";
      x: number;
      y: number;
      w: number;
      h: number;
      stepped: { cutX: "left" | "right"; cutW: number; cutH: number } | null;
    }
  | {
      type: "diagram";
      subType: "waveform" | "celestial" | "moon_phases" | "typography" | "ledger";
      x: number;
      y: number;
      w: number;
      h: number;
      seed: number;
    }
  | { type: "cobalt_bar"; orientation: "horizontal" | "vertical"; x: number; y: number; w: number; h: number }
  | { type: "cobalt_shape"; shape: "rect"; x: number; y: number; w: number; h: number }
  | { type: "cobalt_shape"; shape: "circle"; x: number; y: number; radius: number }
  | { type: "cobalt_line"; x1: number; y1: number; x2: number; y2: number; lineWidth: number }
  | { type: "redaction"; x: number; y: number; w: number; h: number; angle: number }
  | { type: "stamp"; text: string; x: number; y: number; angle: number; isCobalt: boolean }
  | { type: "tape"; x: number; y: number; w: number; h: number; angle: number }
  | { type: "scratch"; x: number; y: number; len: number; angle: number; isWhite: boolean; width: number }
  | { type: "static_mark"; x: number; y: number; size: number; isCobalt: boolean };

export interface WallChunk {
  index: number;
  worldX: number;
  width: number;
  height: number;
  archetype: Archetype;
  elements: ChunkElement[];
}

export class CollageComposer {
  private cache = new Map<number, WallChunk>();
  private maxCache = 24;
  private pageSalt: number;

  constructor(pageName: string) {
    this.pageSalt = hashString(pageName);
  }

  getChunk(index: number): WallChunk {
    let chunk = this.cache.get(index);
    if (!chunk) {
      chunk = this.buildChunk(index);
      this.cache.set(index, chunk);
      if (this.cache.size > this.maxCache) {
        const oldest = this.cache.keys().next().value;
        if (oldest !== undefined) this.cache.delete(oldest);
      }
    }
    return chunk;
  }

  private buildChunk(index: number): WallChunk {
    const rng = new PRNG(hashChunk(index, this.pageSalt));
    const worldX = index * CHUNK_WIDTH;
    const elements: ChunkElement[] = [];
    const archetype = rng.choice(ARCHETYPES) || "monumental";

    // Continuous crease lines linking across chunk borders
    elements.push(
      { type: "fold_crease", x: 0, y: 280, w: CHUNK_WIDTH, h: 2, axis: "h" },
      { type: "fold_crease", x: 0, y: 720, w: CHUNK_WIDTH, h: 2, axis: "h" },
      { type: "fold_crease", x: CHUNK_WIDTH * 0.5, y: 0, w: 2, h: WALL_HEIGHT, axis: "v" }
    );

    this.addBlackFields(elements, rng, archetype);
    this.addDiagrams(elements, rng, archetype);
    this.addCobaltGeometry(elements, rng);
    this.addStampsAndRedactions(elements, rng);
    this.addTapeAndDistress(elements, rng, archetype);
    this.addScratchesAndDust(elements, rng);

    return {
      index,
      worldX,
      width: CHUNK_WIDTH,
      height: WALL_HEIGHT,
      archetype,
      elements,
    };
  }

  private addBlackFields(elements: ChunkElement[], rng: PRNG, archetype: Archetype) {
    let count = rng.rangeInt(2, 3);
    if (archetype === "constructivist_void") count = 4;
    if (archetype === "archival_crowds") count = 2;

    for (let f = 0; f < count; f++) {
      let x: number, y: number, w: number, h: number;
      if (f === 0) {
        w = rng.range(380, 680);
        h = rng.range(440, 760);
        x = rng.choice([rng.range(40, 180), rng.range(CHUNK_WIDTH - w - 180, CHUNK_WIDTH - w - 40)]) ?? 80;
        y = rng.range(120, 260);
      } else if (f === 1) {
        w = rng.range(260, 480);
        h = rng.range(220, 440);
        x = rng.range(180, CHUNK_WIDTH - w - 120);
        y = rng.choice([rng.range(40, 100), rng.range(WALL_HEIGHT - h - 120, WALL_HEIGHT - h - 40)]) ?? 80;
      } else {
        w = rng.range(160, 360);
        h = rng.range(300, 600);
        x = rng.range(100, CHUNK_WIDTH - w - 100);
        y = rng.range(180, 480);
      }

      elements.push({
        type: "black_field",
        x,
        y,
        w,
        h,
        stepped: rng.chance(0.4)
          ? {
              cutX: rng.choice(["left", "right"] as const) || "left",
              cutW: rng.range(60, 160),
              cutH: rng.range(80, 200),
            }
          : null,
      });
    }
  }

  private addDiagrams(elements: ChunkElement[], rng: PRNG, archetype: Archetype) {
    const types = ["waveform", "celestial", "moon_phases", "typography", "ledger"] as const;
    let count = rng.rangeInt(2, 3);
    if (archetype === "technical_apparatus") count = rng.rangeInt(3, 5);
    if (archetype === "constructivist_void") count = 1;

    const chosen: (typeof types)[number][] = [];
    for (let i = 0; i < count; i++) {
      const t = rng.choice(types);
      if (t && !chosen.includes(t)) chosen.push(t);
    }

    for (const dt of chosen) {
      const seed = rng.rangeInt(1000, 999999);
      if (dt === "waveform") {
        const w = rng.range(280, 440);
        const h = rng.range(120, 180);
        elements.push({ type: "diagram", subType: "waveform", x: rng.range(60, CHUNK_WIDTH - w - 60), y: rng.range(260, 680), w, h, seed });
      } else if (dt === "celestial") {
        const size = rng.range(180, 280);
        elements.push({ type: "diagram", subType: "celestial", x: rng.range(120, CHUNK_WIDTH - size - 120), y: rng.range(120, 640), w: size, h: size, seed });
      } else if (dt === "moon_phases") {
        const w = rng.range(70, 95);
        const h = rng.range(240, 360);
        elements.push({ type: "diagram", subType: "moon_phases", x: rng.range(60, CHUNK_WIDTH - w - 40), y: rng.range(200, 600), w, h, seed });
      } else if (dt === "typography") {
        const w = rng.range(150, 240);
        const h = rng.range(200, 360);
        elements.push({ type: "diagram", subType: "typography", x: rng.range(80, CHUNK_WIDTH - w - 80), y: rng.range(100, WALL_HEIGHT - h - 100), w, h, seed });
      } else if (dt === "ledger") {
        const w = rng.range(160, 240);
        const h = rng.range(160, 260);
        elements.push({ type: "diagram", subType: "ledger", x: rng.range(100, CHUNK_WIDTH - w - 100), y: rng.range(380, WALL_HEIGHT - h - 80), w, h, seed });
      }
    }
  }

  private addCobaltGeometry(elements: ChunkElement[], rng: PRNG) {
    const hBarW = rng.range(700, 1400);
    const hBarH = rng.range(14, 28);
    elements.push({
      type: "cobalt_bar",
      orientation: "horizontal",
      x: rng.range(-150, CHUNK_WIDTH - hBarW + 200),
      y: rng.range(160, 580),
      w: hBarW,
      h: hBarH,
    });

    if (rng.chance(0.45)) {
      const b2W = rng.range(320, 720);
      elements.push({
        type: "cobalt_bar",
        orientation: "horizontal",
        x: rng.range(60, CHUNK_WIDTH - b2W - 60),
        y: rng.range(180, 750),
        w: b2W,
        h: rng.range(12, 22),
      });
    }

    const vBarW = rng.range(20, 50);
    const vBarH = rng.range(380, 700);
    elements.push({
      type: "cobalt_bar",
      orientation: "vertical",
      x: rng.range(200, CHUNK_WIDTH - vBarW - 150),
      y: rng.range(120, 420),
      w: vBarW,
      h: vBarH,
    });

    if (rng.chance(0.75)) {
      const sqW = rng.range(60, 140);
      const sqH = rng.range(60, 160);
      elements.push({
        type: "cobalt_shape",
        shape: "rect",
        x: rng.range(150, CHUNK_WIDTH - sqW - 150),
        y: rng.choice([rng.range(60, 180), rng.range(WALL_HEIGHT - sqH - 180, WALL_HEIGHT - sqH - 60)]) ?? 100,
        w: sqW,
        h: sqH,
      });
    }

    if (rng.chance(0.65)) {
      elements.push({
        type: "cobalt_shape",
        shape: "circle",
        x: rng.range(100, CHUNK_WIDTH - 100),
        y: rng.range(180, 650),
        radius: rng.range(14, 30),
      });
    }

    if (rng.chance(0.8)) {
      const lineY = rng.range(100, WALL_HEIGHT - 100);
      elements.push({
        type: "cobalt_line",
        x1: rng.range(100, 300),
        y1: lineY,
        x2: rng.range(CHUNK_WIDTH - 400, CHUNK_WIDTH - 50),
        y2: lineY,
        lineWidth: 1.5,
      });
    }
  }

  private addStampsAndRedactions(elements: ChunkElement[], rng: PRNG) {
    const redactionCount = rng.rangeInt(2, 5);
    for (let r = 0; r < redactionCount; r++) {
      const rw = rng.range(60, 220);
      const rh = rng.range(10, 24);
      elements.push({
        type: "redaction",
        x: rng.range(100, CHUNK_WIDTH - rw - 100),
        y: rng.range(150, WALL_HEIGHT - rh - 150),
        w: rw,
        h: rh,
        angle: rng.jitter(0.015),
      });
    }

    const stampLabels = [
      "FIG. 14 — REF",
      "OBSERVATION PROTOCOL — ARCHIV 1904",
      "SEKTOR 09 / KODEX",
      "TABULA VIII",
      "ARCHIV-NR. 842-B",
      "FRAGMENTUM C",
      "EXP. 409 [REDACTED]",
      "SERIES B — 1928",
    ];

    const stampCount = rng.rangeInt(1, 3);
    for (let s = 0; s < stampCount; s++) {
      elements.push({
        type: "stamp",
        text: rng.choice(stampLabels) || "TABULA VIII",
        x: rng.range(120, CHUNK_WIDTH - 250),
        y: rng.range(100, WALL_HEIGHT - 100),
        angle: rng.jitter(0.04),
        isCobalt: rng.chance(0.3),
      });
    }
  }

  private addTapeAndDistress(elements: ChunkElement[], rng: PRNG, archetype: Archetype) {
    let count = rng.rangeInt(2, 4);
    if (archetype === "ruined_facade") count = rng.rangeInt(4, 7);

    for (let t = 0; t < count; t++) {
      const tw = rng.range(60, 110);
      const th = rng.range(18, 28);
      elements.push({
        type: "tape",
        x: rng.range(80, CHUNK_WIDTH - tw - 80),
        y: rng.range(120, WALL_HEIGHT - th - 120),
        w: tw,
        h: th,
        angle: rng.range(-0.18, 0.18),
      });
    }
  }

  private addScratchesAndDust(elements: ChunkElement[], rng: PRNG) {
    const scratchCount = rng.rangeInt(3, 7);
    for (let s = 0; s < scratchCount; s++) {
      elements.push({
        type: "scratch",
        x: rng.range(40, CHUNK_WIDTH - 100),
        y: rng.range(80, WALL_HEIGHT - 80),
        len: rng.range(80, 260),
        angle: rng.range(-0.35, 0.35),
        isWhite: rng.chance(0.55),
        width: rng.range(0.6, 1.4),
      });
    }

    const tickCount = rng.rangeInt(2, 4);
    for (let t = 0; t < tickCount; t++) {
      elements.push({
        type: "static_mark",
        x: rng.range(60, CHUNK_WIDTH - 60),
        y: rng.range(60, WALL_HEIGHT - 60),
        size: rng.range(8, 16),
        isCobalt: rng.chance(0.35),
      });
    }
  }
}
