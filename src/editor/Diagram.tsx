import {
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent as PE,
} from "react";
import {
  Maximize,
  Minus,
  Plus,
  RotateCw,
  Trash2,
  SlidersHorizontal,
  Copy,
  X,
} from "lucide-react";
import { closed } from "../core/engine";
import {
  library,
  pin,
  push,
  kinds,
  type Point,
  type Part,
} from "../core/library";
import {
  get,
  set,
  useApp,
  edit,
  terminal,
  calculate,
  remove,
  add,
  transform,
} from "../store";
import { SymbolView } from "./Symbol";
const pinPos = (c: Part, i: number) => {
  const a = (c.rotation * Math.PI) / 180,
    d = c.kind === "node" ? 0 : i ? 45 : -45;
  return {
    x: c.x - Math.round(Math.sin(a) * d),
    y: c.y + Math.round(Math.cos(a) * d),
  };
};
const sub = (a: Point, b: Point) => ({ x: a.x - b.x, y: a.y - b.y });
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const midpoint = (a: Point, b: Point) => ({
  x: (a.x + b.x) / 2,
  y: (a.y + b.y) / 2,
});
const snap = (a: Point) => {
  const s = get().snap ? get().grid : 1;
  return { x: Math.round(a.x / s) * s, y: Math.round(a.y / s) * s };
};
type Camera = Point & { z: number };
const local = (a: Point, c: Camera) => ({
  x: (a.x - c.x) / c.z,
  y: (a.y - c.y) / c.z,
});
function zoom(c: Camera, at: Point, z: number, to = at) {
  const u = local(at, c);
  z = Math.min(4, Math.max(0.12, z));
  return { x: to.x - u.x * z, y: to.y - u.y * z, z };
}
function route(points: Point[], rail = 0) {
  if (rail && points.length === 2 && points[0].x !== points[1].x) {
    const [a, b] = points;
    const y = (rail < 0 ? Math.min(a.y, b.y) : Math.max(a.y, b.y)) + rail;
    points = [a, { x: a.x, y }, { x: b.x, y }, b];
  }
  const path: Point[] = [points[0]];
  for (const b of points.slice(1)) {
    const a = path.at(-1)!;
    if (a.x !== b.x && a.y !== b.y) {
      const y = (a.y + b.y) / 2;
      path.push({ x: a.x, y }, { x: b.x, y });
    }
    path.push(b);
  }
  return path.map((a) => a.x + "," + a.y).join(" ");
}
type Gesture = {
  origin: Point;
  camera: Camera;
  part?: Part;
  pin?: string;
  wire?: string;
  move?: boolean;
  start?: Point[];
  long?: boolean;
  pressed?: string;
};
export function Diagram() {
  const {
    p,
    runtime,
    running,
    selected,
    from,
    via,
    tool,
    probe,
    m,
    fit,
    grid,
    numbers,
  } = useApp();
  const ref = useRef<SVGSVGElement>(null);
  const [cam, camera] = useState<Camera>({ x: 0, y: 0, z: 1 });
  const [delta, move] = useState<Point>();
  const [cursor, point] = useState<Point>();
  const [menu, show] = useState<Point>();
  const touches = useRef(new Map<number, Point>()).current;
  const gesture = useRef<Gesture | null>(null),
    timer = useRef(0);
  function center() {
    const { width: w, height: h } = ref.current!.getBoundingClientRect();
    return { x: w / 2, y: h / 2 };
  }
  useLayoutEffect(() => {
    function frame() {
      const { x, y } = center();
      const a = get().p.parts;
      const xs = a.length ? a.map((c) => c.x) : [0],
        ys = a.length ? a.map((c) => c.y) : [0];
      const l = Math.min(...xs),
        r = Math.max(...xs),
        t = Math.min(...ys),
        b = Math.max(...ys);
      const widescreen = innerWidth > 620 && innerHeight <= 560;
      const z = Math.min(
        1.28,
        (2 * x - 12) / (r - l + 212),
        Math.max(0.18, (2 * y - (widescreen ? 12 : 105)) / (b - t + 255)),
      );
      camera({ x: x - ((l + r) * z) / 2, y: y + 4 - ((t + b) * z) / 2, z });
    }
    const o = new ResizeObserver(frame);
    o.observe(ref.current!);
    frame();
    return () => o.disconnect();
  }, [fit]);
  function screen(e: { clientX: number; clientY: number }) {
    const r = ref.current!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }
  const parts = p.parts.map((c) =>
    delta && selected.includes(c.id)
      ? { ...c, x: c.x + delta.x, y: c.y + delta.y }
      : c,
  );
  const pos = new Map<string, Point>();
  const colors = new Map<string, string>();
  for (const c of parts)
    library[c.kind].pins.forEach((_, i) => {
      pos.set(pin(c, i), pinPos(c, i));
      if (c.kind === "supply" || c.kind === "ac")
        colors.set(pin(c, i), i ? "#479bff" : "#ff626c");
    });
  for (let j = 0; j < p.wires.length; j++) {
    let changed = false;
    for (const w of p.wires)
      if (!w.broken && !!colors.get(w.a) !== !!colors.get(w.b)) {
        const color = colors.get(w.a) || colors.get(w.b)!;
        colors.set(w.a, color);
        colors.set(w.b, color);
        changed = true;
      }
    if (!changed) break;
  }
  function press(id: string, down: boolean) {
    const { runtime: s } = get();
    calculate({
      runtime: {
        ...s,
        pressed: down ? [...s.pressed, id] : s.pressed.filter((a) => a !== id),
      },
    });
  }
  function down(e: PE<SVGSVGElement>) {
    show(undefined);
    const a = screen(e);
    touches.set(e.pointerId, a);
    if (e.isTrusted) ref.current!.setPointerCapture(e.pointerId);
    clearTimeout(timer.current);
    if (touches.size > 1) {
      if (gesture.current?.pressed) press(gesture.current.pressed, false);
      gesture.current = {
        origin: a,
        camera: cam,
        start: [...touches.values()],
      };
      move(undefined);
      return;
    }
    const target = (e.target as Element).closest<SVGElement>(
      "[data-id],[data-pin],[data-wire]",
    )?.dataset;
    const g: Gesture = { origin: a, camera: cam };
    gesture.current = g;
    if (tool === "pan" || e.button === 1) return;
    if (target?.pin) {
      g.pin = target.pin;
      return;
    }
    const c = parts.find((c) => c.id === target?.id);
    if (!c && !target?.wire) return;
    if (c && running && push(c)) {
      g.pressed = c.id;
      press(c.id, true);
      return;
    }
    if (c && running && c.kind === "breaker") {
      calculate({
        runtime: {
          ...runtime,
          off: runtime.off.includes(c.id)
            ? runtime.off.filter((id) => id !== c.id)
            : [...runtime.off, c.id],
        },
      });
      return;
    }
    g.part = c;
    g.wire = target?.wire;
    const id = c?.id ?? target!.wire!;
    const ids = c?.group
      ? parts.filter((q) => q.group === c.group).map((q) => q.id)
      : [id];
    set({
      selected: e.shiftKey
        ? [...new Set([...selected, ...ids])]
        : selected.includes(id)
          ? selected
          : ids,
      right: "props",
    });
    const context = () => {
      g.long = true;
      show({
        x: Math.max(0, Math.min(a.x, center().x * 2 - 190)),
        y: Math.min(a.y, center().y * 2 - 60),
      });
    };
    if (e.button === 2) context();
    else if (e.pointerType === "touch")
      timer.current = window.setTimeout(context, 550);
  }
  function motion(e: PE<SVGSVGElement>) {
    const a = screen(e),
      g = gesture.current;
    if (from) point(local(a, cam));
    if (!g || !touches.has(e.pointerId)) return;
    touches.set(e.pointerId, a);
    if (g.start) {
      if (touches.size >= 2) {
        const [u, v] = g.start,
          [b, c] = touches.values();
        camera(
          zoom(
            g.camera,
            midpoint(u, v),
            (g.camera.z * distance(b, c)) / Math.max(1, distance(u, v)),
            midpoint(b, c),
          ),
        );
      }
      return;
    }
    if (g.long || g.pressed || (distance(a, g.origin) < 4 && !g.move)) return;
    g.move = true;
    clearTimeout(timer.current);
    if (g.part && !running) {
      const d = sub(local(a, cam), local(g.origin, cam));
      move(sub(snap({ x: g.part.x + d.x, y: g.part.y + d.y }), g.part));
    } else if (!g.pin) {
      const d = sub(a, g.origin);
      camera({ ...cam, x: g.camera.x + d.x, y: g.camera.y + d.y });
    }
  }
  function up(e: PE<SVGSVGElement>) {
    clearTimeout(timer.current);
    touches.delete(e.pointerId);
    const g = gesture.current;
    if (!g || touches.size) return;
    gesture.current = null;
    move(undefined);
    if (g.pressed) press(g.pressed, false);
    if (g.long || g.start || g.pressed || e.type === "pointercancel") return;
    if (g.move) {
      if (g.part && delta && !running) edit({ parts });
      return;
    }
    if (g.pin) {
      terminal(g.pin);
      point(undefined);
      return;
    }
    if (g.part || g.wire || tool === "pan") return;
    const a = snap(local(screen(e), cam));
    if (from) set({ via: [...via, a] });
    else if (tool === "text") add("text", a);
    else set({ selected: [], right: "meter" });
  }
  const spacing = cam.z * grid * Math.max(1, Math.ceil(11 / (cam.z * grid)));
  const hint = probe
    ? (probe === "red" ? "Красный" : "Чёрный") + " щуп · выберите вывод"
    : from
      ? "Следующий вывод или точка изгиба"
      : running
        ? "Удерживайте кнопку на схеме"
        : tool === "wire"
          ? "Выберите первый вывод"
          : tool === "text"
            ? "Выберите место для текста"
            : "";
  return (
    <>
      <svg
        id="diagram"
        ref={ref}
        onPointerDown={down}
        onPointerMove={motion}
        onPointerUp={up}
        onPointerCancel={up}
        onContextMenu={(e) => e.preventDefault()}
        onWheel={(e) =>
          camera(zoom(cam, screen(e), cam.z * Math.exp(-e.deltaY * 0.0015)))
        }
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          const k = kinds.find(
            (k) => k === e.dataTransfer.getData("text/plain"),
          );
          if (k) add(k, snap(local(screen(e), cam)));
        }}
        style={{
          cursor:
            probe || from || tool === "wire"
              ? "crosshair"
              : tool === "pan"
                ? "grab"
                : "default",
          backgroundSize: spacing + "px " + spacing + "px",
          backgroundPosition:
            cam.x - spacing / 2 + "px " + (cam.y - spacing / 2) + "px",
        }}
      >
        <g transform={`translate(${cam.x} ${cam.y}) scale(${cam.z})`}>
          {p.wires.map((w, i) => {
            const a = pos.get(w.a)!,
              b = pos.get(w.b)!;
            const rail = colors.get(w.a);
            const path = route(
                [a, ...w.via, b],
                rail ? (rail === "#479bff" ? 45 : -45) : 0,
              ),
              mid =
                w.via.length >= 2
                  ? midpoint(w.via[0], w.via[1])
                  : midpoint(a, b);
            const color = selected.includes(w.id)
              ? "var(--accent)"
              : w.broken
                ? "#ff9644"
                : w.color || colors.get(w.a) || "var(--line)";
            return (
              <g
                key={w.id}
                data-wire={w.id}
                fill="none"
                strokeLinejoin="round"
                cursor="pointer"
              >
                <polyline points={path} stroke="transparent" strokeWidth="14" />
                <polyline
                  points={path}
                  stroke={color}
                  strokeWidth="2.4"
                  strokeDasharray={w.broken ? "6 5" : ""}
                />
                {numbers && (
                  <text x={mid.x + 6} y={mid.y - 7} fontSize="12" fill={color}>
                    {w.label || i + 1}
                  </text>
                )}
              </g>
            );
          })}
          {from && pos.has(from) && (
            <polyline
              pointerEvents="none"
              fill="none"
              stroke="var(--accent)"
              strokeWidth="2"
              strokeDasharray="6 3"
              points={route([
                pos.get(from)!,
                ...via,
                ...(cursor ? [cursor] : []),
              ])}
            />
          )}
          {parts.map((c) => {
            const k = c.kind,
              on = runtime.active.includes(c.id),
              sel = selected.includes(c.id),
              lit = k === "lamp" && on;
            const v = library[k],
              sw = closed(c, runtime, p.level);
            const title =
              k === "ac"
                ? c.volts + " В AC"
                : k === "supply"
                  ? c.volts + " В DC"
                  : k === "button"
                    ? "Пуск"
                    : k === "stop"
                      ? "Стоп"
                      : k === "relay"
                        ? "Реле"
                        : k === "lamp"
                          ? "Лампа"
                          : k === "float"
                            ? c.limit + " л"
                            : k === "no"
                              ? "НО"
                              : k === "nc"
                                ? "НЗ"
                                : k === "text" || k === "node"
                                  ? ""
                                  : k === "resistor"
                                    ? c.ohms + " Ом"
                                    : v.title;
            return (
              <g
                key={c.id}
                data-id={c.id}
                data-name={c.name}
                data-active={on || sw}
                transform={`translate(${c.x} ${c.y})`}
                color={
                  lit
                    ? "#ffd657"
                    : on || runtime.tripped.includes(c.id) || (running && sw)
                      ? "var(--accent)"
                      : "var(--ink)"
                }
                cursor={running ? "pointer" : "move"}
              >
                <rect
                  x="-40"
                  y="-38"
                  width="80"
                  height="76"
                  rx="7"
                  fill={sel ? "#22d3c515" : "transparent"}
                  stroke={sel ? "var(--accent)" : "none"}
                  strokeDasharray="4 3"
                />
                <g
                  transform={`rotate(${c.rotation})`}
                  style={{
                    filter: lit ? "drop-shadow(0 0 14px #ffbc25)" : undefined,
                  }}
                >
                  <SymbolView kind={k} on={on || sw} />
                </g>
                <g
                  transform={c.rotation % 180 ? "translate(-38 50)" : undefined}
                >
                  <text
                    x={k === "text" ? 0 : 42}
                    y={-4}
                    fontSize={cam.z < 0.75 ? 20 : 17}
                    fill="currentColor"
                    fontWeight="600"
                  >
                    {c.name}
                  </text>
                  <text
                    x={42}
                    y={16}
                    fontSize={cam.z < 0.75 ? 17 : 14}
                    fill="var(--muted)"
                  >
                    {runtime.tripped.includes(c.id) ? "Отключён" : title}
                  </text>
                </g>
              </g>
            );
          })}
          {parts.flatMap((c) =>
            library[c.kind].pins.map((name, i) => {
              const a = pin(c, i),
                v = pos.get(a)!,
                color =
                  from === a ? "var(--accent)" : colors.get(a) || "var(--line)";
              const probeColor =
                m.red === a ? "#ff5766" : m.black === a ? "#111" : "";
              const r = Math.max(12, Math.min(32, 20 / cam.z));
              return (
                <g
                  key={a}
                  transform={`translate(${v.x} ${v.y})`}
                  data-pin={a}
                  data-terminal={c.name + "." + name}
                  className="pin"
                  cursor="crosshair"
                >
                  <circle r={r} fill="transparent" />
                  <circle
                    r={probeColor ? 7 : 4.4}
                    fill={probeColor || "var(--canvas)"}
                    stroke={probeColor ? "white" : color}
                    strokeWidth="2"
                  />
                  {c.kind !== "node" && (
                    <text
                      fill="var(--muted)"
                      textAnchor="end"
                      fontSize={cam.z < 0.75 ? 16 : 12.5}
                      x={c.rotation % 180 ? 3 : -12}
                      y={c.rotation % 180 ? -10 : 4}
                    >
                      {name}
                    </text>
                  )}
                </g>
              );
            }),
          )}
        </g>
      </svg>
      {menu && (
        <div
          className="floating menu"
          style={{ left: menu.x, top: menu.y }}
          onClick={() => show(undefined)}
        >
          <button title="Свойства" onClick={() => set({ panel: "props" })}>
            <SlidersHorizontal />
          </button>
          <button title="Повернуть" onClick={() => transform("rotate")}>
            <RotateCw />
          </button>
          <button
            title="Дублировать"
            onClick={() => {
              transform("copy");
              transform("paste");
            }}
          >
            <Copy />
          </button>
          <button title="Удалить" onClick={remove}>
            <Trash2 />
          </button>
        </div>
      )}
      <div className="floating zoom">
        <button
          title="Уменьшить"
          onClick={() => camera(zoom(cam, center(), cam.z / 1.2))}
        >
          <Minus />
        </button>
        <span>{Math.round(cam.z * 100)}%</span>
        <button
          title="Увеличить"
          onClick={() => camera(zoom(cam, center(), cam.z * 1.2))}
        >
          <Plus />
        </button>
        <i />
        <button title="Вписать схему" onClick={() => set({ fit: fit + 1 })}>
          <Maximize />
        </button>
      </div>
      {hint && (
        <button
          className="floating hint"
          onClick={() => set({ probe: "", via: [], from: "", tool: "select" })}
        >
          {hint}
          {!running || probe ? <X /> : null}
        </button>
      )}
    </>
  );
}
