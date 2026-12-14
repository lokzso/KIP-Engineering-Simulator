import { t } from "./ui/locale";
import { useScan } from "./plc/Ladder";
import { lesson } from "./education/Learning";
import { CabinetView, MountPanel, toggleCab } from "./cabinet/Cabinet";
import { createRoot } from "react-dom/client";
import { useEffect, useState } from "react";
import {
  GraduationCap,
  Server,
  MousePointer2,
  Hand,
  Waypoints,
  Type,
  Undo2,
  Redo2,
  Trash2,
  RotateCw,
  Play,
  Square,
  Settings,
  FolderOpen,
  ChevronDown,
  ChevronUp,
  Save,
  CircleHelp,
  Maximize2,
  CheckCheck,
  Boxes,
  Gauge,
  SlidersHorizontal,
  Grid2X2,
  Magnet,
  Terminal,
  TriangleAlert,
  CircleCheck,
  CircuitBoard,
  Menu,
  Activity,
  Command,
  PanelLeft,
  PanelRight,
  FilePlus2,
  Info,
} from "lucide-react";
import { Diagram } from "./editor/Diagram";
import { Library, Inspector, mobile } from "./ui/Panels";
import { Dialogs } from "./ui/Dialogs";
import {
  useApp,
  set,
  get,
  open,
  history,
  persist,
  remove,
  transform,
  run,
  type Tool,
} from "./store";
import { projects } from "./storage/projects";
import { measure } from "./core/meter";
import "./style.css";
function keys(e: KeyboardEvent) {
  const s = get(),
    k = e.key.toLowerCase(),
    ctrl = e.ctrlKey || e.metaKey;
  if (k === "escape") {
    set({
      panel: "",
      dialog: "",
      tool: "select",
      via: [],
      from: "",
      probe: "",
      selected: [],
    });
    return;
  }
  if (s.cab && ["delete", "backspace", "r", "v", "g"].includes(k)) return;
  if (
    s.dialog ||
    ["INPUT", "SELECT", "TEXTAREA"].includes((e.target as HTMLElement).tagName)
  )
    return;
  if (ctrl && "czyvskg".includes(k)) {
    e.preventDefault();
    if (k === "s") persist(true);
    if (k === "k") set({ dialog: "commands" });
    if (k === "z" || k === "y") history(k === "z" && !e.shiftKey);
    if (k === "c" || k === "v" || k === "g")
      transform(k === "c" ? "copy" : k === "g" ? "group" : "paste");
  } else if (k === "delete" || k === "backspace") remove();
  else if (k === "r") transform("rotate");
  else if (k === "/") {
    e.preventDefault();
    document.querySelector<HTMLInputElement>(".search input")?.focus();
  }
}
function Toolbar() {
  const { tool, running, selected, past, future } = useApp();
  const tools: [Tool, string, typeof Hand][] = [
    ["select", "Выбор", MousePointer2],
    ["pan", "Перемещение", Hand],
    ["wire", "Провод", Waypoints],
    ["text", "Текст", Type],
  ];
  return (
    <div className="floating tools">
      {tools.map(([t, title, Icon]) => (
        <button
          key={t}
          title={title}
          disabled={running && (t === "wire" || t === "text")}
          className={tool === t ? "active" : ""}
          onClick={() => set({ tool: t, from: "", via: [], probe: "" })}
        >
          <Icon />
        </button>
      ))}
      <i />
      <button
        title="Повернуть (R)"
        disabled={running || !selected.length}
        onClick={() => transform("rotate")}
      >
        <RotateCw />
      </button>
      <button
        title="Удалить (Del)"
        disabled={running || !selected.length}
        onClick={remove}
      >
        <Trash2 />
      </button>
      <i />
      <button
        title="Отменить"
        disabled={running || !past.length}
        onClick={() => history()}
      >
        <Undo2 />
      </button>
      <button
        title="Повторить"
        disabled={running || !future.length}
        onClick={() => history(false)}
      >
        <Redo2 />
      </button>
    </div>
  );
}
function Console() {
  const { logs, running, runtime, m, p } = useApp();
  const [tab, show] = useState("log");
  const { message, result } = measure(p, runtime, running, m);
  const errors = [
    result.error,
    message,
    ...p.parts
      .filter((c) => runtime.tripped.includes(c.id))
      .map((c) => c.name + " • сработала защита"),
  ].filter(Boolean);
  return (
    <div className="console">
      <div className="flex items-center">
        <button
          className={tab === "log" ? "chosen" : ""}
          onClick={() => show(tab === "log" ? "" : "log")}
        >
          <Terminal />
          Журнал событий
        </button>
        <button
          className={tab === "errors" ? "chosen" : ""}
          onClick={() => show(tab === "errors" ? "" : "errors")}
        >
          <TriangleAlert />
          Диагностика<small>{errors.length}</small>
        </button>
        <div className="grow" />
        <button
          title="Развернуть / свернуть"
          onClick={() => show(tab ? "" : "log")}
        >
          {tab ? <ChevronDown /> : <ChevronUp />}
        </button>
      </div>
      {tab && (
        <div className="entries scroll">
          {tab === "log" ? (
            [...logs].reverse().map((l, i) => (
              <div key={i}>
                <time>{l.time}</time>
                {l.error ? (
                  <TriangleAlert className="danger" />
                ) : i === 0 ? (
                  <CircleCheck className="good" />
                ) : (
                  <Info className="blue" />
                )}
                {l.text}
              </div>
            ))
          ) : errors.length ? (
            errors.map((e) => (
              <div key={e}>
                <TriangleAlert className="danger" />
                {e}
              </div>
            ))
          ) : (
            <div>
              <CircleCheck className="good" />
              Активных предупреждений нет
            </div>
          )}
        </div>
      )}
    </div>
  );
}
function Resize({ side }: { side: "left" | "right" }) {
  return (
    <div
      className={"resize " + side + "Grip"}
      role="separator"
      onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)}
      onPointerMove={(e) => {
        if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
        const width = side === "left" ? e.clientX : innerWidth - e.clientX;
        e.currentTarget.parentElement!.style.width =
          Math.max(
            side === "left" ? 224 : 272,
            Math.min(innerWidth * 0.29, width),
          ) + "px";
      }}
    />
  );
}
function App() {
  useScan();
  const {
    cab,
    ready,
    p,
    panel,
    status,
    light,
    running,
    grid,
    snap,
    runtime,
    m,
  } = useApp();
  const [left, L] = useState(true),
    [right, R] = useState(true);
  const { result, message, value } = measure(p, runtime, running, m);
  useEffect(() => {
    projects()
      .then((list) =>
        open(
          list.find((a) => a.id === localStorage.last) ?? list[0] ?? get().p,
        ),
      )
      .catch(() => open(get().p));
    window.addEventListener("keydown", keys);
    return () => window.removeEventListener("keydown", keys);
  }, []);
  if (!ready) return null;
  return (
    <main className={light ? "light" : ""}>
      <header>
        <button
          title="Главное меню"
          className="brand"
          onClick={() => set({ dialog: "home" })}
        >
          <img src="./kip.svg" />
          KIP <span>Simulator</span>
        </button>
        <i />
        <button
          className="projectName"
          title="Меню проекта"
          onClick={() => set({ dialog: "projects" })}
        >
          <FolderOpen />
          <span>{p.name}</span>
          <ChevronDown />
        </button>
        <button
          className="desk"
          title={t.project}
          onClick={() => set({ dialog: "new" })}
        >
          <FilePlus2 />
        </button>
        <button className="desk" title={t.save} onClick={() => persist(true)}>
          <Save />
        </button>
        <div className="grow" />
        <button
          title="Практические задания"
          className={"learn " + (p.task !== undefined ? "active" : "")}
          onClick={lesson}
        >
          <GraduationCap />
          <span className="desk">
            {p.task !== undefined ? "Задание" : "Практика"}
          </span>
        </button>
        <button
          className="mobile"
          title={cab ? "Схема" : "Шкаф"}
          onClick={toggleCab}
        >
          {cab ? <CircuitBoard /> : <Server />}
        </button>
        <button
          className="desk"
          title="Команды (Ctrl+K)"
          onClick={() => set({ dialog: "commands" })}
        >
          <Command />
        </button>
        <button
          className="desk"
          title="Справка"
          onClick={() => set({ dialog: "help" })}
        >
          <CircleHelp />
        </button>
        <button
          className="desk"
          title="Настройки"
          onClick={() => set({ dialog: "settings" })}
        >
          <Settings />
        </button>
        <i />
        <button className={"start " + (running ? "stop" : "")} onClick={run}>
          {running ? (
            <Square fill="currentColor" />
          ) : (
            <Play fill="currentColor" />
          )}
          {running ? t.stop : t.start}
        </button>
      </header>
      <div className="workspace">
        {panel && (
          <div className="mobile shade" onClick={() => set({ panel: "" })} />
        )}
        <aside
          className={
            "left " +
            (left ? "" : "hide ") +
            (panel === "library" ? "shown" : "")
          }
        >
          {cab ? <MountPanel /> : <Library />}
          <Resize side="left" />
        </aside>
        <div className="middle">
          <div className="sheet desk">
            <button onClick={() => L(!left)} title="Библиотека">
              <PanelLeft />
            </button>
            <button
              className={!cab ? "chosen" : ""}
              onClick={() => cab && toggleCab()}
            >
              <CircuitBoard />
              Схема 1
            </button>
            <button
              className={cab ? "chosen" : ""}
              onClick={() => !cab && toggleCab()}
            >
              <Server />
              Шкаф
            </button>
            <button onClick={() => set({ dialog: "lad" })}>LAD</button>
            <span className="grow" />
            <span className={"state " + (running ? "good" : "")}>
              <b />
              {running ? "Симуляция идёт" : "Остановлено"}
            </span>
            {document.fullscreenEnabled && (
              <button
                title="На весь экран"
                onClick={() =>
                  document.fullscreenElement
                    ? document.exitFullscreen()
                    : document.documentElement.requestFullscreen()
                }
              >
                <Maximize2 />
              </button>
            )}
            <button title="Правая панель" onClick={() => R(!right)}>
              <PanelRight />
            </button>
          </div>
          <div className="stage">
            {cab ? (
              <CabinetView />
            ) : (
              <>
                <Diagram />
                <Toolbar />
              </>
            )}
            {value !== undefined && (
              <button className="mobile live" onClick={() => mobile("meter")}>
                {value.toFixed(2)} {m.mode === ")))" ? "Ω" : m.mode}
              </button>
            )}
            {(result.error || message) && (
              <div className="alarm">{result.error || message}</div>
            )}
          </div>
          <Console />
        </div>
        <aside
          className={
            "right " +
            (right ? "" : "hide ") +
            (panel === "meter" || panel === "props" ? "shown" : "")
          }
        >
          <Inspector />
          <Resize side="right" />
        </aside>
      </div>
      <footer className="desk">
        <Activity />
        {p.parts.some((c) => c.kind === "ac") ? "AC RMS" : "DC"} · Учебный режим
        <i />
        <CheckCheck />
        {status}
        <div className="grow" />
        {p.parts.length} эл.
        <i />
        {p.wires.length} пров.
        <i />
        <Grid2X2 />
        Сетка {grid}
        <button
          title="Привязка"
          className={snap ? "good" : ""}
          onClick={() => set({ snap: !snap })}
        >
          <Magnet />
        </button>
      </footer>
      <nav className="mobile">
        <button onClick={() => mobile("library")}>
          <Boxes />
          {cab ? "Монтаж" : t.library}
        </button>
        <button onClick={() => mobile("meter")}>
          <Gauge />
          Мультиметр
        </button>
        <button onClick={() => mobile("props")}>
          <SlidersHorizontal />
          Свойства
        </button>
        <button onClick={() => set({ dialog: "commands" })}>
          <Menu />
          Меню
        </button>
      </nav>
      <Dialogs />
    </main>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
