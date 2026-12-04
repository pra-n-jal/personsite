// Mulberry32 seeded PRNG - deterministic generator for chunk layouts
export class PRNG {
  private s: number;

  constructor(seed = 0x6d2b79f5) {
    this.s = seed >>> 0;
  }

  next(): number {
    let t = (this.s += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  range(min: number, max: number): number {
    return min + this.next() * (max - min);
  }

  rangeInt(min: number, max: number): number {
    return Math.floor(min + this.next() * (max - min + 1));
  }

  choice<T>(arr: readonly T[]): T | null {
    if (!arr?.length) return null;
    return arr[(this.next() * arr.length) | 0];
  }

  chance(p: number): boolean {
    return this.next() < p;
  }

  jitter(amount = 1): number {
    return (this.next() * 2 - 1) * amount;
  }
}

// 32-bit integer hash for coordinate space (works smoothly with negative indices)
export function hashChunk(x: number, pageSalt = 0): number {
  let h = ((x | 0) + (pageSalt | 0) * 10007) * 0x45d9f3b + 0x27d4eb2d;
  h = ((h >>> 16) ^ h) * 0x45d9f3b;
  h = (h >>> 16) ^ h;
  return h >>> 0;
}

export function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
