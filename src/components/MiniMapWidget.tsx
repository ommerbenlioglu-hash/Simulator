import { Map as MapIcon } from "lucide-react";
import { MAP_PLACES, type PlayerTelemetry } from "../types";

interface MiniMapWidgetProps {
  telemetry: PlayerTelemetry;
  onOpenMap: () => void;
}

const SIZE = 124;
const MIN_X = -78;
const MAX_X = 78;
const MIN_Z = -22;
const MAX_Z = 118;

function toMini(wx: number, wz: number): [number, number] {
  return [
    ((wx - MIN_X) / (MAX_X - MIN_X)) * SIZE,
    ((wz - MIN_Z) / (MAX_Z - MIN_Z)) * SIZE,
  ];
}

export function MiniMapWidget({ telemetry, onOpenMap }: MiniMapWidgetProps) {
  const [px, py] = toMini(telemetry.x, telemetry.z);
  const [bx, by] = toMini(telemetry.bikeX, telemetry.bikeZ);
  const [, rTop] = toMini(0, -2.2);
  const [, rBot] = toMini(0, 5.4);
  const [mhX1, mhY1] = toMini(-64, 42);
  const [mhX2, mhY2] = toMini(64, 114);
  const [nvX1, nvY1] = toMini(-4.1, 28);
  const [nvX2, nvY2] = toMini(4.1, 112);
  const [, a1Top] = toMini(0, 54.2);
  const [, a1Bot] = toMini(0, 61.8);
  const [, a2Top] = toMini(0, 88.2);
  const [, a2Bot] = toMini(0, 95.8);
  const [mx0, my0] = toMini(0, 75);
  const [hsX1, hsY1] = toMini(-46, 69);
  const [hsX2, hsY2] = toMini(-24, 88);
  const [cpX1, cpY1] = toMini(24, 69);
  const [cpX2, cpY2] = toMini(46, 88);

  return (
    <button
      type="button"
      onClick={onOpenMap}
      aria-label="Haritayı aç"
      className="fixed top-[52px] sm:top-[68px] right-2.5 sm:right-5 z-10 w-[96px] sm:w-[132px] p-1 rounded-xl bg-[#f8f6f2]/95 border border-[#cfc8ba] shadow-md hover:border-[#0f6e6e] cursor-pointer transition-colors group"
    >
      <div className="relative rounded-lg overflow-hidden border border-[#d6cfc2]">
        <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="w-full h-auto block">
          <rect width={SIZE} height={SIZE} fill="#b8cf97" />
          <rect y={toMini(0, 13.5)[1]} width={SIZE} height={SIZE} fill="#8faf70" />
          <rect x={mhX1} y={mhY1} width={mhX2 - mhX1} height={mhY2 - mhY1} rx={2} fill="#d6cfc0" />
          <rect y={rTop} width={SIZE} height={rBot - rTop} fill="#464b4e" />
          <rect x={nvX1} y={nvY1} width={nvX2 - nvX1} height={nvY2 - nvY1} fill="#464b4e" />
          <rect y={a1Top} width={SIZE} height={a1Bot - a1Top} fill="#464b4e" />
          <rect y={a2Top} width={SIZE} height={a2Bot - a2Top} fill="#464b4e" />
          <rect x={hsX1} y={hsY1} width={hsX2 - hsX1} height={hsY2 - hsY1} fill="#277a42" />
          <rect x={cpX1} y={cpY1} width={cpX2 - cpX1} height={cpY2 - cpY1} fill="#dfc69b" />
          <circle cx={mx0} cy={my0} r={9} fill="#e2dad0" stroke="#464b4e" strokeWidth={1.2} />
          <circle cx={mx0} cy={my0} r={2.8} fill="#3b6c7d" />
          <line
            x1={0}
            y1={(rTop + rBot) / 2}
            x2={SIZE}
            y2={(rTop + rBot) / 2}
            stroke="#ece6d6"
            strokeWidth={0.9}
            strokeDasharray="3 3"
          />

          {/* Tiny building pins */}
          {MAP_PLACES.filter((p) => p.id !== "motorcycle").map((p) => {
            const [mx, my] = toMini(p.x, p.z);
            return (
              <rect
                key={p.id}
                x={mx - 4}
                y={my - 3.5}
                width={8}
                height={7}
                rx={1.5}
                fill={p.color}
                stroke="#fff"
                strokeWidth={0.8}
              />
            );
          })}

          {/* Motorcycle dot */}
          <circle cx={bx} cy={by} r={3} fill="#b8292f" stroke="#fff" strokeWidth={1} />

          {/* Live NPC, Police, Courier & Keko dots */}
          {telemetry.npcDots.map((dot, idx) => {
            const [nx, ny] = toMini(dot.x, dot.z);
            const fill =
              dot.roleKind === "police"
                ? "#16294a"
                : dot.roleKind === "courier"
                  ? "#fa0050"
                  : dot.isKeko
                    ? "#d92b2b"
                    : "#2e5f7a";
            return <circle key={idx} cx={nx} cy={ny} r={dot.roleKind ? 2.2 : 1.8} fill={fill} />;
          })}

          {/* Player dot */}
          <circle cx={px} cy={py} r={3.8} fill="#0f6e6e" stroke="#fff" strokeWidth={1.5} />
        </svg>
      </div>
      <div className="mt-0.5 sm:mt-1 flex items-center justify-center gap-1 text-[9px] sm:text-[11px] font-bold text-[#1e2421] group-hover:text-[#0f6e6e]">
        <MapIcon className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
        Harita · M
      </div>
    </button>
  );
}
