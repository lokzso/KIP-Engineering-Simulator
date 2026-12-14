import { it, expect } from "vitest";
import { idle, simulate } from "../core/engine";
import { demo, part } from "../core/library";
import { rung, scan } from "./model";
it("задержка TON и контакт DO в физической схеме", () => {
  const p = demo();
  p.parts[1] = part("do", "SB1", 0, 0);
  p.level = 80;
  p.program = [{ ...rung(), op: "TON", param: 200, target: "SB1" }];
  const s = idle();
  s.plc = scan(p, s);
  expect(simulate(p, s).state.active).toEqual([]);
  s.plc = scan(p, s);
  expect(simulate(p, s).state.active).toContain("HL1");
  p.level = 0;
  s.plc = scan(p, s);
  expect(simulate(p, s).state.active).toEqual([]);
});
it("CTU считает фронты, а не циклы", () => {
  const p = demo(),
    s = idle();
  p.program = [{ ...rung(), op: "CTU", param: 2 }];
  for (const v of [90, 90, 90, 0]) {
    p.level = v;
    s.plc = scan(p, s);
  }
  expect(s.plc.values.M0).toBe(0);
  p.level = 90;
  expect(scan(p, s).values.M0).toBe(1);
});
