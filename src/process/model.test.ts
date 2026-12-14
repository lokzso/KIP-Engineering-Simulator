import { expect, it } from "vitest";
import { simulate } from "../core/engine";
import { part, blank } from "../core/library";
import { advance } from "./model";
it("ток петли, полярность, обрыв и запас напряжения", () => {
  const p = blank("loop");
  p.parts = [
    part("supply", "g", 0, 0),
    part("transmitter", "t", 0, 0),
    { ...part("resistor", "r", 0, 0), ohms: 250 },
  ];
  p.wires = [
    ["g:0", "t:0"],
    ["t:1", "r:0"],
    ["r:1", "g:1"],
  ].map(([a, b]) => ({ a, b, id: a, via: [] }));
  for (const level of [0, 50, 100]) {
    const q = simulate({ ...p, level });
    expect(q.current.r).toBeCloseTo(0.004 + 0.00016 * level);
    expect(q.voltage("r:0", "r:1")).toBeCloseTo(1 + 0.04 * level);
  }
  p.parts[0].volts = 9;
  expect(simulate(p).current.t).toBe(0);
  p.parts[0].volts = -24;
  expect(simulate(p).current.t).toBe(0);
  p.wires.pop();
  p.parts[0].volts = 24;
  expect(simulate(p).current.t).toBe(0);
});
it("порог и баланс резервуара", () => {
  const p = blank("tank");
  p.parts = [
    part("float", "s", 0, 0),
    part("pump", "p", 0, 0),
    part("analog", "a", 0, 0),
  ];
  expect(advance(p, ["p"], 7)).toBe(78);
  expect(simulate(p).net("s:0")).not.toBe(simulate(p).net("s:1"));
  p.level = 78;
  const r = simulate(p);
  expect(r.net("s:0")).toBe(r.net("s:1"));
  expect(r.voltage("a:0", "a:1")).toBeCloseTo(7.8);
});
