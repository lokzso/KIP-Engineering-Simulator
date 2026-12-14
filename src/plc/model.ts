import type { Project } from "../core/library";
import type { Runtime } from "../core/engine";
export const operations = [
  "OUT",
  "SET",
  "RESET",
  "TON",
  "TOF",
  "CTU",
  "ADD",
  "SUB",
  "MUL",
] as const;
export const conditions = ["NO", "NC", "≥", "≤", "="] as const;
export type Rung = {
  input: string;
  condition: (typeof conditions)[number];
  threshold: number;
  op: (typeof operations)[number];
  target: string;
  param: number;
};
export type Plc = {
  values: Record<string, number>;
  elapsed: number[];
  last: boolean[];
  tick: number;
};
export const reset = (): Plc => ({
  values: {},
  elapsed: [],
  last: [],
  tick: 0,
});
export const rung = (): Rung => ({
  input: "LEVEL",
  condition: "≥",
  threshold: 75,
  target: "M0",
  op: "OUT",
  param: 1000,
});
export function condition(r: Rung, v: number) {
  return r.condition === "NO"
    ? !!v
    : r.condition === "NC"
      ? !v
      : r.condition === "≥"
        ? v >= r.threshold
        : r.condition === "≤"
          ? v <= r.threshold
          : r.threshold === v;
}
/** Один дискретный цикл 100 мс. Входы фиксируются в начале, выходы применяются после последней ступени. */
export function scan(p: Project, s: Runtime): Plc {
  const prev = s.plc,
    values: Record<string, number> = { ...prev.values, LEVEL: p.level ?? 50 };
  for (const c of p.parts)
    if (c.kind === "di") values[c.id] = Number(s.active.includes(c.id));
  const elapsed: number[] = [],
    last: boolean[] = [];
  p.program?.forEach((r, i) => {
    const v = values[r.input] ?? 0,
      yes = condition(r, v),
      n = r.param;
    const old = prev.elapsed[i] ?? 0;
    let value = values[r.target] ?? 0;
    switch (r.op) {
      case "OUT":
        value = Number(yes);
        break;
      case "SET":
        if (yes) value = 1;
        break;
      case "RESET":
        if (yes) value = 0;
        break;
      case "TON":
        elapsed[i] = yes ? old + 100 : 0;
        value = Number(yes && elapsed[i] >= n);
        break;
      case "TOF":
        elapsed[i] = yes ? n : Math.max(0, old - 100);
        value = Number(yes || elapsed[i] > 0);
        break;
      case "CTU":
        elapsed[i] = old + Number(yes && !prev.last[i]);
        value = Number(elapsed[i] >= n);
        break;
      case "ADD":
      case "SUB":
      case "MUL":
        if (yes)
          value = r.op === "ADD" ? v + n : r.op === "SUB" ? v - n : v * n;
    }
    last[i] = yes;
    values[r.target] = Number.isFinite(value) ? value : 0;
  });
  return { values, elapsed, last, tick: prev.tick + 1 };
}
