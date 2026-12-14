import type { Project, Part } from "../core/library";
export const level = (p: Project) => p.level ?? 50;
export const processPart = (c: Part) =>
  ["pump", "valve", "float", "transmitter", "analog"].includes(c.kind);
/** Резервуар 100 л. За dt секунд насос подаёт 4 л/с, слив 2 л/с. */
export function advance(p: Project, active: string[], dt: number) {
  const rate = p.parts
    .filter((c) => active.includes(c.id))
    .reduce(
      (v, c) => v + (c.kind === "pump" ? 4 : c.kind === "valve" ? -2 : 0),
      0,
    );
  return Math.max(0, Math.min(100, level(p) + rate * dt));
}
