import { it, expect } from "vitest";
import { demo } from "../core/library";
import { cabinet, fits, place, check, signature } from "./model";
it("монтаж, коллизии, контроль проводки", () => {
  const p = demo(),
    box = cabinet(p);
  p.cabinet = box;
  expect(place(box, p.parts[0])).toBeUndefined();
  box.panel = true;
  box.rails = [85];
  for (const c of p.parts) box.mounts.push(place(box, c)!);
  expect(check(p)).toEqual([]);
  expect(fits(box, { ...box.mounts[0], id: "copy" })).toBe(false);
  p.wires.reverse();
  expect(signature(p)).toEqual(box.target);
  p.wires[0].broken = true;
  expect(check(p)).toContain("Соединения отличаются от эталона");
});
