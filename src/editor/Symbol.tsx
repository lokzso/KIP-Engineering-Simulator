import type { Kind } from "../core/library";
/** Условные двухполюсные символы, вертикальная ось. */
export function SymbolView({
  kind: k,
  on = false,
  small = false,
}: {
  kind: Kind;
  on?: boolean;
  small?: boolean;
}) {
  const nc = k === "nc" || k === "stop";
  const button = k === "button" || k === "stop";
  const closed = small ? nc : on;
  return (
    <g
      fill="none"
      stroke="currentColor"
      strokeWidth={small ? 3.3 : 2.35}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {k === "ac" ? (
        <>
          <path d="M0 -45V-25M0 25V45M-16 0Q-8 -16 0 0T16 0" />
          <circle r="25" />
        </>
      ) : k === "pump" ||
        k === "motor" ||
        k === "analog" ||
        k === "transmitter" ||
        k === "valve" ? (
        <>
          <path d="M0 -45V-25M0 25V45" />
          <circle r="25" />
          <text
            textAnchor="middle"
            fill="currentColor"
            stroke="none"
            y="7"
            fontSize="20"
          >
            {k === "pump" || k === "motor"
              ? "M"
              : k === "valve"
                ? "Y"
                : k === "analog"
                  ? "LE"
                  : "LT"}
          </text>
        </>
      ) : k === "supply" ? (
        <>
          <path d="M0 -45V-25M0 25V45" />
          <circle r="25" />
          <path d="M-7 -10H7M0 -17V-3M-7 11H7" />
        </>
      ) : k === "lamp" ? (
        <>
          <path d="M0 -45V-24M0 24V45" />
          <circle r="24" fill={on ? "#ffce4d" : "none"} />
          <path
            stroke={on ? "#594414" : undefined}
            d="M-17 -17L17 17M-17 17L17 -17"
          />
        </>
      ) : k === "terminal" ? (
        <>
          <path d="M0 -45V45" />
          <circle r="13" />
          <path d="M-9 9L9 -9" />
        </>
      ) : k === "fuse" ? (
        <>
          <path d="M0 -45V45" />
          <rect x="-10" y="-24" width="20" height="48" />
        </>
      ) : k === "relay" || k === "di" || k === "contactor" ? (
        <>
          <path d="M0 -45V-17M0 17V45" />
          <rect
            fill={on ? "#16cfb54d" : "none"}
            x="-26"
            y="-17"
            width="52"
            height="34"
          />
          {k === "contactor" && <path d="M-26 17L26 -17" />}
        </>
      ) : k === "resistor" ? (
        <>
          <path d="M0 -45V-24M0 24V45" />
          <rect x="-10" y="-24" width="20" height="48" />
        </>
      ) : k === "node" ? (
        <circle r="9" fill="currentColor" />
      ) : k === "text" ? (
        <path d="M-22 -25H22M0 -25V25M-10 25H10" />
      ) : (
        <>
          <path d="M0 -45V-21M0 21V45" />
          <circle cy="-18" r="3" />
          <circle cy="18" r="3" />
          <path d={closed ? "M0 15V-15" : "M-2 15L-21 -18"} />
          {button && (
            <path
              transform={closed ? "translate(9 0)" : ""}
              d="M-11 0H-32M-32 -10V10"
            />
          )}
          {k === "breaker" && <path d="M-7 -25L7 -11M7 -25L-7 -11M-15 28H0" />}
        </>
      )}
    </g>
  );
}
