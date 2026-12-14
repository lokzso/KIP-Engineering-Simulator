import { conditions, operations } from "../plc/model";
import { tasks } from "../education/tasks";
import { entries, set } from "idb-keyval";
import { library, kinds, pin, uid, type Project } from "../core/library";
export const save = (p: Project) => set("kip:" + p.id, p);
export async function projects() {
  return (await entries<string, Project>())
    .filter(([key]) => String(key).startsWith("kip:"))
    .map(([, p]) => p)
    .sort((a, b) => b.updated - a.updated);
}
/** Точка миграции схемы данных. Неизвестные версии не перезаписываем. */
export function parse(data: string): Project {
  const p: Project = JSON.parse(data);
  if (!Array.isArray(p.parts) || !Array.isArray(p.wires)) throw Error();
  const valid = (v: unknown) => typeof v === "string" && v.length < 150;
  const pos = (q: { x: number; y: number }) =>
    Number.isFinite(q.x) && Number.isFinite(q.y);
  if (
    (p.task !== undefined && (!Number.isInteger(p.task) || !tasks[p.task])) ||
    (p.level !== undefined &&
      !(Number.isFinite(p.level) && p.level >= 0 && p.level <= 100)) ||
    p.version !== 1 ||
    !valid(p.name) ||
    p.parts.length > 300 ||
    p.wires.length > 1500
  )
    throw Error();
  const pins = new Set<string>(),
    ids = new Set<string>();
  for (const c of p.parts) {
    if (
      !kinds.includes(c.kind) ||
      !pos(c) ||
      !valid(c.id) ||
      !valid(c.name) ||
      ids.has(c.id) ||
      c.id.includes(":") ||
      !Number.isFinite(c.rotation) ||
      ![c.volts, c.ohms, c.limit].every((n) => Number.isFinite(n) && n >= 0) ||
      !!library[c.kind].ohms !== !!c.ohms
    )
      throw Error();
    library[c.kind].pins.forEach((_, i) => pins.add(pin(c, i)));
    ids.add(c.id);
  }
  for (const w of p.wires) {
    if (
      (w.track && !w.track.every(pos)) ||
      (w.color && !/^#[0-9a-f]{6}$/i.test(w.color)) ||
      !pins.has(w.a) ||
      !pins.has(w.b) ||
      !valid(w.id) ||
      ids.has(w.id) ||
      !w.via.every(pos) ||
      (w.label && !valid(w.label))
    )
      throw Error();
    ids.add(w.id);
  }
  if (
    p.program &&
    (p.program.length > 200 ||
      !p.program.every(
        (r) =>
          operations.includes(r.op) &&
          conditions.includes(r.condition) &&
          valid(r.input) &&
          valid(r.target) &&
          Number.isFinite(r.param) &&
          Number.isFinite(r.threshold),
      ))
  )
    throw Error();
  const b = p.cabinet;
  if (
    b &&
    (![400, 500, 700].includes(b.width) ||
      b.height !== b.width + 100 ||
      !b.rails.every(Number.isFinite) ||
      !b.ducts.every(Number.isFinite) ||
      !b.mounts.every(
        (a) =>
          pos(a) &&
          ids.has(a.id) &&
          Number.isFinite(a.w) &&
          Number.isFinite(a.h),
      ) ||
      !Array.isArray(b.target))
  )
    throw Error();
  return { ...p, id: uid(), updated: Date.now() };
}
