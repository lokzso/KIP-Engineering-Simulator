import { Book } from "../education/Book";
import { exportDrawing } from "../editor/export";
import { Ladder } from "../plc/Ladder";
import { Learning } from "../education/Learning";
import { useEffect, useState } from "react";
import {
  X,
  Plus,
  FileJson,
  Download,
  FolderOpen,
  CircuitBoard,
  Play,
  Settings,
  BookOpen,
  Save,
  Search,
} from "lucide-react";
import { blank, demo, type Project } from "../core/library";
import { parse, projects } from "../storage/projects";
import { useApp, set, open, persist, run } from "../store";
export function download(name: string, data: string, type: string) {
  const url = URL.createObjectURL(new Blob([data], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
export function Dialogs() {
  const { dialog, p, cab, light, snap, grid, numbers } = useApp();
  const [list, load] = useState<Project[]>([]),
    [q, query] = useState(""),
    [error, fail] = useState("");
  useEffect(() => {
    if (dialog === "projects")
      persist()
        .then(projects)
        .then(load)
        .catch(() => fail("Ошибка чтения проектов"));
    query("");
    fail("");
  }, [dialog]);
  if (!dialog) return null;
  function close() {
    set({ dialog: "" });
  }
  async function start(next: Project) {
    await persist();
    open(next);
  }
  return (
    <div
      className="overlay"
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <section role="dialog">
        <div className="flex justify-between items-center mb-5">
          <h2>
            {
              {
                book: "Обучение",
                catalog: "Справочник оборудования",
                lad: "ПЛК · LAD",
                home: "KIP Simulator",
                lesson: "Задание",
                practice: "Практические задания",
                progress: "Статистика обучения",
                projects: "Мои проекты",
                new: "Новый проект",
                settings: "Настройки",
                help: "Быстрый старт",
                commands: "Команды",
              }[dialog]
            }
          </h2>
          <button title="Закрыть" onClick={close}>
            <X />
          </button>
        </div>
        {(dialog === "book" || dialog === "catalog") && (
          <Book catalog={dialog === "catalog"} />
        )}
        {dialog === "lad" && <Ladder />}
        {["home", "practice", "progress", "lesson"].includes(dialog) && (
          <Learning key={dialog} />
        )}
        {dialog === "new" && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const name = String(
                new FormData(e.currentTarget).get("project"),
              ).trim();
              if (name) start(blank(name));
            }}
          >
            <label>
              Название
              <input
                autoFocus
                required
                name="project"
                maxLength={60}
                placeholder="Название проекта"
              />
            </label>
            <button className="primary mt-4">
              <Plus />
              Создать проект
            </button>
          </form>
        )}
        {dialog === "projects" && (
          <>
            <div className="flex gap-2 flex-wrap">
              <button
                className="primary"
                onClick={() => set({ dialog: "new" })}
              >
                <Plus />
                Новый проект
              </button>
              <button onClick={close}>Продолжить</button>
              <button onClick={() => start(demo())}>
                <CircuitBoard />
                Пример
              </button>
            </div>
            <div className="my-5">
              {list.map((a) => (
                <button className="project" key={a.id} onClick={() => open(a)}>
                  <FolderOpen />
                  {a.name}
                  <small>
                    {a.parts.length} эл. ·{" "}
                    {new Date(a.updated).toLocaleDateString("ru")}
                  </small>
                </button>
              ))}
            </div>
            <div className="flex gap-2 flex-wrap">
              <label className="file">
                <FileJson />
                Импорт JSON
                <input
                  hidden
                  type="file"
                  accept=".json"
                  onChange={async (e) => {
                    try {
                      await start(parse(await e.target.files![0].text()));
                    } catch {
                      fail("Некорректный файл проекта");
                    }
                  }}
                />
              </label>
              <button
                onClick={() =>
                  download(
                    p.name + ".json",
                    JSON.stringify(p),
                    "application/json",
                  )
                }
              >
                <Download />
                Экспорт JSON
              </button>
            </div>
            {!cab && (
              <div className="flex flex-wrap gap-2 mt-3">
                {(["SVG", "PNG", "PDF"] as const).map((f) => (
                  <button
                    key={f}
                    onClick={() =>
                      exportDrawing(f, p.name).catch(() =>
                        fail("Ошибка экспорта"),
                      )
                    }
                  >
                    <Download />
                    {f === "PDF" ? "Печать / PDF" : f}
                  </button>
                ))}
              </div>
            )}
            {error && <p>{error}</p>}
          </>
        )}
        {dialog === "settings" && (
          <>
            <label>
              Тема
              <select
                value={light ? "light" : "dark"}
                onChange={(e) => {
                  localStorage.theme = e.target.value;
                  set({ light: !light });
                }}
              >
                <option value="dark">Тёмная</option>
                <option value="light">Светлая</option>
              </select>
            </label>
            <label>
              Шаг сетки
              <select
                value={grid}
                onChange={(e) => set({ grid: +e.target.value })}
              >
                {[5, 10, 15, 30].map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
            </label>
            <label>
              <input
                type="checkbox"
                checked={snap}
                onChange={() => set({ snap: !snap })}
              />{" "}
              Привязка к сетке
            </label>
            <label>
              <input
                type="checkbox"
                checked={numbers}
                onChange={() => set({ numbers: !numbers })}
              />{" "}
              Нумерация проводов
            </label>
          </>
        )}
        {dialog === "commands" && (
          <>
            <input
              autoFocus
              placeholder="Найти команду"
              value={q}
              onChange={(e) => query(e.target.value)}
            />
            {[
              "Новый проект",
              "Мои проекты",
              "Сохранить",
              "Запуск / остановка",
              "Настройки",
              "Справка",
              "ПЛК · LAD",
            ].map((label, i) => {
              const Icon = [
                Plus,
                Search,
                Save,
                Play,
                Settings,
                BookOpen,
                CircuitBoard,
              ][i];
              return (
                label.toLowerCase().includes(q.toLowerCase()) && (
                  <button
                    key={label}
                    className="project"
                    onClick={() => {
                      close();
                      [
                        () => set({ dialog: "new" }),
                        () => set({ dialog: "projects" }),
                        () => persist(true),
                        run,
                        () => set({ dialog: "settings" }),
                        () => set({ dialog: "help" }),
                        () => set({ dialog: "lad" }),
                      ][i]();
                    }}
                  >
                    <Icon />
                    {label}
                  </button>
                )
              );
            })}
          </>
        )}
        {dialog === "help" && (
          <article>
            <h3>Запустите схему</h3>Удерживайте SB1. На катушку K1 поступит
            питание, контакт K1.1 замкнётся и зажжёт HL1. Подключите красный щуп
            к A1, чёрный к A2, удерживайте SB1.
            <h3>Соберите свою</h3>Откройте меню проекта → Новый проект. Нажмите
            карточку или перенесите её на поле. Соедините кружки выводов двумя
            касаниями. Между ними можно поставить точки изгиба. Для ответвлений
            используйте один вывод или элемент «Узел». Пересечения не
            соединяются.
            <h3>Управление</h3>Тяните фон для перемещения. Масштаб меняется
            колёсиком или двумя пальцами. Удерживайте элемент для вызова меню.
            Shift — выбор нескольких, R — поворот, Del — удаление, Ctrl + Z / Y,
            C / V, S, K. Esc — отмена инструмента.
            <h3>Ограничения</h3>Учебная модель DC и однофазного AC (RMS без
            реактивности), не для проектирования. Условные обозначения упрощены.
            Цвет проводов обозначает подключение к полюсам, а не измеренный
            потенциал. Идеальные источники, резистивные нагрузки, мгновенные
            реле и защита. После остановки источники отсоединены. Напряжения
            указаны относительно минуса источника своего острова. Все приборы
            универсальные.
          </article>
        )}
      </section>
    </div>
  );
}
