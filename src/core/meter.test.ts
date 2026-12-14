import { it, expect } from "vitest";
import { demo, part } from "./library";
import { idle, simulate } from "./engine";
import { meter, measure } from "./meter";
const s = { ...idle(), pressed: ["SB1"] };
const probes = { ...meter(), red: "G1:0", black: "G1:1" };
it("обратная полярность, неверные гнёзда и защита от измерения Ω", () => {
  expect(
    measure(demo(), s, true, { ...probes, red: "G1:1", black: "G1:0" }).value,
  ).toBe(-24);
  expect(measure(demo(), s, true, { ...probes, com: false }).message).toContain(
    "COM",
  );
  for (const mode of ["Ω", ")))"] as const)
    expect(measure(demo(), s, true, { ...probes, mode }).message).toContain(
      "опасно",
    );
});
it("шунт, перегрузка и отключение предохранителя", () => {
  const m = { ...probes, mode: "A" as const, socket: "A" };
  const r = measure(demo(), s, true, m);
  expect(r.blown).toBe(true);
  expect(r.result.current.meter).toBeUndefined();
  const p = demo();
  p.wires[2].broken = true;
  const q = measure(p, s, true, { ...m, red: "SB1:1", black: "K1:0" });
  expect(q.value).toBeCloseTo(24 / 600.01, 6);
  expect(q.blown).toBe(false);
});
it("самоподхват сохраняет состояние после отпускания", () => {
  const p = demo();
  p.wires.push({ a: "K1.1:1", b: "K1:0", id: "latch", via: [] });
  const r = simulate(p, s);
  expect(simulate(p, { ...r.state, pressed: [] }).state.active).toContain("K1");
});
it("защита отключает перегруженную ветвь", () => {
  const p = demo();
  p.parts.push(part("fuse", "FU", 0, 0));
  p.wires.push(
    { a: "FU:0", b: "G1:0", id: "a", via: [] },
    { a: "FU:1", b: "G1:1", id: "b", via: [] },
  );
  const r = simulate(p);
  expect(r.state.tripped).toContain("FU");
  expect(r.current.G1).toBe(0);
});
it("RMS однофазной активной цепи, неверный режим и запрет смешивания", () => {
  const p = demo();
  p.parts = [part("ac", "G1", 0, 0), part("motor", "M1", 0, 0)];
  p.wires = [0, 1].map((i) => ({
    a: "G1:" + i,
    b: "M1:" + i,
    id: String(i),
    via: [],
  }));
  const r = measure(p, idle(), true, { ...probes, mode: "V~" });
  expect(r.value).toBeCloseTo(230);
  expect(r.result.current.M1).toBeCloseTo(1);
  expect(r.result.state.active).toContain("M1");
  expect(measure(p, idle(), true, probes).message).toContain("AC/DC");
  p.parts.push(part("supply", "G2", 0, 0));
  expect(simulate(p).error).toContain("Смешанная");
});
