import type { Rung } from "../plc/model";
import type { Cabinet } from "../cabinet/model";
export type Point = { x: number; y: number };
export const categories = [
  "Питание и защита",
  "Управление",
  "Нагрузки",
  "Прочее",
  "Резервуар и КИП",
  "ПЛК",
  "Однофазная сеть",
];
const spec = (
  title: string,
  prefix: string,
  category: number,
  pins: string[],
  ohms = 0,
  volts = 24,
  description = "",
) => ({ title, prefix, category, pins, ohms, volts, description });
export const library = {
  supply: spec(
    "Источник DC",
    "G",
    0,
    ["+", "−"],
    0,
    24,
    "Идеальный источник постоянного напряжения.",
  ),
  fuse: spec(
    "Предохранитель",
    "FU",
    0,
    ["1", "2"],
    0.01,
    0,
    "Разрывает цепь при превышении уставки.",
  ),
  breaker: spec(
    "Автомат",
    "QF",
    0,
    ["1", "2"],
    0.01,
    0,
    "Ручное отключение и мгновенная токовая защита.",
  ),
  terminal: spec(
    "Клемма",
    "XT",
    0,
    ["1", "2"],
    0,
    0,
    "Соединяет два проводника.",
  ),
  button: spec(
    "Кнопка NO",
    "SB",
    1,
    ["13", "14"],
    0,
    0,
    "Нажатие замыкает цепь, отпускание размыкает.",
  ),
  stop: spec(
    "Кнопка NC",
    "SB",
    1,
    ["21", "22"],
    0,
    0,
    "Нажатие размыкает цепь.",
  ),
  relay: spec(
    "Реле",
    "K",
    1,
    ["A1", "A2"],
    600,
    24,
    "При добавлении создаётся связанный контакт NO.",
  ),
  contactor: spec(
    "Контактор",
    "KM",
    1,
    ["A1", "A2"],
    240,
    24,
    "Катушка с одним вспомогательным контактом.",
  ),
  no: spec(
    "Контакт NO",
    "KA",
    1,
    ["13", "14"],
    0,
    0,
    "Замыкается при срабатывании связанной катушки.",
  ),
  nc: spec(
    "Контакт NC",
    "KA",
    1,
    ["21", "22"],
    0,
    0,
    "Размыкается при срабатывании связанной катушки.",
  ),
  lamp: spec(
    "Лампа",
    "HL",
    2,
    ["X1", "X2"],
    120,
    24,
    "Резистивная сигнальная лампа.",
  ),
  resistor: spec(
    "Резистор",
    "R",
    2,
    ["1", "2"],
    1000,
    0,
    "Линейное сопротивление.",
  ),
  pump: spec(
    "Насос",
    "M",
    4,
    ["+", "−"],
    24,
    24,
    "Резистивная модель. Подача в бак 4 л/с при прямой полярности.",
  ),
  valve: spec(
    "Клапан",
    "Y",
    4,
    ["+", "−"],
    96,
    24,
    "Слив из бака 2 л/с при прямой полярности.",
  ),
  float: spec(
    "Поплавок",
    "LS",
    4,
    ["1", "2"],
    0,
    0,
    "Сухой контакт замыкается при достижении порога уровня.",
  ),
  transmitter: spec(
    "Уровень 4–20 мА",
    "LT",
    4,
    ["+", "−"],
    0,
    0,
    "Двухпроводный регулятор тока. Требует минимум 8 В на приборе и внешнего питания.",
  ),
  analog: spec(
    "Уровень 0–10 В",
    "LE",
    4,
    ["OUT", "0"],
    0,
    0,
    "Идеальный активный выход, линейно от 0 до 100 л.",
  ),
  di: spec(
    "Вход DI",
    "I",
    5,
    ["+", "−"],
    2400,
    24,
    "Дискретный вход. Единица при прямом напряжении от 80% номинала.",
  ),
  do: spec(
    "Выход DO",
    "Q",
    5,
    ["13", "14"],
    0,
    0,
    "Сухой выходной контакт программы LAD.",
  ),
  ac: spec(
    "Источник AC",
    "G",
    6,
    ["L", "N"],
    0,
    230,
    "Идеальный синусоидальный источник. Вводится действующее напряжение, без реактивности.",
  ),
  motor: spec(
    "Двигатель AC",
    "M",
    6,
    ["U", "V"],
    230,
    230,
    "Условная активная нагрузка. Пуск от 80% номинального напряжения. Без инерции и пускового тока.",
  ),
  node: spec("Узел", "X", 3, ["•"]),
  text: spec("Примечание", "T", 3, []),
};
export type Kind = keyof typeof library;
export const kinds = Object.keys(library) as Kind[];
export type Part = Point & {
  kind: Kind;
  id: string;
  name: string;
  rotation: number;
  ohms: number;
  volts: number;
  limit: number;
  link?: string;
  group?: string;
};
export type Wire = {
  section?: number;
  track?: Point[];
  id: string;
  a: string;
  b: string;
  via: Point[];
  broken?: boolean;
  label?: string;
  color?: string;
};
export type Project = {
  program?: Rung[];
  task?: number;
  fault?: string;
  exam?: boolean;
  level?: number;
  cabinet?: Cabinet;
  version: 1;
  id: string;
  name: string;
  parts: Part[];
  wires: Wire[];
  updated: number;
};
export const coil = (p: Part) => p.kind === "relay" || p.kind === "contactor";
export const contact = (p: Part) => p.kind === "no" || p.kind === "nc";
export const protection = (p: Part) =>
  p.kind === "breaker" || p.kind === "fuse";
export const push = (p: Part) => p.kind === "button" || p.kind === "stop";
export const pin = (p: Part, i = 0) => p.id + ":" + i;
export function part(
  kind: Kind,
  id: string,
  x: number,
  y: number,
  name = id,
): Part {
  const { ohms, volts } = library[kind];
  return {
    kind,
    id,
    x,
    y,
    name,
    ohms,
    volts,
    rotation: 0,
    limit: kind === "float" ? 75 : 2,
  };
}
export const uid = () =>
  crypto.randomUUID?.() ??
  Array.from(crypto.getRandomValues(new Uint8Array(16)), (n) =>
    n.toString(16).padStart(2, "0"),
  ).join("");
export const blank = (name: string): Project => ({
  version: 1,
  id: uid(),
  name,
  parts: [],
  wires: [],
  updated: Date.now(),
});
export function demo(): Project {
  const p = blank("Управление реле");
  p.parts = [
    part("supply", "G1", -210, 0),
    part("button", "SB1", 0, -90),
    part("relay", "K1", 0, 90),
    { ...part("no", "K1.1", 210, -90), link: "K1" },
    part("lamp", "HL1", 210, 90),
  ];
  p.wires = [
    ["G1:0", "SB1:0", -180],
    ["SB1:0", "K1.1:0", -180],
    ["SB1:1", "K1:0", 0],
    ["K1.1:1", "HL1:0", 0],
    ["G1:1", "K1:1", 180],
    ["K1:1", "HL1:1", 180],
  ].map(([a, b, y], i) => ({
    a: String(a),
    b: String(b),
    id: uid(),
    via: y
      ? [
          { x: i === 0 || i === 4 ? -210 : 0, y: +y },
          { x: i === 0 || i === 4 ? 0 : 210, y: +y },
        ]
      : [],
  }));
  return p;
}
