import { it, expect } from "vitest";
import { demo, part, blank } from "./library";
import { simulate, idle, resistance } from "./engine";
it("A1=A2=24 В", () => {
  const p = demo();
  p.wires = p.wires.slice(0, 4);
  p.wires.push({ id: "w", a: "G1:0", b: "K1:1", via: [] });
  const r = simulate(p, { ...idle(), pressed: ["SB1"] });
  expect(r.potential("K1:0")).toBe(24);
  expect(r.potential("K1:1")).toBe(24);
  expect(r.voltage("K1:0", "K1:1")).toBe(0);
  expect(r.state.active).toEqual([]);
});
it("A1=24 В, A2=0 В; возврат контакта", () => {
  const r = simulate(demo(), { ...idle(), pressed: ["SB1"] });
  expect(r.voltage("K1:0", "K1:1")).toBe(24);
  expect(r.current.G1).toBeCloseTo(-0.24);
  expect(r.state.active).toEqual(["K1", "HL1"]);
  expect(simulate(demo(), { ...r.state, pressed: [] }).state.active).toEqual(
    [],
  );
});
it("КЗ амперметром и проводом", () => {
  const p = demo(),
    s = { a: "G1:0", b: "G1:1", r: 0.01 };
  expect(simulate(p, idle(), s).current.meter).toBeGreaterThan(10);
  p.wires.push({ ...s, id: "w", via: [] });
  expect(simulate(p).error).toContain("Короткое");
});
it("разрыв, отсутствие пути и плавающие узлы", () => {
  const p = demo();
  p.wires[5].broken = true;
  const r = simulate(p);
  expect(r.current.G1).toBe(0);
  expect(r.potential("HL1:0")).toBeUndefined();
  expect(r.voltage("HL1:1", "G1:0")).toBeUndefined();
});
it("пересечение без узла, последовательная и параллельная цепь", () => {
  const p = blank("x");
  p.parts = [
    part("supply", "g", 0, 0),
    part("resistor", "r", 100, 0),
    part("resistor", "s", 200, 0),
  ];
  p.wires = [
    ["g:0", "r:1"],
    ["g:1", "r:0"],
  ].map(([a, b]) => ({ a, b, id: a, via: [{ x: 50, y: 0 }] }));
  expect(simulate(p).current.r).toBeCloseTo(-0.024);
  p.wires.push({ a: "r:1", b: "s:0", via: [], id: "3" });
  expect(resistance(p, idle(), "r:0", "s:1")).toBeCloseTo(2000);
  p.wires.push({ a: "r:0", b: "s:1", via: [], id: "4" });
  expect(resistance(p, idle(), "r:0", "r:1")).toBeCloseTo(500);
});
