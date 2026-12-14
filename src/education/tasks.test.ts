import { it, expect } from "vitest";
import { tasks, exercise, assess } from "./tasks";
import { meter } from "../core/meter";
tasks.forEach((t, i) =>
  it(t.title, () => {
    const p = exercise(i, true);
    const m = meter();
    if (t.diagnosis) {
      const w = p.wires.find((a) => a.id === p.fault)!;
      m.mode = "Ω";
      m.red = w.a;
      m.black = w.b;
    }
    if (t.meter) {
      m.mode = t.meter[0];
      m.red = t.meter[1] + ":0";
      m.black = t.meter[2].slice(0, -1) + ":1";
    }
    if (!t.mount)
      expect(assess(p, m, m.mode !== "Ω", [p.fault ?? ""])).toBe("");
    expect(assess(exercise(i), meter(), false, [])).not.toBe("");
  }),
);
