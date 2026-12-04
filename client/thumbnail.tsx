import type { ReactNode } from "react";
import type { WatchConfig } from "../shared/watch.js";
import { presentationHandRotations } from "./watch/clock.js";

export function DesignThumbnail({
  config,
  size = 72,
}: {
  config: WatchConfig;
  size?: number;
}) {
  const caseColor = config.case.color;
  const dialColor = config.dial.color;
  const markerColor = config.dial.markerColor;
  const strapColor = config.strap.color;
  const handColor = config.hands.color;
  const bezelColor = config.bezel.color;

  const casePath =
    config.case.shape === "round"
      ? null
      : config.case.shape === "cushion"
        ? { rx: 14 }
        : { rx: 4 };

  const markers: ReactNode[] = [];
  if (config.dial.markers === "minimal") {
    markers.push(
      <circle key="center" cx="36" cy="36" r="1.5" fill={markerColor} />,
    );
  } else {
    for (let hour = 1; hour <= 12; hour += 1) {
      const angle = (hour / 12) * Math.PI * 2 - Math.PI / 2;
      const outer = 22;
      const inner = config.dial.markers === "baton" ? 17 : 16;
      const x1 = 36 + Math.cos(angle) * inner;
      const y1 = 36 + Math.sin(angle) * inner;
      const x2 = 36 + Math.cos(angle) * outer;
      const y2 = 36 + Math.sin(angle) * outer;
      if (config.dial.markers === "baton") {
        markers.push(
          <line
            key={hour}
            x1={x1}
            y1={y1}
            x2={x2}
            y2={y2}
            stroke={markerColor}
            strokeWidth="2.2"
            strokeLinecap="round"
          />,
        );
      } else {
        markers.push(
          <text
            key={hour}
            x={36 + Math.cos(angle) * 18}
            y={36 + Math.sin(angle) * 18 + 2}
            textAnchor="middle"
            fontSize="6"
            fill={markerColor}
            fontFamily="Georgia, serif"
          >
            {config.dial.markers === "roman"
              ? ["XII", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI"][
                  hour - 1
                ]
              : String(hour)}
          </text>,
        );
      }
    }
  }

  const caseNode =
    casePath === null ? (
      <circle cx="36" cy="36" r="26" fill={caseColor} stroke={bezelColor} strokeWidth="3" />
    ) : (
      <rect
        x="10"
        y="10"
        width="52"
        height="52"
        rx={casePath.rx}
        fill={caseColor}
        stroke={bezelColor}
        strokeWidth="3"
      />
    );

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 72 72"
      role="img"
      aria-label="Watch design thumbnail"
    >
      <rect x="28" y="2" width="16" height="18" rx="3" fill={strapColor} />
      <rect x="28" y="52" width="16" height="18" rx="3" fill={strapColor} />
      {caseNode}
      <circle cx="36" cy="36" r="21" fill={dialColor} />
      {markers}
      {config.dial.calendar !== "none" ? (
        <rect x="46" y="33" width="10" height="7" rx="1" fill="#f5f3ee" opacity="0.92" />
      ) : null}
      <line
        x1="36"
        y1="36"
        x2="36"
        y2="20"
        stroke={handColor}
        strokeWidth="2.4"
        strokeLinecap="round"
        transform={`rotate(${-presentationHandRotations.hour * 180 / Math.PI} 36 36)`}
      />
      <line
        x1="36"
        y1="36"
        x2="36"
        y2="16"
        stroke={handColor}
        strokeWidth="1.8"
        strokeLinecap="round"
        transform={`rotate(${-presentationHandRotations.minute * 180 / Math.PI} 36 36)`}
      />
      <line
        x1="36"
        y1="38"
        x2="36"
        y2="14"
        stroke={config.hands.secondsColor}
        strokeWidth="1"
        strokeLinecap="round"
        transform={`rotate(${-presentationHandRotations.second * 180 / Math.PI} 36 36)`}
      />
      <circle cx="36" cy="36" r="2" fill={handColor} />
      <rect x="62" y="33" width="6" height="6" rx="1.5" fill={caseColor} />
    </svg>
  );
}
