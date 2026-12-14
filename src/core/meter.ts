import { simulate, resistance, type Runtime } from "./engine";
import type { Project } from "./library";
export const modes = ["OFF", "V⎓", "V~", "Ω", ")))", "mA", "A", "A~"] as const;
export type Meter = {
  mode: (typeof modes)[number];
  red: string;
  black: string;
  socket: string;
  com: boolean;
  blown: boolean;
};
export const meter = (): Meter => ({
  mode: "V⎓",
  red: "",
  black: "",
  socket: "VΩ",
  com: true,
  blown: false,
});
function compute(p: Project, r: Runtime, running: boolean, m: Meter) {
  const { mode, red: a, black: b, socket, com } = m;
  const ac = mode === "V~" || mode === "A~";
  const amps = mode === "A" || mode === "mA" || mode === "A~";
  const required = amps ? (mode === "mA" ? "mA" : "A") : "VΩ";
  const ohm = mode === "Ω" || mode === ")))";
  const ready = !!(a && b && com);
  const shunt =
    ready && socket !== "VΩ" && !m.blown
      ? { a, b, r: socket === "A" ? 0.01 : 1 }
      : undefined;
  let result = simulate(
    running ? p : { ...p, parts: [] },
    r,
    running ? shunt : undefined,
  );
  const blown = !!(
    shunt &&
    running &&
    Math.abs(result.current.meter) > (socket === "A" ? 10 : 0.2)
  );
  if (blown) result = simulate(p, r);
  let message = "",
    value: number | undefined;
  if (blown || (m.blown && socket !== "VΩ"))
    message =
      "Перегрузка шунта. Предохранитель сгорел. Ток измеряют в разрыве цепи.";
  else if (mode === "OFF") message = "";
  else if (!com || socket !== required)
    message = "Проверьте гнёзда COM и " + required;
  else if (ohm && running)
    message =
      "Сначала отключите питание. Измерение сопротивления под напряжением опасно.";
  else if (!ohm && running && ac !== p.parts.some((q) => q.kind === "ac"))
    message = "Выбран неверный род тока AC/DC.";
  else if (ready && !result.error && (running || ohm)) {
    if (ohm) value = resistance(p, r, a, b);
    else if (amps) value = result.current.meter * (mode === "mA" ? 1000 : 1);
    else value = result.voltage(a, b);
    if (value !== undefined && ac) value = Math.abs(value);
    if (value === undefined) message = ohm ? "Разрыв цепи" : "Нет общей опоры";
    else if (Math.abs(value) > (ohm ? 2e6 : 600)) {
      value = undefined;
      message = "Превышен диапазон";
    } else if (mode === ")))")
      message = value < 30 ? "Цепь замкнута (< 30 Ом)" : "Нет прозвонки";
  }
  return { result, blown, message, value };
}

// Один результат для панели, строки состояния и журнала. Входные объекты Zustand неизменяемы.
let last: Parameters<typeof compute> | undefined;
let cached: ReturnType<typeof compute>;
export function measure(...args: Parameters<typeof compute>) {
  if (!last || args.some((a, i) => a !== last![i])) {
    cached = compute(...args);
    last = args;
  }
  return cached;
}
