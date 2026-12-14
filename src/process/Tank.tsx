import { Droplets } from "lucide-react";
import { useApp, calculate, edit } from "../store";
import { level, advance, processPart } from "./model";
export function Tank() {
  const { p, running, runtime } = useApp();
  if (!p.parts.some(processPart)) return null;
  const v = level(p);
  function change(level: number) {
    if (running) calculate({ p: { ...p, level, updated: Date.now() } });
    else edit({ level });
  }
  return (
    <div className="tank">
      <div className="flex items-center gap-2">
        <Droplets />
        Резервуар · {v} / 100 л
        <button
          disabled={!running}
          title="Рассчитать одну секунду"
          onClick={() => change(advance(p, runtime.active, 1))}
        >
          +1 с
        </button>
      </div>
      <input
        aria-label="Уровень"
        type="range"
        value={v}
        min="0"
        max="100"
        onChange={(e) => change(+e.target.value)}
      />
    </div>
  );
}
