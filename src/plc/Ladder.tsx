import { useEffect } from "react";
import { Trash2, StepForward, Plus } from "lucide-react";
import { edit, get, set, calculate, run, useApp } from "../store";
import { rung, scan, operations, conditions, type Rung } from "./model";
function step() {
  const { p, runtime, running } = get();
  if (running) calculate({ runtime: { ...runtime, plc: scan(p, runtime) } });
}
export function useScan() {
  const auto = useApp((s) => s.auto);
  useEffect(() => {
    if (auto) {
      const t = setInterval(step, 100);
      return () => clearInterval(t);
    }
  }, [auto]);
}
export function Ladder() {
  const {
    p,
    running,
    auto,
    runtime: { plc },
  } = useApp();
  const program = p.program ?? [];
  const inputs = p.parts.filter((c) => c.kind === "di"),
    outputs = p.parts.filter((c) => c.kind === "do");
  const variables = ["M0", "M1", "M2", "M3"].map((id) => ({ id, name: id }));
  const targets = [...outputs, ...variables],
    sources = [{ id: "LEVEL", name: "Уровень" }, ...inputs, ...targets];
  function patch(i: number, change: Partial<Rung>) {
    edit({
      program: program.map((r, j) => (i === j ? { ...r, ...change } : r)),
    });
  }
  return (
    <div className="lad">
      <p className="help">
        Одна ступень — одно условие и одна операция. Добавьте DI и DO из
        библиотеки. Таймеры задаются в мс, CTU считает фронты. Остановка
        сбрасывает память.
      </p>
      <div className="flex gap-2 flex-wrap my-3">
        <button className="primary" onClick={run}>
          {running ? "Остановить" : "Запустить"}
        </button>
        <button disabled={!running || auto} onClick={step}>
          <StepForward />
          Шаг 100 мс
        </button>
        <button disabled={!running} onClick={() => set({ auto: !auto })}>
          {auto ? "Пауза" : "Автоцикл"}
        </button>
      </div>
      <strong>Цикл {plc.tick}</strong>
      <div className="flex flex-wrap gap-2 my-2">
        {sources.map((c) => (
          <code key={c.id}>
            {c.name}={plc.values[c.id] ?? "—"}
          </code>
        ))}
      </div>
      <fieldset disabled={running}>
        {program.map((r, i) => (
          <div key={i} className={"rung " + (plc.last[i] ? "energized" : "")}>
            <div className="flex items-center gap-1">
              <span>├─┤</span>
              <select
                aria-label="Вход"
                value={r.input}
                onChange={(e) => patch(i, { input: e.target.value })}
              >
                {sources.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <select
                aria-label="Условие"
                value={r.condition}
                onChange={(e) =>
                  patch(i, { condition: conditions[e.target.selectedIndex] })
                }
              >
                {conditions.map((k) => (
                  <option key={k}>{k}</option>
                ))}
              </select>
              {r.condition.length === 1 && (
                <input
                  type="number"
                  aria-label="Уставка"
                  value={r.threshold}
                  onChange={(e) => patch(i, { threshold: +e.target.value })}
                />
              )}
              <span>├─</span>
            </div>
            <div className="flex items-center gap-1">
              <span>─(</span>
              <select
                aria-label="Операция"
                value={r.op}
                onChange={(e) =>
                  patch(i, { op: operations[e.target.selectedIndex] })
                }
              >
                {operations.map((k) => (
                  <option key={k}>{k}</option>
                ))}
              </select>
              <select
                aria-label="Выход"
                value={r.target}
                onChange={(e) => patch(i, { target: e.target.value })}
              >
                {targets.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              {operations.indexOf(r.op) >= 3 && (
                <input
                  type="number"
                  aria-label="Параметр"
                  value={r.param}
                  onChange={(e) => patch(i, { param: +e.target.value })}
                />
              )}
              <span>)─┤</span>
              <button
                title="Удалить ступень"
                onClick={() =>
                  edit({ program: program.filter((q) => q !== r) })
                }
              >
                <Trash2 />
              </button>
            </div>
            {plc.elapsed[i] !== undefined && (
              <small>Накоплено {plc.elapsed[i]}</small>
            )}
          </div>
        ))}
        <button onClick={() => edit({ program: [...program, rung()] })}>
          <Plus />
          Добавить ступень
        </button>
      </fieldset>
    </div>
  );
}
