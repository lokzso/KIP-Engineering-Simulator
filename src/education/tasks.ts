import {
  part,
  blank,
  demo,
  uid,
  library,
  pin,
  type Kind,
  type Project,
} from "../core/library";
import { idle, simulate } from "../core/engine";
import { measure, type Meter } from "../core/meter";
import { check } from "../cabinet/model";
type Device = [Kind, number?, string?];
type Task = {
  title: string;
  goal: string;
  hint: string;
  devices: Record<string, Device>;
  nets: string[];
  cases?: string[];
  levels?: number[];
  meter?: [Meter["mode"], string, string];
  mount?: boolean;
  diagnosis?: boolean;
};
const g: Device = ["supply"],
  l: Device = ["lamp"],
  r: Device = ["resistor", 1000],
  sb: Device = ["button"],
  nc: Device = ["stop"],
  k: Device = ["relay"],
  no: Device = ["no", 0, "K1"],
  motor: Device = ["pump"],
  valve: Device = ["valve"];
const lamp = { G1: g, HL1: l },
  control = { G1: g, SB1: sb, K1: k },
  full = { ...control, "K1.1": no, HL1: l };
const direct = ["G1 HL1", "G1- HL1-"];
const button = ["G1 SB1", "SB1- HL1", "HL1- G1-"];
const relay = ["G1 SB1", "SB1- K1", "K1- G1-"];
const linked = ["G1 SB1 K1.1", "SB1- K1", "K1- G1- HL1-", "K1.1- HL1"];
const sequence = ["", "SB1", ""];
const divider = { G1: g, R1: r, R2: r };
const series = ["G1 R1", "R1- R2", "R2- G1-"];
const loop = {
  G1: g,
  LT1: ["transmitter"] as Device,
  R1: ["resistor", 250] as Device,
};
const loopNets = ["G1 LT1", "LT1- R1", "R1- G1-"];
const levels = [0, 50, 100];
export const tasks: Task[] = [];
function task(
  title: string,
  goal: string,
  hint: string,
  devices: Task["devices"],
  nets: string[],
  extra: Partial<Task> = {},
) {
  tasks.push({ title, goal, hint, devices, nets, ...extra });
}
task(
  "Первая лампа",
  "Подайте 24 В на HL1. Ток лампы 200 мА.",
  "Для тока нужен замкнутый путь через оба полюса G1.",
  lamp,
  direct,
);
task(
  "Питание 12 В",
  "Включите лампу 12 В, 60 Ом от батареи 12 В.",
  "Проверьте U/R. При 12 В ток должен составить 0,2 А.",
  { G1: ["supply", 12], HL1: ["lamp", 60] },
  direct,
);
task(
  "Две лампы",
  "Обеспечьте по 24 В на каждой лампе. Суммарный ток 0,4 А.",
  "Соедините одноимённые клеммы параллельно.",
  { ...lamp, HL2: l },
  ["G1 HL1 HL2", "G1- HL1- HL2-"],
);
task(
  "Последовательная цепь",
  "Разделите 24 В поровну между двумя лампами по 120 Ом. Обе ниже порога включения.",
  "В последовательной цепи один и тот же ток проходит через обе нагрузки.",
  { ...lamp, HL2: l },
  ["G1 HL1", "HL1- HL2", "HL2- G1-"],
);
task(
  "Закон Ома",
  "Получите ток 24 мА через R1.",
  "Сопротивление 1 кОм. Соедините резистор с обоими полюсами.",
  { G1: g, R1: r },
  ["G1 R1", "G1- R1-"],
);
task(
  "Делитель 1:1",
  "Получите по 12 В на R1 и R2, ток источника 12 мА.",
  "Последовательное соединение даёт 2 кОм.",
  divider,
  series,
);
task(
  "Делитель 2:1",
  "Получите 16 В на R1 и 8 В на R2, потребление 8 мА.",
  "Большая часть напряжения падает на большем сопротивлении.",
  { ...divider, R1: ["resistor", 2000] },
  series,
);
task(
  "Параллельные ветви",
  "Получите эквивалент 500 Ом и ток источника 48 мА.",
  "Подключите каждый резистор между общими шинами.",
  divider,
  ["G1 R1 R2", "G1- R1- R2-"],
);
task(
  "Смешанная цепь",
  "На R1 нужно 16 В, на R2 и R3 по 8 В. Все по 1 кОм.",
  "R2 и R3 включите параллельно, R1 последовательно с этой парой.",
  { ...divider, R3: r },
  ["G1 R1", "R1- R2 R3", "R2- R3- G1-"],
);
task(
  "Предохранитель",
  "Защитите лампу предохранителем. Рабочий ток 200 мА должен проходить через FU1.",
  "Защиту устанавливают последовательно с нагрузкой.",
  { ...lamp, FU1: ["fuse"] },
  ["G1 FU1", "FU1- HL1", "HL1- G1-"],
);
task(
  "Пуск",
  "HL1 должна гореть только при нажатой SB1.",
  "Включите нормально открытый контакт в разрыв питания.",
  { ...lamp, SB1: sb },
  button,
  { cases: sequence },
);
task(
  "Стоп",
  "Гасите HL1 при удержании SB1. После отпускания свет возвращается.",
  "Нормально замкнутая кнопка проводит ток в покое.",
  { ...lamp, SB1: nc },
  button,
  { cases: sequence },
);
task(
  "Логика И",
  "Включайте лампу только одновременным нажатием двух кнопок.",
  "Два NO последовательно потребуют замыкания обоих.",
  { ...lamp, SB1: sb, SB2: sb },
  ["G1 SB1", "SB1- SB2", "SB2- HL1", "HL1- G1-"],
  { cases: ["", "SB1", "SB2", "SB1 SB2", ""] },
);
task(
  "Логика ИЛИ",
  "Каждая кнопка должна включать лампу независимо от второй.",
  "Дайте току два параллельных пути через кнопки.",
  { ...lamp, SB1: sb, SB2: sb },
  ["G1 SB1 SB2", "SB1- SB2- HL1", "HL1- G1-"],
  { cases: ["", "SB1", "SB2", "SB1 SB2", ""] },
);
task(
  "Приоритет останова",
  "Включите свет по SB1, SB2 должна блокировать пуск.",
  "Проверьте последовательную цепь NO и NC при одновременном нажатии.",
  { ...lamp, SB1: sb, SB2: nc },
  ["G1 SB1", "SB1- SB2", "SB2- HL1", "HL1- G1-"],
  { cases: ["", "SB1", "SB2", "SB1 SB2", ""] },
);
task(
  "Катушка реле",
  "Подайте 24 В на K1. Проверьте ток 40 мА.",
  "Напряжение катушки измеряют между A1 и A2.",
  { G1: g, K1: k },
  ["G1 K1", "G1- K1-"],
);
task(
  "Управление катушкой",
  "Включайте K1 только на время нажатия SB1.",
  "Возврат A2 должен идти на минус источника.",
  control,
  relay,
  { cases: sequence },
);
task(
  "Развязка управления",
  "SB1 включает K1. Коммутируйте HL1 через K1.1.",
  "Нагрузке нужен собственный путь питания через контакт.",
  full,
  linked,
  { cases: sequence },
);
task(
  "Инверсия сигнала",
  "При срабатывании K1 гасите свет контактом NC.",
  "Свяжите размыкающий контакт с K1.",
  { ...full, "K1.1": ["nc", 0, "K1"] },
  linked,
  { cases: sequence },
);
task(
  "Память пуска",
  "После отпускания SB1 катушка K1 должна остаться включённой.",
  "Подключите контакт K1.1 параллельно кнопке пуска.",
  { ...control, "K1.1": no },
  ["G1 SB1 K1.1", "SB1- K1.1- K1", "K1- G1-"],
  { cases: sequence },
);
task(
  "Пуск — Стоп",
  "Запустите K1 кратким нажатием SB1. Сброс по SB2, повторный пуск только вручную.",
  "Поставьте NC вне ветви самоподхвата.",
  { ...control, "K1.1": no, SB2: nc },
  ["G1 SB2", "SB2- SB1 K1.1", "SB1- K1.1- K1", "K1- G1-"],
  { cases: ["", "SB1", "", "SB2", "", "SB1 SB2"] },
);
task(
  "Контактор насоса",
  "Запускайте M1 контактом KM1.1 при нажатии SB1.",
  "Катушка контактора и двигатель получают питание разными ветвями.",
  { G1: g, KM1: ["contactor"], "KM1.1": ["no", 0, "KM1"], SB1: sb, M1: motor },
  ["G1 SB1 KM1.1", "SB1- KM1", "KM1- G1- M1-", "KM1.1- M1"],
  { cases: sequence },
);
task(
  "Клапан через реле",
  "Открывайте слив Y1 через K1.1 при нажатии SB1.",
  "Учитывайте полярность Y1 и раздельные пути тока.",
  { ...control, "K1.1": no, Y1: valve },
  ["G1 SB1 K1.1", "SB1- K1", "K1- G1- Y1-", "K1.1- Y1"],
  { cases: sequence },
);
task(
  "Вольтметр",
  "Подайте питание на K1 и измерьте +24 В непосредственно на A1 и A2. Оставьте расчёт включённым.",
  "Красный щуп в VΩ к A1, чёрный в COM к A2.",
  { G1: g, K1: k },
  ["G1 K1", "G1- K1-"],
  { meter: ["V⎓", "K1", "K1-"] },
);
task(
  "Омметр",
  "Соедините резисторы последовательно и измерьте 2 кОм между 1 у R1 и 2 у R2. Расчёт выключен.",
  "Обесточьте схему, соедините свободные концы и выберите Ω.",
  { R1: r, R2: r },
  ["R1- R2"],
  { meter: ["Ω", "R1", "R2-"] },
);
task(
  "Токовая петля",
  "Питайте LT1 через нагрузку 250 Ом. При 0, 50 и 100 л ожидаются 4, 12 и 20 мА.",
  "Соберите последовательную петлю. Проверьте полярность LT1.",
  loop,
  loopNets,
  { levels },
);
task(
  "Выход 0–10 В",
  "Подайте сигнал LE1 на R1. Ток должен меняться от 0 до 10 мА.",
  "LE1 уже является активным источником напряжения.",
  { LE1: ["analog"], R1: r },
  ["LE1 R1", "LE1- R1-"],
  { levels },
);
task(
  "Верхний уровень",
  "Включите лампу поплавком с 75 л. До 75 л она выключена.",
  "Включите сухой контакт последовательно с лампой.",
  { ...lamp, LS1: ["float"] },
  ["G1 LS1", "LS1- HL1", "HL1- G1-"],
  { levels: [0, 74, 75, 100] },
);
task(
  "Автоматический слив",
  "Открывайте Y1 при 75 л и выше, закрывайте при меньшем уровне.",
  "Учитывайте прямую полярность клапана и порог поплавка.",
  { G1: g, LS1: ["float"], Y1: valve },
  ["G1 LS1", "LS1- Y1", "Y1- G1-"],
  { levels: [50, 74, 75, 90] },
);
task(
  "Шкаф управления",
  "Смонтируйте готовую схему на панели и дверце, сохраните логику пуска.",
  "Установите панель и рейку. Добавляйте приборы в разделе «Монтаж».",
  full,
  linked,
  { cases: sequence, mount: true },
);
task(
  "Поиск обрыва",
  "В исправной схеме оборван один провод. Выберите его и оставьте щупы на концах в режиме Ω при выключенном питании.",
  "Проверьте каждый провод между его концами в режиме Ω при остановленном расчёте.",
  full,
  linked,
  { diagnosis: true },
);
const key = (s: string) => (s.endsWith("-") ? s.slice(0, -1) + ":1" : s + ":0");
export function exercise(i: number, solution = false): Project {
  const t = tasks[i];
  const p = t.mount || t.diagnosis ? demo() : blank(t.title);
  p.name = t.title;
  p.task = i;
  if (t.diagnosis) {
    p.fault = p.wires[Math.floor(Math.random() * p.wires.length)].id;
    return p;
  }
  if (t.mount) return p;
  const slots = [
    [-210, 0],
    [0, -90],
    [0, 90],
    [210, -90],
    [210, 90],
  ];
  p.parts = Object.entries(t.devices).map(([id, [kind, n, link]], j) => {
    const c = part(kind, id, slots[j][0], slots[j][1]);
    if (n) {
      if (kind === "supply") c.volts = n;
      else c.ohms = n;
    }
    if (i === 1 && kind === "lamp") c.volts = 12;
    return { ...c, link };
  });
  if (solution)
    for (const group of t.nets) {
      const [a, ...rest] = group.split(" ");
      rest.forEach((b) =>
        p.wires.push({ id: uid(), a: key(a), b: key(b), via: [] }),
      );
    }
  return p;
}
const close = (x: number, y: number) =>
  Math.abs(x - y) < Math.max(1e-6, Math.abs(y) * 0.001);
/** Независимая проверка нескольких состояний при неизменных исходных приборах. */
export function assess(
  p: Project,
  m: Meter,
  running: boolean,
  selected: string[],
) {
  const t = tasks[p.task!];
  if (t.diagnosis) {
    const wire = p.wires.find((w) => w.id === p.fault);
    if (!wire || selected.length !== 1 || selected[0] !== p.fault)
      return "Выберите один повреждённый провод.";
    if (
      running ||
      !["Ω", ")))"].includes(m.mode) ||
      !m.com ||
      m.socket !== "VΩ" ||
      ![m.red, m.black].includes(wire.a) ||
      ![m.red, m.black].includes(wire.b)
    )
      return "Остановите расчёт и оставьте щупы на концах выделенного провода в режиме Ω или прозвонки.";
    return "";
  }
  const ref = exercise(p.task!, true);
  for (const c of ref.parts) {
    const a = p.parts.find((q) => q.id === c.id);
    if (!a || a.kind !== c.kind || a.ohms !== c.ohms || a.volts !== c.volts)
      return "Восстановите исходный прибор " + c.name + " и его номиналы.";
  }
  if (t.mount) {
    const err = check(p);
    if (err.length) return err.join(", ");
  }
  if (t.meter) {
    const [mode, a, b] = t.meter;
    const v = measure(p, idle(), running, m).value;
    if (
      m.mode !== mode ||
      m.red !== key(a) ||
      m.black !== key(b) ||
      v === undefined ||
      !close(v, mode === "Ω" ? 2000 : 24)
    )
      return "Проверьте режим, полярность щупов и показания прибора.";
  }
  let x = idle(),
    y = idle();
  for (const level of t.levels ?? [50])
    for (const press of t.cases ?? [""]) {
      const pressed = press.split(" ").filter(Boolean);
      const a = simulate({ ...p, level }, { ...x, pressed }),
        b = simulate({ ...ref, level }, { ...y, pressed });
      x = a.state;
      y = b.state;
      if (a.error) return a.error;
      if (x.tripped.length) return "Сработала токовая защита.";
      const phase =
        (t.levels ? level + " л" : press || "Кнопки отпущены") + ". ";
      for (const c of ref.parts) {
        const i = b.current[c.id];
        if (
          i !== undefined &&
          !close(Math.abs(a.current[c.id] ?? 0), Math.abs(i))
        )
          return (
            phase +
            c.name +
            ": ожидается " +
            (Math.abs(i) * 1000).toFixed(2) +
            " мА. Проверьте путь тока и падение напряжения."
          );
        if (x.active.includes(c.id) !== y.active.includes(c.id))
          return phase + "Проверьте состояние " + c.name + " и полярность.";
        if (c.link) {
          if (p.parts.find((q) => q.id === c.id)?.link !== c.link)
            return "Проверьте связь контакта с катушкой.";
          const z = simulate(
            { ...p, parts: p.parts.filter((q) => q.id !== c.id) },
            { ...x, pressed },
          );
          if (
            x.active.length &&
            z.state.active.length === x.active.length &&
            c.kind === "no" &&
            t.cases?.length === 3 &&
            ref.parts.some(
              (q) =>
                q.kind === "lamp" || q.kind === "pump" || q.kind === "valve",
            )
          )
            return (
              "Проверьте, что нагрузка действительно зависит от контакта " +
              c.name
            );
        }
        if (
          library[c.kind].pins.length === 2 &&
          i !== undefined &&
          Math.abs(i) > 1e-6 &&
          a.voltage(pin(c), pin(c, 1)) === undefined
        )
          return "Нет общей опоры";
      }
    }
  return "";
}
