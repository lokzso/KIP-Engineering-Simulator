import { useEffect, useState } from "react";
import { get as read, update } from "idb-keyval";
import {
  GraduationCap,
  BookOpen,
  FolderOpen,
  Plus,
  ChartNoAxesCombined,
  Lightbulb,
  ShieldCheck,
  SearchCheck,
  Play,
  SlidersHorizontal,
  Check,
  HelpCircle,
} from "lucide-react";
import { tasks, exercise, assess } from "./tasks";
import { useApp, get, open, set, persist } from "../store";
import { library } from "../core/library";
type RecordItem = {
  i: number;
  time: number;
  score: number;
  exam: boolean;
  errors: number;
};
const key = "learning:1";
async function start(i: number, exam = false) {
  await persist();
  open({ ...exercise(i), exam });
  set({ dialog: "lesson" });
}
const grade = (i: number) =>
  i < 10
    ? "Основы"
    : i < 19
      ? "Управление"
      : i < 25
        ? "Схемы и измерения"
        : "Практика";
export function Learning() {
  const { dialog, p, m, running, selected, hint, mistakes } = useApp();
  const [list, load] = useState<RecordItem[]>([]),
    [result, show] = useState(""),
    [done, pass] = useState(false);
  useEffect(() => {
    read<RecordItem[]>(key)
      .then((a) => load(a ?? []))
      .catch(() => show("Ошибка чтения прогресса"));
  }, []);
  const ids = new Set(list.filter((a) => a.score).map((a) => a.i));
  const xp = Array.from(ids).reduce(
    (s, i) =>
      s + Math.max(...list.filter((a) => a.i === i).map((a) => a.score)),
    0,
  );
  const index = p.task ?? 0,
    t = tasks[index];
  const mistakesByTask = list
    .filter((a) => !a.score)
    .reduce<Record<number, number>>(
      (all, a) => ({ ...all, [a.i]: (all[a.i] ?? 0) + 1 }),
      {},
    );
  const repeat = Object.keys(mistakesByTask)
    .map(Number)
    .sort((a, b) => mistakesByTask[b] - mistakesByTask[a])[0];
  async function verify() {
    const error = assess(p, m, running, selected);
    const score = error
      ? 0
      : Math.max(20, 100 - mistakes * 10 - (hint ? 15 : 0));
    if (error) set({ mistakes: mistakes + 1 });
    pass(!error);
    show(
      error
        ? p.exam
          ? "Зачёт не получен. Повторите проверку после исправления схемы."
          : error
        : "Зачёт · " + score + "/100",
    );
    try {
      await update<RecordItem[]>(key, (a) =>
        [
          {
            i: index,
            time: Date.now(),
            score,
            exam: !!p.exam,
            errors: mistakes + (error ? 1 : 0),
          },
          ...(a ?? []),
        ].slice(0, 1500),
      );
    } catch {
      show("Ошибка записи прогресса");
    }
  }
  if (dialog === "lesson")
    return (
      <article>
        <h3>
          {p.exam ? "Экзамен · " : ""}
          {t.title}
        </h3>
        <p>{t.goal}</p>
        <p className="help">
          {t.mount || t.diagnosis
            ? "Готовая схема"
            : "Исходная схема без проводов"}{" "}
          ·{" "}
          {Object.entries(t.devices)
            .map(([id, [kind]]) => id + " " + library[kind].title)
            .join(", ")}
        </p>
        <p className="help">
          {t.cases
            ? "Проверяются нажатия и отпускания кнопок."
            : t.levels
              ? "Контрольные уровни, л — " + t.levels.join(", ")
              : t.diagnosis
                ? "Проверяются выбранный провод и щупы."
                : "Проверяются исходные номиналы, токи и состояния нагрузки."}{" "}
          Ошибок за сеанс — {mistakes}.
        </p>
        {!p.exam &&
          (hint ? (
            <p className="my-3">{t.hint}</p>
          ) : (
            <button onClick={() => set({ hint: true })}>
              <Lightbulb />
              Подсказка (−15)
            </button>
          ))}
        {result && <h3 className={done ? "good" : "warning"}>{result}</h3>}
        <div className="flex flex-wrap gap-2 mt-4">
          <button onClick={() => set({ dialog: "" })}>К схеме</button>
          <button className="primary" onClick={verify}>
            <Check />
            Проверить
          </button>
          <button onClick={() => set({ dialog: "practice" })}>
            Все задания
          </button>
        </div>
      </article>
    );
  return (
    <div className="learning">
      <div className="flex items-center justify-between">
        <strong>
          Уровень {Math.floor(xp / 500) + 1} · {xp} XP
        </strong>
        <span>
          {ids.size} из {tasks.length} заданий
        </span>
      </div>
      <progress value={ids.size} max={tasks.length} />
      {dialog === "home" ? (
        <>
          <div className="homegrid">
            <button onClick={() => set({ dialog: "book" })}>
              <BookOpen />
              Обучение
            </button>
            <button onClick={() => set({ dialog: "catalog" })}>
              <SearchCheck />
              Справочник
            </button>
            <button onClick={() => set({ dialog: "" })}>
              <Play />
              Продолжить
            </button>
            <button onClick={() => set({ dialog: "new" })}>
              <Plus />
              Новый проект
            </button>
            <button onClick={() => set({ dialog: "projects" })}>
              <FolderOpen />
              Мои проекты
            </button>
            <button onClick={() => set({ dialog: "practice" })}>
              <GraduationCap />
              Практика
            </button>
            <button onClick={() => start(tasks.length - 1)}>
              <SearchCheck />
              Поиск обрыва
            </button>
            <button
              onClick={() =>
                start(
                  10 + Math.floor(Math.random() * (tasks.length - 10)),
                  true,
                )
              }
            >
              <ShieldCheck />
              Экзамен
            </button>
            <button onClick={() => set({ dialog: "progress" })}>
              <ChartNoAxesCombined />
              Статистика
            </button>
            <button onClick={() => set({ dialog: "help" })}>
              <HelpCircle />
              Справка
            </button>
            <button onClick={() => set({ dialog: "settings" })}>
              <SlidersHorizontal />
              Настройки
            </button>
            <button onClick={() => set({ dialog: "commands" })}>
              <BookOpen />
              Команды
            </button>
          </div>
        </>
      ) : dialog === "progress" ? (
        <>
          {["Основы", "Управление", "Схемы и измерения", "Практика"].map(
            (name) => (
              <p key={name}>
                {name} ·{" "}
                {tasks.filter((_, i) => grade(i) === name && ids.has(i)).length}{" "}
                / {tasks.filter((_, i) => grade(i) === name).length}
              </p>
            ),
          )}
          <p>Ошибок проверки · {list.filter((a) => !a.score).length}</p>
          {repeat !== undefined && (
            <button className="project" onClick={() => start(repeat)}>
              Повторить · {tasks[repeat].title}
            </button>
          )}
          {list.some((a) => a.exam && a.score > 0) && (
            <p className="my-4 good">
              Учебный сертификат KIP · Практический экзамен пройден. Не
              подтверждает профессиональную квалификацию.
            </p>
          )}
          <h3 className="my-3">Последние проверки</h3>
          {list.slice(0, 15).map((a) => (
            <p key={a.time}>
              {new Date(a.time).toLocaleDateString("ru")} · {tasks[a.i].title} ·{" "}
              {a.score}/100
            </p>
          ))}
        </>
      ) : (
        tasks.map((t, i) => (
          <div key={t.title}>
            {grade(i) !== grade(i - 1) || i === 0 ? (
              <h3 className="mt-3">{grade(i)}</h3>
            ) : null}
            <button className="project" onClick={() => start(i)}>
              {ids.has(i) ? <Check className="good" /> : i + 1}
              {t.title}
            </button>
          </div>
        ))
      )}
      {result && <p>{result}</p>}
    </div>
  );
}
export function lesson() {
  set({ dialog: get().p.task !== undefined ? "lesson" : "practice" });
}
