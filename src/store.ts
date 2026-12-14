import { create } from "zustand";
import {
  demo,
  part,
  uid,
  coil,
  contact,
  library,
  type Point,
  type Project,
  type Kind,
  type Part,
} from "./core/library";
import { idle, type Runtime } from "./core/engine";
import { meter, measure, type Meter } from "./core/meter";
import { save } from "./storage/projects";
export type Tool = "select" | "pan" | "wire" | "text";
type Panel = "library" | "meter" | "props" | "";
type Dialog =
  | "lad"
  | "book"
  | "catalog"
  | "home"
  | "practice"
  | "lesson"
  | "progress"
  | "projects"
  | "new"
  | "settings"
  | "help"
  | "commands"
  | "";
function entry(text: string, error = false) {
  return { text, error, time: new Date().toLocaleTimeString("ru") };
}
const first = demo();
type State = {
  auto: boolean;
  mistakes: number;
  hint: boolean;
  cab: boolean;
  door: boolean;
  p: Project;
  ready: boolean;
  past: Project[];
  future: Project[];
  selected: string[];
  tool: Tool;
  panel: Panel;
  right: "meter" | "props";
  dialog: Dialog;
  running: boolean;
  runtime: Runtime;
  m: Meter;
  probe: "black" | "red" | "";
  from: string;
  via: Point[];
  logs: ReturnType<typeof entry>[];
  status: string;
  fit: number;
  grid: number;
  snap: boolean;
  light: boolean;
  numbers: boolean;
  clipboard?: Project;
};
export const useApp = create<State>(() => ({
  auto: false,
  mistakes: 0,
  hint: false,
  cab: false,
  door: false,
  p: first,
  ready: false,
  past: [],
  future: [],
  selected: [],
  tool: "select",
  panel: "",
  right: "meter",
  dialog: "",
  running: false,
  runtime: idle(),
  m: meter(),
  probe: "",
  from: "",
  via: [],
  logs: [],
  status: "",
  fit: 0,
  grid: 15,
  snap: true,
  light: localStorage.theme === "light",
  numbers: false,
}));
export const set = useApp.setState,
  get = useApp.getState;
export function log(text: string, error = false) {
  set((s) => ({ logs: [...s.logs.slice(-99), entry(text, error)] }));
}
export function open(p: Project) {
  set({
    p,
    auto: false,
    mistakes: 0,
    hint: false,
    cab: false,
    door: false,
    ready: true,
    fit: get().fit + 1,
    past: [],
    future: [],
    selected: [],
    running: false,
    runtime: idle(),
    m: meter(),
    panel: "",
    right: "meter",
    dialog: "",
    from: "",
    via: [],
    tool: "select",
    probe: "",
    logs: [
      entry("Проект «" + p.name + "» открыт"),
      entry("Схема готова к запуску"),
    ],
  });
}
export async function persist(manual = false) {
  const { p } = get();
  try {
    await save(p);
    localStorage.last = p.id;
    if (get().p === p) set({ status: "Сохранено" });
    if (manual) log("Проект сохранён");
  } catch {
    set({ status: "Ошибка записи" });
    log("Ошибка IndexedDB. Экспортируйте JSON.", true);
  }
}
let timer = 0;
useApp.subscribe((s, prev) => {
  if (s.ready && (s.p !== prev.p || !prev.ready)) {
    set({ status: "Сохранение…" });
    clearTimeout(timer);
    timer = window.setTimeout(() => persist(), 250);
  }
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden && get().ready) void persist();
});
export function edit(change: Partial<Project>) {
  const { running, p, past } = get();
  if (running) {
    log("Остановите расчёт для редактирования", true);
    return;
  }
  set({
    p: { ...p, ...change, updated: Date.now() },
    past: [...past.slice(-79), p],
    future: [],
  });
}
export function patch(id: string, data: Partial<Part>) {
  edit({
    parts: get().p.parts.map((c) => (c.id === id ? { ...c, ...data } : c)),
  });
}
export function history(undo = true) {
  const { running, p, past, future } = get();
  const target = (undo ? past : future).at(-1);
  if (!target || running) return;
  set({
    p: target,
    past: undo ? past.slice(0, -1) : [...past, p],
    future: undo ? [...future, p] : future.slice(0, -1),
    selected: [],
    from: "",
    via: [],
    m: meter(),
  });
}
export function add(kind: Kind, at?: Point) {
  const { p, running } = get();
  if (running) return;
  const parts = [...p.parts];
  const unique = (k: Kind) => {
    let n = 1;
    while (parts.some((c) => c.name === library[k].prefix + n)) n++;
    return library[k].prefix + n;
  };
  const slots: Point[] = [
    { x: -210, y: 0 },
    { x: 0, y: -90 },
    { x: 0, y: 90 },
    { x: 210, y: -90 },
    { x: 210, y: 90 },
  ];
  for (let i = 0; i <= parts.length; i++)
    slots.push({ x: (i % 4) * 165 - 240, y: 270 + Math.floor(i / 4) * 165 });
  const free = (q: Point) =>
    !parts.some((c) => Math.abs(c.x - q.x) < 115 && Math.abs(c.y - q.y) < 125);
  const pos = at ?? slots.find(free)!;
  const c = part(
    kind,
    uid(),
    pos.x,
    pos.y,
    kind === "text" ? "Текст" : unique(kind),
  );
  if (contact(c)) c.link = parts.filter(coil).at(-1)?.id;
  parts.push(c);
  if (coil(c)) {
    const a = at ? { x: pos.x + 165, y: pos.y } : slots.find(free)!;
    parts.push({ ...part("no", uid(), a.x, a.y, c.name + ".1"), link: c.id });
  }
  edit({ parts });
  set({
    selected: [c.id],
    panel: kind === "text" ? "props" : "",
    right: "props",
    tool: "select",
    from: "",
    via: [],
    fit: get().fit + (at ? 0 : 1),
  });
}
export function remove() {
  const { p, selected, running } = get();
  if (running) return;
  const parts = p.parts
    .filter((c) => !selected.includes(c.id))
    .map((c) =>
      c.link && selected.includes(c.link) ? { ...c, link: undefined } : c,
    );
  edit({
    parts,
    cabinet: p.cabinet
      ? {
          ...p.cabinet,
          mounts: p.cabinet.mounts.filter((a) => !selected.includes(a.id)),
        }
      : undefined,
    wires: p.wires.filter(
      (w) =>
        ![w.id, w.a.split(":")[0], w.b.split(":")[0]].some((id) =>
          selected.includes(id),
        ),
    ),
  });
  set({
    selected: [],
    from: "",
    via: [],
    right: "meter",
    panel: "",
    m: meter(),
  });
}
export function transform(action: "rotate" | "copy" | "paste" | "group") {
  const { p, selected, clipboard, running } = get();
  if (running) return;
  const group = uid();
  if (action === "copy")
    set({
      clipboard: {
        ...p,
        parts: p.parts.filter((c) => selected.includes(c.id)),
        wires: p.wires.filter((w) =>
          [w.a, w.b].every((a) => selected.includes(a.split(":")[0])),
        ),
      },
    });
  else if (action === "paste" && clipboard) {
    const ids = new Map(clipboard.parts.map((c) => [c.id, uid()]));
    const key = (a: string) => ids.get(a.split(":")[0]) + ":" + a.split(":")[1];
    const parts = clipboard.parts.map((c) => ({
      ...c,
      name: c.name + "′",
      id: ids.get(c.id)!,
      x: c.x + 60,
      y: c.y + 60,
      link: c.link ? (ids.get(c.link) ?? c.link) : undefined,
      group: undefined,
    }));
    edit({
      parts: [...p.parts, ...parts],
      wires: [
        ...p.wires,
        ...clipboard.wires.map((w) => ({
          ...w,
          id: uid(),
          a: key(w.a),
          b: key(w.b),
          via: [],
        })),
      ],
    });
    set({ selected: parts.map((c) => c.id) });
  } else if (action !== "paste")
    edit({
      parts: p.parts.map((c) =>
        selected.includes(c.id)
          ? action === "group"
            ? { ...c, group: c.group ? undefined : group }
            : { ...c, rotation: (c.rotation + 90) % 360 }
          : c,
      ),
    });
}
export function calculate(change: Partial<State> = {}) {
  const s = { ...get(), ...change };
  const { result, blown, message } = measure(s.p, s.runtime, s.running, s.m);
  set({
    ...change,
    runtime: result.state,
    m: blown ? { ...s.m, blown: true } : s.m,
  });
  if (result.error || blown || message.includes("опасно"))
    set({ mistakes: s.mistakes + 1 });
  if (result.error || message) log(result.error || message, true);
  if (result.state.tripped.length > s.runtime.tripped.length)
    log("Сработала защита", true);
  for (const c of s.p.parts.filter(coil))
    if (result.state.active.includes(c.id) !== s.runtime.active.includes(c.id))
      log(
        c.name +
          (result.state.active.includes(c.id)
            ? " • катушка включена"
            : " • катушка отключена"),
      );
}
export function run() {
  const running = !get().running;
  log(running ? "Симуляция запущена" : "Симуляция остановлена");
  calculate({
    running,
    auto: false,
    runtime: idle(),
    tool: "select",
    selected: [],
    from: "",
    via: [],
    right: "meter",
    panel: "",
    probe: "",
  });
}
export function updateMeter(data: Partial<Meter>) {
  calculate({ m: { ...get().m, ...data } });
}
export function terminal(a: string) {
  const { probe, from, p, via, running } = get();
  if (probe) {
    updateMeter({ [probe]: a });
    set({ probe: "", right: "meter" });
    return;
  }
  if (running) {
    log("Выберите щуп мультиметра");
    return;
  }
  if (!from) {
    set({ from: a, via: [] });
    return;
  }
  if (
    a !== from &&
    !p.wires.some((w) => [w.a, w.b].includes(a) && [w.a, w.b].includes(from))
  )
    edit({
      wires: [
        ...p.wires,
        {
          id: uid(),
          a: from,
          b: a,
          via: get().cab ? [] : via,
          track: get().cab ? via : [],
        },
      ],
    });
  set({ from: "", via: [] });
}
