import {
  push,
  library,
  pin,
  type Project,
  type Part,
  type Point,
} from "../core/library";
export type Mount = Point & { id: string; w: number; h: number; door: boolean };
export type Cabinet = {
  width: number;
  height: number;
  panel: boolean;
  rails: number[];
  ducts: number[];
  mounts: Mount[];
  target: string[];
};
export const devices = (p: Project) => p.parts.filter((c) => c.kind !== "text");
/** Сравнение электрических сетей независимо от порядка и направления проводов. */
export function signature(p: Project) {
  const nets = new Map<string, string[]>();
  for (const c of devices(p))
    library[c.kind].pins.forEach((_, i) => nets.set(pin(c, i), [pin(c, i)]));
  for (const { a, b, broken } of p.wires) {
    const x = nets.get(a),
      y = nets.get(b);
    if (x && y && x !== y && !broken) {
      const z = x.concat(y);
      z.forEach((k) => nets.set(k, z));
    }
  }
  return [...new Set(nets.values())].map((net) => net.sort().join("|")).sort();
}
export function cabinet(p: Project): Cabinet {
  return (
    p.cabinet ?? {
      width: 500,
      height: 600,
      panel: false,
      rails: [],
      ducts: [],
      mounts: [],
      target: signature(p),
    }
  );
}
export function size(c: Part) {
  const door = push(c) || c.kind === "lamp";
  return {
    door,
    w: door ? 54 : c.kind === "supply" ? 76 : c.kind === "contactor" ? 52 : 36,
    h: door ? 70 : 90,
  };
}
export function fits(box: Cabinet, a: Mount) {
  const { x, y, w, h, door } = a;
  if (
    x - w / 2 < 25 ||
    x + w / 2 > box.width - 25 ||
    y - h / 2 < 25 ||
    y + h / 2 > box.height - 25
  )
    return false;
  if (
    !door &&
    (!box.panel ||
      !box.rails.includes(y) ||
      box.ducts.some((d) => Math.abs(y - d) < h / 2 + 14))
  )
    return false;
  return !box.mounts.some(
    (b) =>
      b.id !== a.id &&
      b.door === door &&
      Math.abs(x - b.x) < (w + b.w) / 2 &&
      Math.abs(y - b.y) < (h + b.h) / 2,
  );
}
const heightOffset = (b: Cabinet) => b.height - 72;
export function place(box: Cabinet, c: Part) {
  const a = { id: c.id, ...size(c), x: 0, y: 0 };
  const rows = a.door
    ? Array.from(
        { length: Math.floor(box.height / 100) },
        (_, i) => heightOffset(box) - i * 94,
      )
    : box.rails;
  for (const y of rows)
    for (let x = 55; x < box.width; x += 5)
      if (fits(box, { ...a, x, y })) return { ...a, x, y };
}
export function check(p: Project) {
  const box = cabinet(p);
  const errors = devices(p)
    .filter((c) => !box.mounts.some((a) => a.id === c.id && fits(box, a)))
    .map((c) => c.name + " не установлен");
  if (JSON.stringify(signature(p)) !== JSON.stringify(box.target))
    errors.push("Соединения отличаются от эталона");
  return errors;
}
