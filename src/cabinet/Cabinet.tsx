import {
  lazy,
  Suspense,
  useRef,
  useState,
  type PointerEvent as PE,
} from "react";
import {
  DoorOpen,
  DoorClosed,
  Scan,
  Undo2,
  X,
  Minus,
  Plus,
  Trash2,
} from "lucide-react";
import { library, pin, push, type Point } from "../core/library";
import {
  set,
  get,
  useApp,
  edit,
  log,
  history,
  calculate,
  terminal,
  remove,
} from "../store";
import { Close } from "../ui/Panels";
import {
  cabinet,
  check,
  devices,
  fits,
  place,
  signature,
  type Cabinet,
  type Mount,
} from "./model";

const Three = lazy(() => import("./Three"));
function update(data: Partial<Cabinet>) {
  edit({ cabinet: { ...cabinet(get().p), ...data } });
}
export function toggleCab() {
  const { cab, p, running } = get();
  if (!cab && !p.cabinet && !running) update({});
  set({
    cab: !cab,
    panel: "",
    selected: [],
    tool: "select",
    probe: "",
    from: "",
    via: [],
    right: "meter",
  });
}
export function MountPanel() {
  const { p, running, selected } = useApp();
  const box = cabinet(p),
    errors = check(p);
  const { width, height, panel, rails, ducts, mounts } = box;
  const available = devices(p).filter(
    (c) => !mounts.some((a) => a.id === c.id),
  );
  const [warning, warn] = useState("");
  function row(rail: boolean) {
    for (let y = rail ? 85 : 155; y < height - (rail ? 70 : 36); y += 140) {
      if (rails.includes(y) || ducts.includes(y)) continue;
      update(rail ? { rails: [...rails, y] } : { ducts: [...ducts, y] });
      return;
    }
    warn("Свободных рядов нет");
  }
  return (
    <>
      <div className="panelTitle">
        Монтаж
        <div className="grow" />
        <Close />
      </div>
      <div className="scroll props mount">
        <fieldset disabled={running} onClick={() => warn("")}>
          <label>
            Размер корпуса, мм
            <select
              disabled={!!(mounts.length + rails.length + ducts.length)}
              value={width}
              onChange={(e) =>
                update({
                  width: +e.target.value,
                  height: +e.target.value + 100,
                })
              }
            >
              {[400, 500, 700].map((w) => (
                <option value={w} key={w}>
                  {w} × {w + 100}
                </option>
              ))}
            </select>
          </label>
          <button
            disabled={
              !!(mounts.some((a) => !a.door) || rails.length || ducts.length)
            }
            onClick={() => update({ panel: !panel })}
          >
            {panel ? "Снять панель" : "Установить панель"}
          </button>
          <button
            disabled={!panel || rails.length >= Math.floor(height / 140)}
            onClick={() => row(true)}
          >
            + DIN-рейка ({rails.length})
          </button>
          <button
            disabled={!panel || ducts.length >= Math.floor((height - 36) / 140)}
            onClick={() => row(false)}
          >
            + Кабельный канал ({ducts.length})
          </button>
          <p className="help">
            Приборы берутся из схемы. Кнопки и лампы устанавливаются на дверцу.
            Для переноса тяните корпус.
          </p>
          {available.map((c) => (
            <button
              key={c.id}
              onClick={() => {
                const a = place(box, c);
                if (!a) {
                  setTimeout(() =>
                    warn("Добавьте DIN-рейку или освободите место."),
                  );
                  return;
                }
                update({ mounts: [...mounts, a] });
                set({ door: a.door, panel: "", selected: [a.id] });
              }}
            >
              {c.name} · {library[c.kind].title}
            </button>
          ))}
          {warning && <div className="warning">{warning}</div>}
          {mounts.some((a) => selected.includes(a.id)) && (
            <button
              onClick={() =>
                update({
                  mounts: mounts.filter((a) => !selected.includes(a.id)),
                })
              }
            >
              Демонтировать
            </button>
          )}
          <button onClick={() => update({ target: signature(p) })}>
            Принять схему за эталон
          </button>
        </fieldset>
        <h3 className="mt-4">Проверка монтажа</h3>
        {errors.length ? (
          errors.map((e, i) => (
            <div key={i} className="help">
              {e}
            </div>
          ))
        ) : (
          <p className="good">Совпадает с эталоном</p>
        )}
      </div>
    </>
  );
}
export function CabinetView() {
  const { p, door, selected, running, runtime, from, via, probe, m } = useApp();
  const box = cabinet(p);
  const [three, view] = useState(false);
  const [big, enlarge] = useState(false),
    [z, scale] = useState(1);
  const [temp, move] = useState<Mount>();
  const [warning, warn] = useState("");
  const drag = useRef<{ a: Mount; start: Point; pressed: boolean } | null>(
    null,
  );
  const { width: w, height: h } = box;
  const mounts = box.mounts.map((a) => (temp?.id === a.id ? temp : a));
  const pos = new Map<string, Point>();
  const local = (e: PE<SVGSVGElement>) =>
    new DOMPoint(e.clientX, e.clientY).matrixTransform(
      e.currentTarget.getScreenCTM()!.inverse(),
    );
  const items = mounts.flatMap((a) => {
    const c = p.parts.find((c) => c.id === a.id);
    if (!c) return [];
    library[c.kind].pins.forEach((_, i) =>
      pos.set(pin(c, i), { x: a.x, y: a.y + (i ? 1 : -1) * (a.h / 2 - 9) }),
    );
    return [{ a, c }];
  });
  function down(e: PE<SVGSVGElement>) {
    const data = (e.target as Element).closest<SVGElement>(
      "[data-mount],[data-port],[data-cable]",
    )?.dataset;
    warn("");
    if (data?.port) {
      terminal(data.port);
      return;
    }
    if (data?.cable) {
      set({ selected: [data.cable], right: "props" });
      return;
    }
    const a = mounts.find((a) => a.id === data?.mount),
      c = p.parts.find((c) => c.id === a?.id);
    if (!a || !c) {
      if (from) {
        const { x, y } = local(e);
        set({ via: [...via, { x, y }] });
      } else set({ selected: [] });
      return;
    }
    set({ selected: [a.id], right: running ? "meter" : "props" });
    const pressed = running && push(c);
    if (pressed) calculate({ runtime: { ...runtime, pressed: [a.id] } });
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { a, start: local(e), pressed };
  }
  function end() {
    const g = drag.current;
    drag.current = null;
    if (g?.pressed) calculate({ runtime: { ...get().runtime, pressed: [] } });
    if (temp) {
      if (fits(box, temp)) update({ mounts });
      else {
        warn("Нет места для монтажа");
        log("Недопустимое положение прибора", true);
      }
      move(undefined);
    }
  }
  return (
    <div className={"cab " + (big ? "big" : "")}>
      <div className="cabtools">
        <button onClick={() => set({ door: !door })}>
          {door ? <DoorOpen /> : <DoorClosed />}
          {door ? "Открыть" : "Закрыть"}
        </button>
        <button title="Вид шкафа" onClick={() => view(!three)}>
          {three ? "2D" : "3D"}
        </button>
        {!three && (
          <>
            <button
              disabled={running}
              title="Отменить"
              onClick={() => history()}
            >
              <Undo2 />
            </button>
            <button
              title="Уменьшить"
              onClick={() => scale(Math.max(1, z - 0.5))}
            >
              <Minus />
            </button>
            <button
              title="Увеличить"
              onClick={() => scale(Math.min(3, z + 0.5))}
            >
              <Plus />
            </button>
            <button
              disabled={
                running || !p.wires.some((a) => selected.includes(a.id))
              }
              onClick={remove}
              title="Снять провод"
            >
              <Trash2 />
            </button>
          </>
        )}
        <button title="Полный экран шкафа" onClick={() => enlarge(!big)}>
          {big ? <X /> : <Scan />}
        </button>
      </div>
      {three ? (
        <Suspense fallback={<div className="grow">Загрузка…</div>}>
          <Three />
        </Suspense>
      ) : (
        <div className="scroll grow">
          <svg
            style={{ width: z * 100 + "%", height: z * 100 + "%" }}
            viewBox={`-10 -10 ${w + 20} ${h + 20}`}
            onPointerDown={down}
            onPointerMove={(e) => {
              const g = drag.current;
              if (!g || running) return;
              const point = local(e),
                x = Math.round((g.a.x + point.x - g.start.x) / 5) * 5,
                y = Math.round((g.a.y + point.y - g.start.y) / 5) * 5;
              move({
                ...g.a,
                x,
                y: g.a.door
                  ? y
                  : [...box.rails].sort(
                      (a, b) => Math.abs(y - a) - Math.abs(y - b),
                    )[0],
              });
            }}
            onPointerUp={end}
            onPointerCancel={end}
          >
            <defs>
              <linearGradient id="steel" x2=".4" y2="1">
                <stop stopColor="#d0d8df" />
                <stop offset="1" stopColor="#8996a4" />
              </linearGradient>
            </defs>
            <rect
              width={w}
              height={h}
              rx="6"
              fill="url(#steel)"
              stroke="#657587"
              strokeWidth="5"
            />
            {!door && (
              <>
                <rect
                  x="13"
                  y="13"
                  width={w - 26}
                  height={h - 26}
                  fill={box.panel ? "#929fab" : "#43505c"}
                  stroke="#495662"
                  strokeWidth="4"
                />
                {box.rails.map((y) => (
                  <g key={y}>
                    <rect
                      x="26"
                      y={y - 17}
                      width={w - 52}
                      height="34"
                      fill="url(#steel)"
                      stroke="#606c79"
                    />
                    <path
                      d={"M30 " + y + "H" + (w - 30)}
                      strokeDasharray="18 11"
                      strokeWidth="6"
                      stroke="#566470"
                    />
                  </g>
                ))}
                {box.ducts.map((y) => (
                  <rect
                    key={y}
                    x="25"
                    y={y - 12}
                    width={w - 50}
                    height="24"
                    fill="#e5edf3"
                    stroke="#546271"
                    strokeDasharray="5 4"
                    strokeWidth="4"
                  />
                ))}
              </>
            )}
            {items.map(({ a, c }) => {
              if (door && !a.door) return null;
              return (
                <g
                  key={a.id}
                  transform={`translate(${a.x} ${a.y})`}
                  data-mount={a.id}
                  cursor="move"
                  style={{ touchAction: "none" }}
                >
                  <rect
                    x={-a.w / 2}
                    y={-a.h / 2}
                    width={a.w}
                    height={a.h}
                    rx="4"
                    fill={a.door ? "#273341" : "#eff3f7"}
                    stroke={selected.includes(a.id) ? "#00f1d0" : "#475368"}
                    strokeWidth="2"
                  />
                  {a.door ? (
                    <circle
                      r="16"
                      stroke="#dae0e6"
                      strokeWidth="3"
                      fill={
                        push(c)
                          ? c.kind === "stop"
                            ? "#dc4242"
                            : "#149672"
                          : runtime.active.includes(a.id)
                            ? "#ffd950"
                            : "#646954"
                      }
                    />
                  ) : (
                    <>
                      <rect
                        x={-a.w / 2 + 3}
                        y="-18"
                        width={a.w - 6}
                        height="36"
                        fill="#44576c"
                      />
                      <rect
                        x="-7"
                        y="-13"
                        width="14"
                        height="8"
                        fill={
                          runtime.active.includes(a.id) ? "#37fac6" : "#91a4ba"
                        }
                      />
                    </>
                  )}
                  <text
                    textAnchor="middle"
                    y={a.door ? -20 : 10}
                    fontSize="11"
                    fill="white"
                  >
                    {c.name}
                  </text>
                </g>
              );
            })}
            {p.wires.map((wire) => {
              const a = pos.get(wire.a),
                b = pos.get(wire.b);
              if (!a || !b || door) return null;
              const y =
                box.ducts.find(
                  (d) => d >= Math.min(a.y, b.y) && d <= Math.max(a.y, b.y),
                ) ?? Math.min(a.y, b.y) - 24;
              const points = [
                a,
                ...(wire.track?.length
                  ? wire.track
                  : [
                      { x: a.x, y },
                      { x: b.x, y },
                    ]),
                b,
              ];
              return (
                <polyline
                  data-cable={wire.id}
                  key={wire.id}
                  points={points.map((q) => q.x + "," + q.y).join(" ")}
                  stroke={
                    selected.includes(wire.id)
                      ? "#00ffcf"
                      : wire.color || "#2359a1"
                  }
                  strokeWidth={3 + Math.sqrt(wire.section ?? 1)}
                  strokeDasharray={wire.broken ? "6 4" : ""}
                  fill="none"
                  cursor="pointer"
                />
              );
            })}
            {!door &&
              items.map(({ c }) =>
                library[c.kind].pins.map((name, i) => {
                  const k = pin(c, i),
                    a = pos.get(k)!;
                  return (
                    <g
                      key={k}
                      data-port={k}
                      data-terminal={c.name + "." + name}
                      transform={`translate(${a.x} ${a.y})`}
                      cursor="crosshair"
                    >
                      <circle r="17" fill="transparent" />
                      <circle
                        r="9"
                        stroke="#edf1f3"
                        fill={
                          from === k
                            ? "#00978b"
                            : m.red === k
                              ? "red"
                              : m.black === k
                                ? "black"
                                : "#425161"
                        }
                      />
                      <text fontSize="9" y="3" textAnchor="middle" fill="white">
                        {name}
                      </text>
                    </g>
                  );
                }),
              )}
          </svg>
        </div>
      )}
      <div className="cabnote">
        {three
          ? "Обзор компоновки · вращайте и масштабируйте"
          : warning ||
            (from
              ? "Касанием укажите маршрут или второй вывод"
              : probe
                ? "Выберите клемму"
                : door
                  ? "Дверца · вид снаружи"
                  : "Панель и обратная сторона дверных приборов")}
      </div>
    </div>
  );
}
