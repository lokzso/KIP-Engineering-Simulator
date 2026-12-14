import { Unplug, RotateCcw } from "lucide-react";
import { useApp, set, updateMeter } from "../store";
import { library, pin } from "../core/library";
import { measure, modes } from "../core/meter";
const digits: Record<string, string> = {
  "0": "abcdef",
  "1": "bc",
  "2": "abged",
  "3": "abgcd",
  "4": "fgbc",
  "5": "afgcd",
  "6": "afgecd",
  "7": "abc",
  "8": "abcdefg",
  "9": "abcdfg",
  "-": "g",
  O: "abcdef",
  L: "fed",
};
function LCD({ value }: { value: string }) {
  const seg = [
    "M2 0h13",
    "M17 2v13",
    "M17 19v13",
    "M2 34h13",
    "M0 19v13",
    "M0 2v13",
    "M2 17h13",
  ];
  const str = value.replace(".", "").padStart(5);
  return (
    <g transform="translate(69 50) skewX(-6)" fill="#162018">
      {str.split("").map((digit, i) => (
        <g transform={"translate(" + i * 25 + " 0)"} key={i}>
          {seg.map((d, j) => (
            <path
              key={d}
              d={d}
              stroke="#17221b"
              strokeWidth="3.2"
              opacity={digits[digit]?.includes("abcdefg"[j]) ? 1 : 0.046}
            />
          ))}
          {value.includes(".") &&
            i === 5 - value.length + value.indexOf(".") && (
              <circle cx="21" cy="34" r="1.9" />
            )}
        </g>
      ))}
    </g>
  );
}
const angles = [-142, -101, -61, -20, 20, 61, 101, 142];
export function Meter() {
  const { p, m, probe, running, runtime } = useApp();
  const { value, message, result } = measure(p, runtime, running, m);
  const angle = angles[modes.indexOf(m.mode)];
  const reading =
    value === undefined
      ? message
        ? "OL"
        : "-.--"
      : value.toFixed(
          Math.abs(value) < 100 ? 2 : Math.abs(value) < 1000 ? 1 : 0,
        );
  const unit =
    m.mode === "V⎓" || m.mode === "V~"
      ? "V"
      : m.mode === "A~"
        ? "A"
        : m.mode === ")))"
          ? "Ω"
          : m.mode;
  const socket = m.socket === "VΩ" ? 188 : m.socket === "A" ? 36 : 86;
  function tip(a: string) {
    const c = p.parts.find((c) => pin(c) === a || pin(c, 1) === a);
    return c
      ? c.name + " · " + library[c.kind].pins[Number(a.split(":")[1])]
      : "Не подключён";
  }
  return (
    <div className="meterContent">
      <div className="meterBody">
        <svg
          viewBox="0 0 224 382"
          className="meter"
          fontFamily="Arial,sans-serif"
          textAnchor="middle"
          fontWeight="bold"
        >
          <defs>
            <linearGradient id="case">
              <stop stopColor="#cb7904" />
              <stop offset=".045" stopColor="#ffbd24" />
              <stop offset=".1" stopColor="#ffcc38" />
              <stop offset=".85" stopColor="#ffb81d" />
              <stop offset=".96" stopColor="#ffbd25" />
              <stop offset="1" stopColor="#bc6d0b" />
            </linearGradient>
            <linearGradient id="front" x2=".3" y2="1">
              <stop stopColor="#393f46" />
              <stop offset="1" stopColor="#191c21" />
            </linearGradient>
            <linearGradient id="lcd" x2=".2" y2="1">
              <stop stopColor="#899989" />
              <stop offset=".17" stopColor="#b5c5ad" />
              <stop offset="1" stopColor="#c4ceb6" />
            </linearGradient>
            <linearGradient id="knob">
              <stop stopColor="#111317" />
              <stop offset=".12" stopColor="#4d5155" />
              <stop offset=".32" stopColor="#313437" />
              <stop offset=".85" stopColor="#171a1f" />
              <stop offset="1" stopColor="#08090b" />
            </linearGradient>
          </defs>
          <rect
            x="3"
            y="3"
            width="218"
            height="353"
            rx="23"
            fill="url(#case)"
            stroke="#ffbe31"
          />
          <rect
            x="14"
            y="12"
            width="196"
            height="334"
            rx="15"
            fill="url(#front)"
            stroke="#85590b"
            strokeWidth="2"
          />
          <g fill="none" stroke="#784a0a" strokeWidth="2" opacity=".55">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <path key={i} d={"M4 " + (152 + 7 * i) + "h7m202 0h7"} />
            ))}
          </g>
          <text
            x="53"
            y="28"
            fontSize="11"
            fontStyle="italic"
            fill="#ffc537"
            letterSpacing="1"
          >
            KIP
          </text>
          <text x="143" y="27" fontSize="7" fill="#ced4db" letterSpacing=".9">
            DIGITAL MULTIMETER
          </text>
          <rect
            x="23"
            y="34"
            width="178"
            height="73"
            rx="6"
            fill="#12161a"
            stroke="#50545a"
          />
          <rect
            x="29"
            y="40"
            width="166"
            height="61"
            rx="3"
            fill="url(#lcd)"
            stroke="#070c0d"
            strokeWidth="2"
          />
          {m.mode !== "OFF" && (
            <>
              <LCD value={reading} />
              <g fill="#243028">
                <text x="46" y="56" fontSize="10">
                  {["V⎓", "mA", "A"].includes(m.mode)
                    ? "DC"
                    : m.mode.endsWith("~")
                      ? "AC"
                      : ""}
                </text>
                <text x="180" y="96" fontSize="11">
                  {unit}
                </text>
                <text x="48" y="94" fontSize="7">
                  AUTO
                </text>
              </g>
            </>
          )}
          <g transform="translate(112 201)">
            <circle r="62" fill="#15171b" stroke="#424950" />
            {modes.map((v, i) => (
              <g
                key={v}
                transform={"rotate(" + angles[i] + ")"}
                onClick={() => updateMeter({ mode: v })}
                cursor="pointer"
                data-mode={v}
              >
                <path
                  d="M0 -58v-6"
                  stroke={v === m.mode ? "#ffc333" : "white"}
                  strokeWidth="2"
                />
                <g transform={"translate(0 -76) rotate(" + -angles[i] + ")"}>
                  <circle r="18" fill="transparent" />
                  <text
                    y="4"
                    fontSize="13"
                    fill={v === m.mode || i > 4 ? "#ffc333" : "white"}
                  >
                    {v}
                  </text>
                </g>
              </g>
            ))}
            <g
              style={{
                transform: "rotate(" + angle + "deg)",
                transition: ".2s",
              }}
              cursor="pointer"
              onClick={() =>
                updateMeter({
                  mode: modes[(modes.indexOf(m.mode) + 1) % modes.length],
                })
              }
            >
              <circle r="53" fill="#101115" stroke="#050609" strokeWidth="3" />
              {Array.from({ length: 48 }, (_, i) => (
                <path
                  key={i}
                  d="M0 -52v7"
                  transform={"rotate(" + i * 7.5 + ")"}
                  stroke="#41454b"
                  strokeWidth="3"
                />
              ))}
              <circle r="45" fill="url(#front)" stroke="#484d54" />
              <rect
                x="-17"
                y="-52"
                width="34"
                height="104"
                rx="10"
                fill="url(#knob)"
                stroke="#0c0d0e"
                strokeWidth="2"
              />
              <path
                d="M0 -49V-30"
                stroke="#ffca27"
                strokeWidth="5"
                strokeLinecap="round"
              />
            </g>
          </g>
          {["A", "mA", "COM", "VΩ"].map((s, i) => (
            <g
              key={s}
              transform={"translate(" + (36 + i * 50.5) + " 319)"}
              cursor="pointer"
              onClick={() =>
                updateMeter(i === 2 ? { com: !m.com } : { socket: s })
              }
            >
              <circle r="22" fill="transparent" />
              <text y="-19" fontSize="11" fill={i === 2 ? "white" : "#ff695b"}>
                {s}
              </text>
              <circle r="14" fill="#0d0f11" stroke="#4b5055" />
              <circle
                r="10"
                fill="black"
                stroke={i === 2 ? "#777" : "#c63a32"}
                strokeWidth="3"
              />
              <circle r="6" stroke="#62656a" />
            </g>
          ))}
          {[137, socket].map((x, i) =>
            !i && !m.com ? null : (
              <g key={i} pointerEvents="none">
                <path
                  d={"M" + x + " 318 q0 39 " + (i ? 20 : -21) + " 66"}
                  stroke="#090a0c"
                  strokeWidth="10"
                  fill="none"
                />
                <path
                  d={"M" + x + " 318 q0 39 " + (i ? 20 : -21) + " 66"}
                  stroke={i ? "#ee3736" : "#22252a"}
                  strokeWidth="8"
                  fill="none"
                />
                <rect
                  x={x - 7}
                  y="312"
                  width="14"
                  height="32"
                  rx="6"
                  fill={i ? "#e43536" : "#181a1d"}
                  stroke={i ? "#941e20" : "#08090a"}
                />
                <path
                  d={"M" + (x - 3) + " 316v23"}
                  stroke="white"
                  strokeWidth="2"
                  opacity=".18"
                />
              </g>
            ),
          )}
        </svg>
      </div>
      <output className="sr-only" data-testid="reading">
        {reading}
      </output>
      {(message || result.error) && (
        <div className="warning">{message || result.error}</div>
      )}
      {m.blown && (
        <button
          disabled={running}
          onClick={() => updateMeter({ blown: false })}
        >
          <RotateCcw />
          Заменить после остановки
        </button>
      )}
      <div className="flex items-center justify-between pb-2">
        <strong>Щупы</strong>
        <button
          title="Отсоединить щупы"
          onClick={() => {
            updateMeter({ red: "", black: "" });
            set({ probe: "" });
          }}
        >
          <Unplug />
        </button>
      </div>
      {(["red", "black"] as const).map((key) => (
        <button
          key={key}
          className={"probe " + (probe === key ? "active" : "")}
          title={key === "red" ? "Красный щуп" : "Чёрный щуп"}
          onClick={() =>
            set({
              probe: probe === key ? "" : key,
              from: "",
              via: [],
              panel: "",
              tool: "select",
            })
          }
        >
          <b style={{ background: key === "red" ? "#ff535d" : "#090d11" }} />
          {key === "red" ? m.socket : "COM"}
          <span>{probe === key ? "Выберите вывод" : tip(m[key])}</span>
        </button>
      ))}
      <p className="help">Выберите щуп, затем коснитесь вывода на схеме.</p>
    </div>
  );
}
