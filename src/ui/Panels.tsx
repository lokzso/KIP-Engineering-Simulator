import { Tank } from "../process/Tank";
import { useState, type PointerEvent } from "react";
import {
  ChevronDown,
  Search,
  Boxes,
  SlidersHorizontal,
  Gauge,
  RotateCw,
  Copy,
  Trash2,
  Group,
  X,
  Plus,
} from "lucide-react";
import {
  library,
  kinds,
  categories,
  coil,
  contact,
  pin,
  protection,
  type Kind,
} from "../core/library";
import { measure } from "../core/meter";
import { SymbolView } from "../editor/Symbol";
import {
  add,
  edit,
  patch,
  remove,
  transform,
  set,
  get,
  useApp,
} from "../store";
import { Meter } from "./Meter";
export function Close() {
  return (
    <button
      className="mobile"
      title="Свернуть"
      onClick={() => set({ panel: "" })}
    >
      <X />
    </button>
  );
}
export function Library() {
  const { running } = useApp();
  const [query, search] = useState("");
  function drag(e: PointerEvent, k: Kind) {
    if (e.pointerType === "mouse" || running) return;
    const target = e.currentTarget as HTMLElement;
    target.setPointerCapture(e.pointerId);
    target.onpointerup = (end) => {
      const svg = document.querySelector<SVGSVGElement>("#diagram");
      const g = svg?.firstElementChild as SVGGElement;
      if (
        !g ||
        end.clientX < target.closest("aside")!.getBoundingClientRect().right
      )
        return;
      const p = new DOMPoint(end.clientX, end.clientY).matrixTransform(
        g.getScreenCTM()!.inverse(),
      );
      add(k, { x: Math.round(p.x / 15) * 15, y: Math.round(p.y / 15) * 15 });
    };
  }
  return (
    <>
      <div className="panelTitle">
        <Boxes />
        Библиотека
        <div className="grow" />
        <Close />
      </div>
      <div className="search">
        <Search />
        <input
          value={query}
          onChange={(e) => search(e.target.value)}
          placeholder="Поиск компонентов"
          aria-label="Поиск компонентов"
        />
        {query ? (
          <button onClick={() => search("")}>
            <X />
          </button>
        ) : (
          <kbd>/</kbd>
        )}
      </div>
      <div className="scroll grow">
        {categories.map((cat, i) => {
          const group = kinds.filter(
            (k) =>
              library[k].category === i &&
              (library[k].title + " " + library[k].prefix)
                .toLowerCase()
                .includes(query.toLowerCase()),
          );
          return group.length ? (
            <details key={cat} open>
              <summary>
                <ChevronDown />
                {cat}
                <small>{group.length}</small>
              </summary>
              <div className="cards">
                {group.map((k) => (
                  <button
                    title={library[k].title}
                    key={k}
                    data-kind={k}
                    disabled={running}
                    draggable
                    onDragStart={(e) => e.dataTransfer.setData("text/plain", k)}
                    onPointerDown={(e) => drag(e, k)}
                    onClick={() => add(k)}
                  >
                    <Plus className="addIcon" />
                    <svg viewBox="-49 -49 98 98">
                      <g
                        transform={
                          [
                            "fuse",
                            "terminal",
                            "resistor",
                            "breaker",
                            "button",
                            "stop",
                            "no",
                            "nc",
                          ].includes(k)
                            ? "rotate(90)"
                            : undefined
                        }
                      >
                        <SymbolView kind={k} small />
                      </g>
                    </svg>
                    {library[k].title}
                  </button>
                ))}
              </div>
            </details>
          ) : null;
        })}
        {!kinds.some((k) =>
          (library[k].title + " " + library[k].prefix)
            .toLowerCase()
            .includes(query.toLowerCase()),
        ) && <p className="p-4">Ничего не найдено</p>}
      </div>
    </>
  );
}
function Props() {
  const { cab, p, selected, running, runtime, m } = useApp();
  const c = p.parts.find((q) => selected.includes(q.id)),
    w = p.wires.find((q) => selected.includes(q.id));
  const { result } = measure(p, runtime, running, m);
  function wire(data: Partial<typeof w>) {
    edit({ wires: p.wires.map((v) => (v === w ? { ...v, ...data } : v)) });
  }
  const u = c ? result.voltage(pin(c), pin(c, 1)) : undefined;
  const i = c ? result.current[c.id] : undefined;
  return (
    <div className="props scroll">
      {!c && !w && <p className="help">Выберите прибор или провод на схеме.</p>}
      {c && (
        <>
          <h3>{library[c.kind].title}</h3>
          <p className="help">{library[c.kind].description}</p>
          <fieldset disabled={running}>
            <label>
              Обозначение
              <input
                value={c.name}
                maxLength={50}
                onChange={(e) => patch(c.id, { name: e.target.value })}
              />
            </label>
            {(["volts", "ohms", "limit"] as const).map(
              (k) =>
                (k === "limit"
                  ? protection(c) || c.kind === "float"
                  : !!library[c.kind][k]) && (
                  <label key={k}>
                    {
                      {
                        volts: "Напряжение, В",
                        ohms: "Сопротивление, Ом",
                        limit: c.kind === "float" ? "Порог, л" : "Порог, А",
                      }[k]
                    }
                    <input
                      type="number"
                      min=".001"
                      step="any"
                      defaultValue={c[k]}
                      key={c.id + k + c[k]}
                      onBlur={(e) => {
                        const n = Number(e.target.value);
                        if (n >= 0.001 && n <= 1e7) patch(c.id, { [k]: n });
                        else e.target.value = String(c[k]);
                      }}
                    />
                  </label>
                ),
            )}
            {contact(c) && (
              <label>
                Катушка
                <select
                  value={c.link ?? ""}
                  onChange={(e) => patch(c.id, { link: e.target.value })}
                >
                  <option value="">Не выбрана</option>
                  {p.parts.filter(coil).map((q) => (
                    <option value={q.id} key={q.id}>
                      {q.name}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </fieldset>
          {running && (
            <div className="readout">
              {library[c.kind].pins.map((name, j) => (
                <div key={j}>
                  {name}{" "}
                  <span>
                    {result.potential(pin(c, j))?.toFixed(2) ?? "—"} В
                  </span>
                </div>
              ))}
              <div>
                Напряжение <span>{u?.toFixed(2) ?? "—"} В</span>
              </div>
              <div>
                Ток ветви <span>{i?.toFixed(4) ?? "—"} А</span>
              </div>
            </div>
          )}
        </>
      )}
      {w && (
        <fieldset disabled={running}>
          <h3>Провод {p.wires.indexOf(w) + 1}</h3>
          <label>
            Маркировка
            <input
              value={w.label ?? ""}
              onChange={(e) => wire({ label: e.target.value })}
            />
          </label>
          <label>
            Сечение, мм²
            <select
              value={w.section ?? 1}
              onChange={(e) => wire({ section: +e.target.value })}
            >
              {[0.5, 0.75, 1, 1.5, 2.5, 4].map((n) => (
                <option key={n}>{n}</option>
              ))}
            </select>
          </label>
          <label>
            Цвет
            <input
              type="color"
              value={w.color || "#a3b6cc"}
              onChange={(e) => wire({ color: e.target.value })}
            />
          </label>
          <button onClick={() => wire({ broken: !w.broken })}>
            {w.broken ? "Восстановить" : "Разорвать цепь"}
          </button>
          <button onClick={() => wire(cab ? { track: [] } : { via: [] })}>
            Автотрассировка
          </button>
        </fieldset>
      )}
      {((c && !cab) || w) && !running && (
        <div className="flex gap-2 mt-5">
          {c && (
            <>
              <button title="Поворот (R)" onClick={() => transform("rotate")}>
                <RotateCw />
              </button>
              <button
                title="Копия"
                onClick={() => {
                  transform("copy");
                  transform("paste");
                }}
              >
                <Copy />
              </button>
              <button
                title="Группировка"
                disabled={selected.length < 2}
                onClick={() => transform("group")}
              >
                <Group />
              </button>
            </>
          )}
          <button title="Удалить" onClick={remove}>
            <Trash2 />
          </button>
        </div>
      )}
    </div>
  );
}
export function Inspector() {
  const { right } = useApp();
  return (
    <>
      <div className="tabs">
        <button
          className={right === "meter" ? "chosen" : ""}
          onClick={() => set({ right: "meter" })}
        >
          <Gauge />
          Мультиметр
        </button>
        <button
          className={right === "props" ? "chosen" : ""}
          onClick={() => set({ right: "props" })}
        >
          <SlidersHorizontal />
          Свойства
        </button>
        <Close />
      </div>
      <Tank />
      {right === "meter" ? (
        <div className="scroll">
          <Meter />
        </div>
      ) : (
        <Props />
      )}
    </>
  );
}
export function mobile(panel: "props" | "meter" | "library") {
  set({
    panel: get().panel === panel ? "" : panel,
    ...(panel === "library" ? {} : { right: panel }),
  });
}
