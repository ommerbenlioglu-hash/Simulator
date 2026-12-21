import { useState } from "react";
import { MapPin, Navigation, X } from "lucide-react";
import { MAP_PLACES, type MapPlaceId, type PlayerTelemetry } from "../types";

interface HaritaModalProps {
  telemetry: PlayerTelemetry;
  onGoToPlace: (placeId: MapPlaceId) => void;
  onClose: () => void;
}

// Expanded world bounds covering ALL neighborhoods, Büyük Mahalle, Halı Saha, Çocuk Parkı & forests!
const MAP_W = 680;
const MAP_H = 540;
const MIN_X = -78;
const MAX_X = 78;
const MIN_Z = -22;
const MAX_Z = 118;

function worldToSvg(wx: number, wz: number): [number, number] {
  const sx = ((wx - MIN_X) / (MAX_X - MIN_X)) * MAP_W;
  const sy = ((wz - MIN_Z) / (MAX_Z - MIN_Z)) * MAP_H;
  return [sx, sy];
}

export function HaritaModal({ telemetry, onGoToPlace, onClose }: HaritaModalProps) {
  const [selectedId, setSelectedId] = useState<MapPlaceId>("firm_plot");
  const selectedPlace = MAP_PLACES.find((p) => p.id === selectedId) ?? MAP_PLACES[0];

  const targetX = selectedId === "motorcycle" ? telemetry.bikeX : selectedPlace.x;
  const targetZ = selectedId === "motorcycle" ? telemetry.bikeZ : selectedPlace.z;
  const distMeters = Math.round(Math.hypot(targetX - telemetry.x, targetZ - telemetry.z));

  const [px, py] = worldToSvg(telemetry.x, telemetry.z);
  const [bikeSx, bikeSy] = worldToSvg(telemetry.bikeX, telemetry.bikeZ);
  const facingDeg = -(telemetry.facingAngle * 180) / Math.PI;

  const benchCoords: Array<[number, number]> = [
    [-11.5, 16.5], [-4.8, 20.5], [4.8, 20.5], [11.2, 16.8], [-1.6, 24.8], [-7.25, 7.9],
    [-12.5, 30.0], [6.5, 30.5], [24.5, 25.0], [-28.0, 21.0], [52.5, 13.0],
    [-10, 75], [10, 75], [0, 65], [0, 85], [-21, 75], [21, 75],
  ];

  const treeCoords: Array<[number, number]> = [
    [-28, 12], [-21, 14], [-16.5, 17], [-15, 23], [-9.5, 25], [-5.5, 27],
    [4.5, 26.5], [10, 24.5], [15.5, 15.5], [19.5, 21], [25, 13.5], [-29, -15], [29, -14],
    [-34, 24], [-24, 33], [-16, 32], [-8, 35], [0, 36], [9, 34], [18, 32],
    [27, 29], [34, 25], [42, 28], [54, 24], [60, 18], [-49, 28], [-62, 18], [-64, 25],
  ];

  const [roadX1, roadY1] = worldToSvg(-74, -2.2);
  const [roadX2, roadY2] = worldToSvg(74, 5.4);
  const [trailX1, trailY1] = worldToSvg(-1.7, 5.4);
  const [trailX2, trailY2] = worldToSvg(1.7, 34.0);
  const [bTrailX1, bTrailY1] = worldToSvg(-12.5, 16.8);
  const [bTrailX2, bTrailY2] = worldToSvg(12.5, 19.6);

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#1e2421]/55 p-3 sm:p-5">
      <div className="w-full max-w-5xl bg-[#faf8f4] border border-[#d6cfc2] rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 bg-[#1e2a24] text-white shrink-0">
          <div className="flex items-center gap-2.5">
            <MapPin className="w-5 h-5 text-[#f2c94c]" />
            <div>
              <h2 className="font-display text-base sm:text-lg font-bold leading-tight">
                Büyütülmüş Mahalle & Orman Haritası
              </h2>
              <p className="text-[11px] sm:text-xs text-[#c7d1cb]">
                Firma kur, Domino&apos;s, Burger Evi, Pizzacı veya mahallelere tek tıkla git
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Kapat"
            className="p-2 rounded-lg text-[#d8e0da] hover:bg-white/10 cursor-pointer transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 overflow-y-auto p-3 sm:p-4 grid lg:grid-cols-[1fr_270px] gap-4">
          {/* Interactive SVG Map */}
          <div className="rounded-xl border border-[#cfc8ba] overflow-hidden bg-[#a8c488] shadow-inner">
            <svg viewBox={`0 0 ${MAP_W} ${MAP_H}`} className="w-full h-auto block select-none">
              <rect x={0} y={0} width={MAP_W} height={MAP_H} fill="#b8cf97" />
              <rect x={0} y={worldToSvg(0, 13.5)[1]} width={MAP_W} height={MAP_H} fill="#93b376" />

              {/* North sidewalk */}
              <rect
                x={0}
                y={worldToSvg(0, -17)[1]}
                width={MAP_W}
                height={worldToSvg(0, -2.2)[1] - worldToSvg(0, -17)[1]}
                fill="#dfd8ca"
              />

              {/* Main East-West Asphalt Road */}
              <rect x={roadX1} y={roadY1} width={roadX2 - roadX1} height={roadY2 - roadY1} fill="#464b4e" />
              <line
                x1={roadX1}
                y1={(roadY1 + roadY2) / 2}
                x2={roadX2}
                y2={(roadY1 + roadY2) / 2}
                stroke="#f0ead8"
                strokeWidth={2.8}
                strokeDasharray="16 14"
              />

              {/* Forest Dirt Trails */}
              <rect x={trailX1} y={trailY1} width={trailX2 - trailX1} height={trailY2 - trailY1} rx={6} fill="#cbb791" />
              <rect x={bTrailX1} y={bTrailY1} width={bTrailX2 - bTrailX1} height={bTrailY2 - bTrailY1} rx={6} fill="#cbb791" />
              <circle cx={worldToSvg(0, 21.2)[0]} cy={worldToSvg(0, 21.2)[1]} r={20} fill="#cbb791" />

              {/* BÜYÜK MAHALLE Ground Pads & Road Grid */}
              <rect
                x={worldToSvg(-64, 41.5)[0]}
                y={worldToSvg(-64, 41.5)[1]}
                width={worldToSvg(64, 41.5)[0] - worldToSvg(-64, 41.5)[0]}
                height={worldToSvg(0, 114.5)[1] - worldToSvg(0, 41.5)[1]}
                rx={6}
                fill="#d8d1c2"
                stroke="#b8b0a0"
                strokeWidth={1.2}
              />
              {/* North-South Main Avenue (x = 0, z = 28..112) */}
              <rect
                x={worldToSvg(-4.1, 28)[0]}
                y={worldToSvg(-4.1, 28)[1]}
                width={worldToSvg(4.1, 28)[0] - worldToSvg(-4.1, 28)[0]}
                height={worldToSvg(0, 112)[1] - worldToSvg(0, 28)[1]}
                fill="#464b4e"
              />
              {/* Avenue 1 (z = 58) */}
              <rect
                x={worldToSvg(-72, 54.2)[0]}
                y={worldToSvg(-72, 54.2)[1]}
                width={worldToSvg(72, 54.2)[0] - worldToSvg(-72, 54.2)[0]}
                height={worldToSvg(0, 61.8)[1] - worldToSvg(0, 54.2)[1]}
                fill="#464b4e"
              />
              {/* Avenue 2 (z = 92) */}
              <rect
                x={worldToSvg(-70, 88.2)[0]}
                y={worldToSvg(-70, 88.2)[1]}
                width={worldToSvg(70, 88.2)[0] - worldToSvg(-70, 88.2)[0]}
                height={worldToSvg(0, 95.8)[1] - worldToSvg(0, 88.2)[1]}
                fill="#464b4e"
              />
              {/* West & East Ring Streets (x = ±65) */}
              {[-65, 65].map((sx) => (
                <rect
                  key={`ring-${sx}`}
                  x={worldToSvg(sx - 3.4, 52)[0]}
                  y={worldToSvg(sx - 3.4, 52)[1]}
                  width={worldToSvg(sx + 3.4, 52)[0] - worldToSvg(sx - 3.4, 52)[0]}
                  height={worldToSvg(0, 98)[1] - worldToSvg(0, 52)[1]}
                  fill="#464b4e"
                />
              ))}
              {/* Dashed road centerlines for Büyük Mahalle */}
              <line
                x1={worldToSvg(-70, 58)[0]}
                y1={worldToSvg(-70, 58)[1]}
                x2={worldToSvg(70, 58)[0]}
                y2={worldToSvg(70, 58)[1]}
                stroke="#f0ead8"
                strokeWidth={1.6}
                strokeDasharray="10 10"
              />
              <line
                x1={worldToSvg(-70, 92)[0]}
                y1={worldToSvg(-70, 92)[1]}
                x2={worldToSvg(70, 92)[0]}
                y2={worldToSvg(70, 92)[1]}
                stroke="#f0ead8"
                strokeWidth={1.6}
                strokeDasharray="10 10"
              />
              <line
                x1={worldToSvg(0, 30)[0]}
                y1={worldToSvg(0, 30)[1]}
                x2={worldToSvg(0, 110)[0]}
                y2={worldToSvg(0, 110)[1]}
                stroke="#f0ead8"
                strokeWidth={1.6}
                strokeDasharray="10 10"
              />
              {/* Halı Saha Turf Pitch */}
              <rect
                x={worldToSvg(-46, 69)[0]}
                y={worldToSvg(-46, 69)[1]}
                width={worldToSvg(-24, 69)[0] - worldToSvg(-46, 69)[0]}
                height={worldToSvg(0, 88)[1] - worldToSvg(0, 69)[1]}
                rx={3}
                fill="#277a42"
                stroke="#ffffff"
                strokeWidth={1.5}
              />
              {/* Çocuk Parkı Pad */}
              <rect
                x={worldToSvg(24, 69)[0]}
                y={worldToSvg(24, 69)[1]}
                width={worldToSvg(46, 69)[0] - worldToSvg(24, 69)[0]}
                height={worldToSvg(0, 88)[1] - worldToSvg(0, 69)[1]}
                rx={3}
                fill="#dfc69b"
                stroke="#b09164"
                strokeWidth={1.2}
              />
              {/* Grand Central Meydan & Fountain */}
              <circle
                cx={worldToSvg(0, 75)[0]}
                cy={worldToSvg(0, 75)[1]}
                r={worldToSvg(13.2, 75)[0] - worldToSvg(0, 75)[0]}
                fill="#e2dad0"
                stroke="#aba394"
                strokeWidth={1.5}
              />
              <circle
                cx={worldToSvg(0, 75)[0]}
                cy={worldToSvg(0, 75)[1]}
                r={worldToSvg(3.6, 75)[0] - worldToSvg(0, 75)[0]}
                fill="#3b6c7d"
                stroke="#d6cfc2"
                strokeWidth={2}
              />

              {/* Forest Trees */}
              {treeCoords.map(([tx, tz], idx) => {
                const [sx, sy] = worldToSvg(tx, tz);
                return (
                  <g key={`tree-${idx}`}>
                    <circle cx={sx} cy={sy} r={11} fill="#3c6e44" opacity={0.85} />
                    <circle cx={sx - 2} cy={sy - 2} r={6.5} fill="#508754" opacity={0.9} />
                  </g>
                );
              })}

              {/* Wooden Benches */}
              {benchCoords.map(([bx, bz], idx) => {
                const [sx, sy] = worldToSvg(bx, bz);
                return (
                  <rect
                    key={`bench-${idx}`}
                    x={sx - 7}
                    y={sy - 3.5}
                    width={14}
                    height={7}
                    rx={2}
                    fill="#7a5130"
                    stroke="#3e2816"
                    strokeWidth={1.1}
                  />
                );
              })}

              {/* NPC, Police, Courier & Keko live dots */}
              {telemetry.npcDots.map((dot, idx) => {
                const [sx, sy] = worldToSvg(dot.x, dot.z);
                const fill =
                  dot.roleKind === "police"
                    ? "#16294a"
                    : dot.roleKind === "courier"
                      ? "#fa0050"
                      : dot.isKeko
                        ? "#c92b2b"
                        : "#2e5f7a";
                const stroke = dot.roleKind === "police" ? "#cbe82e" : "#ffffff";
                return (
                  <circle
                    key={`npc-${idx}`}
                    cx={sx}
                    cy={sy}
                    r={dot.isKeko || dot.roleKind ? 5 : 3.8}
                    fill={fill}
                    stroke={stroke}
                    strokeWidth={1.5}
                  />
                );
              })}

              {/* Clickable Building / Place Pins */}
              {MAP_PLACES.map((place) => {
                const posX = place.id === "motorcycle" ? bikeSx : worldToSvg(place.x, place.z)[0];
                const posY = place.id === "motorcycle" ? bikeSy : worldToSvg(place.x, place.z)[1];
                const isSelected = selectedId === place.id;
                const label =
                  place.id === "firm_plot" && telemetry.shopFounded
                    ? telemetry.shopName.toUpperCase().slice(0, 10)
                    : place.shortLabel;
                const boxW =
                  place.id === "forest" || place.id === "firm_plot" || place.id === "mega_hood" || place.id === "dealership"
                    ? 68
                    : place.id === "motorcycle"
                      ? 44
                      : 54;
                const boxH = place.id === "motorcycle" ? 18 : 26;

                return (
                  <g
                    key={place.id}
                    className="cursor-pointer"
                    onClick={() => setSelectedId(place.id)}
                  >
                    <rect
                      x={posX - boxW / 2}
                      y={posY - boxH / 2}
                      width={boxW}
                      height={boxH}
                      rx={6}
                      fill={place.color}
                      stroke={isSelected ? "#f2c94c" : "#ffffff"}
                      strokeWidth={isSelected ? 3.5 : 1.8}
                      opacity={place.id === "forest" ? 0.9 : 0.96}
                    />
                    <text
                      x={posX}
                      y={posY + 3.5}
                      textAnchor="middle"
                      fill="#ffffff"
                      fontSize="8.5"
                      fontWeight="800"
                      fontFamily="Plus Jakarta Sans, sans-serif"
                    >
                      {label}
                    </text>
                  </g>
                );
              })}

              {/* Player Live Marker & Direction Arrow */}
              <g transform={`translate(${px}, ${py}) rotate(${facingDeg})`}>
                <circle r={8} fill="#0f6e6e" stroke="#ffffff" strokeWidth={2.5} />
                <polygon points="0,-15 5.5,-5 -5.5,-5" fill="#0f6e6e" stroke="#ffffff" strokeWidth={1.4} />
              </g>
            </svg>
          </div>

          {/* Right Panel: Selected Place Card + Quick List */}
          <div className="flex flex-col gap-3">
            <div className="p-3.5 rounded-xl bg-white border border-[#ddd6c8] space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span
                  className="px-2 py-0.5 rounded-md text-[10px] font-bold text-white"
                  style={{ backgroundColor: selectedPlace.color }}
                >
                  {selectedPlace.category}
                </span>
                <span className="text-xs font-mono-tabular text-[#5a635d]">{distMeters} m</span>
              </div>
              <h3 className="font-display text-base font-bold text-[#1e2421] leading-tight">
                {selectedPlace.id === "firm_plot" && telemetry.shopFounded
                  ? telemetry.shopName
                  : selectedPlace.name}
              </h3>
              <p className="text-xs text-[#5a635d] leading-relaxed">{selectedPlace.description}</p>
              <button
                type="button"
                onClick={() => onGoToPlace(selectedPlace.id)}
                className="w-full mt-1 inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-[#0f6e6e] hover:bg-[#0b5555] text-white text-xs font-bold cursor-pointer transition-colors"
              >
                <Navigation className="w-3.5 h-3.5" />
                Hızlı Git
              </button>
            </div>

            <div className="space-y-1 max-h-[240px] overflow-y-auto pr-1">
              {MAP_PLACES.map((p) => {
                const isSelected = p.id === selectedId;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setSelectedId(p.id)}
                    className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg border text-left text-[11px] font-semibold cursor-pointer transition-colors ${
                      isSelected
                        ? "bg-[#e7f1ef] border-[#0f6e6e] text-[#0b4f4f]"
                        : "bg-white border-[#e2dcd0] text-[#1e2421] hover:bg-[#f4f1ea]"
                    }`}
                  >
                    <span className="inline-flex items-center gap-2 truncate">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: p.color }}
                      />
                      <span className="truncate">
                        {p.id === "firm_plot" && telemetry.shopFounded ? telemetry.shopName : p.name}
                      </span>
                    </span>
                    <span className="text-[10px] text-[#737a75] shrink-0 ml-1">{p.category}</span>
                  </button>
                );
              })}
            </div>

            <div className="pt-2 border-t border-[#e5dfd3] flex flex-wrap gap-2.5 text-[10px] text-[#5a635d]">
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-[#0f6e6e]" /> Sen
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-[#c92b2b]" /> Keko
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-[#16294a] border border-[#cbe82e]" /> Polis
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-[#fa0050]" /> Kurye
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
