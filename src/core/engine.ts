import { reset, type Plc } from "../plc/model";
import { level } from "../process/model";
import {
  coil,
  contact,
  library,
  pin,
  protection,
  type Part,
  type Project,
} from "./library";

/** Идеальные соединения и независимые электрические острова. */
class Sets {
  parent = new Map<string, string>();
  get(a: string): string {
    const b = this.parent.get(a);
    if (!b || b === a) return a;
    const root = this.get(b);
    this.parent.set(a, root);
    return root;
  }
  join(a: string, b: string) {
    this.parent.set(this.get(a), this.get(b));
  }
}
export type Runtime = {
  plc: Plc;
  pressed: string[];
  active: string[];
  tripped: string[];
  off: string[];
};
export const idle = (): Runtime => ({
  plc: reset(),
  pressed: [],
  active: [],
  tripped: [],
  off: [],
});
export function closed(p: Part, s: Runtime, litres = 50) {
  if (p.kind === "do") return !!s.plc.values[p.id];
  if (p.kind === "float") return litres >= p.limit;
  if (contact(p))
    return !!p.link && s.active.includes(p.link) !== (p.kind === "nc");
  if (protection(p)) return !s.tripped.includes(p.id) && !s.off.includes(p.id);
  return (
    p.kind === "terminal" ||
    (p.kind === "button" && s.pressed.includes(p.id)) ||
    (p.kind === "stop" && !s.pressed.includes(p.id))
  );
}
type Branch = { a: string; b: string; r: number; v: number; id: string };
export type Shunt = { a: string; b: string; r: number };
const short = "Короткое замыкание или конфликт источников. Проверьте проводку.";
function eliminate(m: number[][]) {
  const n = m.length;
  for (let i = 0; i < n; i++) {
    let k = i;
    for (let j = i + 1; j < n; j++)
      if (Math.abs(m[j][i]) > Math.abs(m[k][i])) k = j;
    [m[i], m[k]] = [m[k], m[i]];
    const d = m[i][i];
    if (Math.abs(d) < 1e-13)
      throw Error(
        Math.abs(m[i][n]) > 1e-8
          ? short
          : "Зависимые источники. Токи не определены.",
      );
    for (let j = i; j <= n; j++) m[i][j] /= d;
    for (let j = 0; j < n; j++)
      if (j !== i) {
        const f = m[j][i];
        if (f) for (let t = i; t <= n; t++) m[j][t] -= m[i][t] * f;
      }
  }
  return m.map((row) => row[n]);
}
type Solution = {
  current: Record<string, number>;
  voltage: (a: string, b: string) => number | undefined;
  net: (a: string) => string;
  potential: (a: string) => number | undefined;
};
function network(
  project: Project,
  s: Runtime,
  shunt?: Shunt,
  test?: Shunt,
  excluded: string[] = [],
): Solution {
  const net = new Sets(),
    islands = new Sets();
  const pins = project.parts.flatMap((p) =>
    library[p.kind].pins.map((_, i) => pin(p, i)),
  );
  for (const w of project.wires)
    if (!w.broken && w.id !== project.fault) net.join(w.a, w.b);
  const raw: Branch[] = [];
  for (const p of project.parts) {
    const a = pin(p),
      b = pin(p, 1);
    if (p.kind === "supply" || p.kind === "ac" || p.kind === "analog") {
      if (!test)
        raw.push({
          a,
          b,
          id: p.id,
          v: p.kind === "analog" ? level(project) / 10 : p.volts,
          r: 0,
        });
    } else if (protection(p) && !closed(p, s)) continue;
    else if (p.ohms) raw.push({ a, b, r: p.ohms, v: 0, id: p.id });
    else if (closed(p, s, level(project))) net.join(a, b);
  }
  if (shunt) raw.push({ ...shunt, v: 0, id: "meter" });
  const branches = raw.map((e) => ({ ...e, a: net.get(e.a), b: net.get(e.b) }));
  for (const e of branches) islands.join(e.a, e.b);
  const group = (a: string) => islands.get(net.get(a));
  const sources = branches.filter((e) => !e.r);
  const ref = new Map<string, string>();
  const live = new Set<string>();
  for (const e of sources) {
    if (e.a === e.b) throw Error(short);
    ref.set(group(e.b), e.b);
    live.add(group(e.b));
  }
  for (const a of pins) if (!ref.has(group(a))) ref.set(group(a), net.get(a));
  const nodes = [...new Set(pins.map((a) => net.get(a)))].filter(
    (a) => ref.get(group(a)) !== a,
  );
  const index = new Map(nodes.map((a, i) => [a, i]));
  const at = (a: string) => index.get(net.get(a)) ?? -1;
  const n = nodes.length + sources.length;
  const m = Array.from({ length: n }, () => Array<number>(n + 1).fill(0));
  function add(i: number, j: number, v: number) {
    if (i >= 0 && j >= 0) m[i][j] += v;
  }
  for (const e of branches) {
    const i = at(e.a),
      j = at(e.b);
    if (e.r) {
      const g = 1 / e.r;
      add(i, i, g);
      add(j, j, g);
      add(i, j, -g);
      add(j, i, -g);
    } else {
      const k = nodes.length + sources.indexOf(e);
      add(i, k, 1);
      add(k, i, 1);
      add(j, k, -1);
      add(k, j, -1);
      add(k, n, e.v);
    }
  }
  const loops = test
    ? []
    : project.parts.filter(
        (p) =>
          p.kind === "transmitter" &&
          !excluded.includes(p.id) &&
          group(pin(p)) === group(pin(p, 1)),
      );
  const demand = (4 + level(project) * 0.16) / 1000;
  for (const c of loops) {
    add(at(pin(c)), n, -demand);
    add(at(pin(c, 1)), n, demand);
  }
  if (test) {
    add(at(test.a), n, 1);
    add(at(test.b), n, -1);
  }
  const x = eliminate(m);
  const potential = (a: string) => x[at(a)] ?? 0;
  const voltage = (a: string, b: string) =>
    pins.includes(a) && pins.includes(b) && group(a) === group(b)
      ? potential(a) - potential(b)
      : undefined;
  const current: Record<string, number> = {};
  const dropouts = loops.filter(
    (c) => potential(pin(c)) - potential(pin(c, 1)) < 8 - 1e-9,
  );
  if (dropouts.length)
    return network(project, s, shunt, test, [
      ...excluded,
      ...dropouts.map((c) => c.id),
    ]);
  for (const c of project.parts)
    if (c.kind === "transmitter")
      current[c.id] = loops.includes(c) ? demand : 0;
  for (const e of branches)
    current[e.id] = e.r
      ? (potential(e.a) - potential(e.b)) / e.r
      : x[nodes.length + sources.indexOf(e)];
  return {
    current,
    voltage,
    net: (a: string) => net.get(a),
    potential: (a: string) => (live.has(group(a)) ? potential(a) : undefined),
  };
}
/** Установившийся DC. Между разными островами напряжение неопределённо. */
export function simulate(project: Project, start = idle(), shunt?: Shunt) {
  let state = { ...start };
  const seen = new Set<string>();
  try {
    const ac = project.parts.filter((p) => p.kind === "ac").length;
    if (
      ac > 1 ||
      (ac &&
        project.parts.some((c) =>
          ["supply", "analog", "transmitter", "pump", "valve", "di"].includes(
            c.kind,
          ),
        ))
    )
      throw Error(
        "Для режима AC оставьте один источник AC и пассивные нагрузки. Смешанная сеть не поддерживается.",
      );
    if (!ac && project.parts.some((c) => c.kind === "motor"))
      throw Error("Двигателю AC нужен источник переменного напряжения.");
    for (let step = 0; step < 64; step++) {
      const result = network(project, state, shunt);
      const tripped = project.parts.filter(
        (p) => protection(p) && Math.abs(result.current[p.id]) > p.limit,
      );
      if (tripped.length) {
        state = {
          ...state,
          tripped: [...state.tripped, ...tripped.map((p) => p.id)],
        };
        continue;
      }
      const active = project.parts
        .filter((p) => {
          const u = result.voltage(pin(p), pin(p, 1)) ?? 0;
          if (p.kind === "motor") return Math.abs(u) >= p.volts * 0.8;
          if (p.kind === "pump" || p.kind === "valve" || p.kind === "di")
            return u >= p.volts * 0.8;
          return (
            (coil(p) || p.kind === "lamp") &&
            Math.abs(u) >= p.volts * (state.active.includes(p.id) ? 0.35 : 0.8)
          );
        })
        .map((p) => p.id);
      const next = JSON.stringify(active);
      if (next === JSON.stringify(state.active))
        return { ...result, state, error: "" };
      if (seen.has(next)) break;
      seen.add(next);
      state = { ...state, active };
    }
    throw Error("Нет устойчивого состояния. Проверьте обратную связь реле.");
  } catch (e) {
    return {
      ...network({ ...project, parts: [], wires: [] }, idle()),
      state: { ...state, active: [] },
      error: (e as Error).message,
    };
  }
}
/** Эквивалентное сопротивление после отключения источников (разрыв). */
export function resistance(p: Project, s: Runtime, a: string, b: string) {
  return network(p, s, undefined, { a, b, r: 0 }).voltage(a, b);
}
