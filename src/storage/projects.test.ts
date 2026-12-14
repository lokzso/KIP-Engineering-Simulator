import { it, expect } from "vitest";
import { demo } from "../core/library";
import { parse } from "./projects";
it("повторный импорт создаёт отдельный проект и сохраняет граф", () => {
  const p = demo(),
    copy = parse(JSON.stringify(p));
  expect(copy.id).not.toBe(p.id);
  expect(copy.wires).toEqual(p.wires);
  expect(() => parse(JSON.stringify({ ...p, version: 5 }))).toThrow();
  p.wires[1].b = "bad:0";
  expect(() => parse(JSON.stringify(p))).toThrow();
});
