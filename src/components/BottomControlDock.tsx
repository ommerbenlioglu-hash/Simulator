import { useEffect, useState } from "react";
import {
  Bike,
  Building2,
  Car,
  ChevronDown,
  ChevronUp,
  Coffee,
  Heart,
  Home,
  Scissors,
  ShoppingBag,
  Smartphone,
  Store,
  Users,
  UtensilsCrossed,
  Volume2,
  VolumeX,
} from "lucide-react";
import { CircularJoystick } from "./CircularJoystick";
import type { CameraPreset, JoystickVector, PlayerTelemetry, PressedKeysState } from "../types";

interface BottomControlDockProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  keys: PressedKeysState;
  telemetry: PlayerTelemetry;
  cameraPreset: CameraPreset;
  muted: boolean;
  unreadNotifications: number;
  onCameraPreset: (preset: CameraPreset) => void;
  onToggleMute: () => void;
  onJoystickChange: (vec: JoystickVector) => void;
  onJump: () => void;
  onInteract: () => void;
  onToggleMotorcycle: () => void;
  onToggleKekoFollow: () => void;
  onPetDoberman: () => void;
  onPunch: () => void;
  onKick: () => void;
  onTogglePhone: () => void;
}

export function BottomControlDock({
  collapsed,
  onToggleCollapse,
  keys,
  telemetry,
  cameraPreset,
  muted,
  unreadNotifications,
  onCameraPreset,
  onToggleMute,
  onJoystickChange,
  onJump,
  onInteract,
  onToggleMotorcycle,
  onToggleKekoFollow,
  onPetDoberman,
  onPunch,
  onKick,
  onTogglePhone,
}: BottomControlDockProps) {
  const [isMobile, setIsMobile] = useState(
    () => typeof window !== "undefined" && window.innerWidth < 640,
  );

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 640);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  const cameraOptions: Array<{ id: CameraPreset; label: string }> = [
    { id: "follow", label: "Takip" },
    { id: "closeup", label: "Yakın" },
    { id: "overview", label: "Genel" },
  ];

  const interactLabel = telemetry.isSeatedAtTable
    ? "Menü (E)"
    : telemetry.isSeatedOnBench
      ? "Kalk (E)"
      : telemetry.nearbyZone === "dealership"
        ? "Oto Galeri (E)"
        : telemetry.nearbyZone === "owned_car"
          ? "Arabaya Bin (G)"
          : telemetry.nearbyZone === "firm_plot"
            ? "Firma Kur (E)"
            : telemetry.nearbyZone === "my_shop"
              ? `${telemetry.shopName || "Dükkânım"} (E)`
              : telemetry.nearbyZone === "dominos"
                ? "Domino's (E)"
                : telemetry.nearbyZone === "burger"
                  ? "Burger Evi (E)"
                  : telemetry.nearbyZone === "pizzaci"
                    ? "Pizzacı (E)"
                    : telemetry.nearbyZone === "barber"
                      ? "Tıraş Ol (E)"
                      : telemetry.nearbyZone === "market"
                        ? "Market · Ekmek (E)"
                        : telemetry.nearbyZone === "cafe"
                          ? "Kahve İç (E)"
                          : telemetry.nearbyZone === "restaurant"
                            ? "Otur ve Ye (E)"
                            : telemetry.nearbyZone === "house"
                              ? "Evde Dinlen (E)"
                              : telemetry.nearbyZone === "bench"
                                ? "Banka Otur (E)"
                                : telemetry.nearbyZone === "doberman"
                                  ? "Doberman’ı Sev (F)"
                                  : telemetry.nearbyNpcName
                                    ? `${telemetry.nearbyNpcName} (E)`
                                    : "Etkileşim (E)";

  const inVehicle = telemetry.isRiding || telemetry.isDrivingCar;
  const canInteract =
    !inVehicle &&
    Boolean(
      telemetry.isSeatedAtTable ||
        telemetry.isSeatedOnBench ||
        (telemetry.nearbyZone && telemetry.nearbyZone !== "motorcycle") ||
        telemetry.nearbyNpcId,
    );

  const canToggleVehicle = inVehicle || telemetry.canBoardBike || telemetry.canEnterOwnedCar;

  return (
    <div className="fixed bottom-2 sm:bottom-4 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center max-w-[min(980px,98vw)] pointer-events-none">
      <button
        type="button"
        onClick={onToggleCollapse}
        className="pointer-events-auto inline-flex items-center gap-1 px-2.5 py-0.5 mb-1 text-[10px] sm:text-xs font-semibold text-[#1e2421] bg-[#f8f6f2]/95 border border-[#d5cec0] rounded-t-lg rounded-b-sm hover:bg-white cursor-pointer shadow-sm transition-colors whitespace-nowrap"
      >
        {collapsed ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
        {collapsed ? "Kontrolleri Göster" : "Gizle"}
      </button>

      {!collapsed && (
        <div className="pointer-events-auto w-full flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 sm:gap-3.5 px-2.5 sm:px-4 py-1.5 sm:py-2.5 bg-[#f8f6f2]/95 border border-[#d5cec0] rounded-2xl shadow-lg">
          {/* Compact 360° Circular Analog Joystick & Actions */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <CircularJoystick onChange={onJoystickChange} size={isMobile ? 64 : 88} />
            <div className="flex flex-col gap-1">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={onToggleMotorcycle}
                  disabled={!canToggleVehicle}
                  className={`inline-flex items-center gap-1 px-2 sm:px-3 h-7 sm:h-8 rounded-lg border text-[10px] sm:text-xs font-semibold transition-colors whitespace-nowrap ${
                    inVehicle
                      ? "bg-[#b8292f] border-[#8c1d22] text-white hover:bg-[#992126] cursor-pointer"
                      : canToggleVehicle
                        ? "bg-[#1e2421] border-[#111513] text-white hover:bg-[#323a36] cursor-pointer"
                        : "bg-[#f3f1ec] border-[#dcd6ca] text-[#989e99] cursor-not-allowed"
                  }`}
                >
                  {telemetry.isDrivingCar || telemetry.canEnterOwnedCar ? (
                    <Car className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                  ) : (
                    <Bike className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                  )}
                  {inVehicle
                    ? "İn (G)"
                    : telemetry.canEnterOwnedCar
                      ? isMobile
                        ? "Araba"
                        : "Arabaya Bin (G)"
                      : isMobile
                        ? "Motor"
                        : "Motora Bin (G)"}
                </button>
                <button
                  type="button"
                  onClick={onJump}
                  disabled={inVehicle}
                  className={`px-2 sm:px-2.5 h-7 sm:h-8 rounded-lg border text-[10px] sm:text-xs font-semibold transition-colors whitespace-nowrap ${
                    inVehicle
                      ? "bg-[#f3f1ec] border-[#dcd6ca] text-[#989e99] cursor-not-allowed"
                      : keys.jump
                        ? "bg-[#c87a19] border-[#a66310] text-white cursor-pointer"
                        : "bg-[#f3f1ec] border-[#d2cbbe] text-[#1e2421] hover:bg-[#e8e3d9] cursor-pointer"
                  }`}
                >
                  Zıpla
                </button>
                <button
                  type="button"
                  onClick={onTogglePhone}
                  className="relative inline-flex items-center gap-1 px-2 sm:px-2.5 h-7 sm:h-8 rounded-lg border border-[#1b2022] bg-[#1e2a24] hover:bg-[#2a3b33] text-white text-[10px] sm:text-xs font-bold cursor-pointer transition-colors whitespace-nowrap"
                >
                  <Smartphone className="w-3 h-3 text-[#f2c94c]" />
                  <span>{isMobile ? "Tel" : "Telefon (R)"}</span>
                  {unreadNotifications > 0 && (
                    <span className="absolute -top-1.5 -right-1.5 min-w-[15px] h-[15px] px-1 rounded-full bg-[#b8292f] text-white text-[9px] flex items-center justify-center font-bold">
                      {unreadNotifications}
                    </span>
                  )}
                </button>
              </div>

              <button
                type="button"
                onClick={onInteract}
                disabled={!canInteract}
                className={`inline-flex items-center justify-center gap-1 px-2 sm:px-3 h-7 sm:h-8 rounded-lg border text-[10px] sm:text-xs font-semibold transition-colors whitespace-nowrap ${
                  canInteract
                    ? telemetry.nearbyZone === "dealership" || telemetry.nearbyZone === "owned_car"
                      ? "bg-[#1e3a8a] border-[#172554] text-white hover:bg-[#1d4ed8] cursor-pointer"
                      : telemetry.nearbyZone === "firm_plot" || telemetry.nearbyZone === "my_shop"
                        ? "bg-[#b8292f] border-[#8c1d22] text-white hover:bg-[#961f24] cursor-pointer"
                        : telemetry.nearbyZone === "dominos"
                          ? "bg-[#006491] border-[#004869] text-white hover:bg-[#004f73] cursor-pointer"
                          : telemetry.nearbyZone === "burger"
                            ? "bg-[#d35400] border-[#a34000] text-white hover:bg-[#b54700] cursor-pointer"
                            : telemetry.nearbyZone === "pizzaci"
                              ? "bg-[#1e7a46] border-[#155932] text-white hover:bg-[#176137] cursor-pointer"
                              : telemetry.nearbyZone === "market"
                                ? "bg-[#165c3a] border-[#0f4229] text-white hover:bg-[#0f4229] cursor-pointer"
                                : telemetry.nearbyZone === "cafe"
                                  ? "bg-[#7a4b2a] border-[#5c361e] text-white hover:bg-[#5c361e] cursor-pointer"
                                  : telemetry.nearbyZone === "restaurant"
                                    ? "bg-[#9e2d2d] border-[#7a1f1f] text-white hover:bg-[#7a1f1f] cursor-pointer"
                                    : "bg-[#0f6e6e] border-[#0b5555] text-white hover:bg-[#0b5555] cursor-pointer"
                    : "bg-[#f3f1ec] border-[#dcd6ca] text-[#989e99] cursor-not-allowed"
                }`}
              >
                {telemetry.nearbyZone === "dealership" || telemetry.nearbyZone === "owned_car" ? (
                  <Car className="w-3 h-3" />
                ) : telemetry.nearbyZone === "firm_plot" ? (
                  <Building2 className="w-3 h-3" />
                ) : telemetry.nearbyZone === "my_shop" ||
                  telemetry.nearbyZone === "dominos" ||
                  telemetry.nearbyZone === "burger" ||
                  telemetry.nearbyZone === "pizzaci" ? (
                  <Store className="w-3 h-3" />
                ) : telemetry.nearbyZone === "barber" ? (
                  <Scissors className="w-3 h-3" />
                ) : telemetry.nearbyZone === "market" ? (
                  <ShoppingBag className="w-3 h-3" />
                ) : telemetry.nearbyZone === "cafe" ? (
                  <Coffee className="w-3 h-3" />
                ) : telemetry.nearbyZone === "restaurant" ? (
                  <UtensilsCrossed className="w-3 h-3" />
                ) : telemetry.nearbyZone === "house" ? (
                  <Home className="w-3 h-3" />
                ) : telemetry.nearbyZone === "doberman" ? (
                  <Heart className="w-3 h-3 text-[#f26b6b]" />
                ) : null}
                {interactLabel}
              </button>

              <div className="flex items-center gap-1 flex-wrap">
                <button
                  type="button"
                  onClick={onPunch}
                  disabled={inVehicle}
                  className="px-2 sm:px-2.5 h-6 sm:h-7 rounded-lg border border-[#b54224] bg-[#d9532f] hover:bg-[#bf4322] text-white text-[10px] sm:text-xs font-bold cursor-pointer transition-colors whitespace-nowrap disabled:opacity-40"
                >
                  👊 {isMobile ? "Yumruk" : "Yumruk (J)"}
                </button>
                <button
                  type="button"
                  onClick={onKick}
                  disabled={inVehicle}
                  className="px-2 sm:px-2.5 h-6 sm:h-7 rounded-lg border border-[#7c1d22] bg-[#a82930] hover:bg-[#8c2026] text-white text-[10px] sm:text-xs font-bold cursor-pointer transition-colors whitespace-nowrap disabled:opacity-40"
                >
                  🦵 {isMobile ? "Tekme" : "Tekme (L)"}
                </button>
                <button
                  type="button"
                  onClick={onPetDoberman}
                  disabled={inVehicle}
                  className="inline-flex items-center gap-1 px-2 h-6 sm:h-7 rounded-lg border border-[#e0b8b8] bg-[#fff5f5] hover:bg-[#ffe8e8] text-[#a32a2a] text-[10px] sm:text-[11px] font-semibold cursor-pointer transition-colors whitespace-nowrap disabled:opacity-40"
                >
                  <Heart className="w-2.5 h-2.5 fill-[#d92b2b] text-[#d92b2b]" />
                  Sev
                </button>
                <button
                  type="button"
                  onClick={onToggleKekoFollow}
                  className={`inline-flex items-center gap-1 px-2 h-6 sm:h-7 rounded-lg border text-[10px] sm:text-[11px] font-semibold cursor-pointer transition-colors whitespace-nowrap ${
                    telemetry.kekoFollowMode
                      ? "bg-[#1e1e20] border-[#d92b2b] text-white"
                      : "bg-[#f3f1ec] border-[#d2cbbe] text-[#5a635d]"
                  }`}
                >
                  <Users className="w-2.5 h-2.5 text-[#f2c94c]" />
                  {telemetry.kekoFollowMode ? "Takip" : "Ekip"}
                </button>
              </div>
            </div>
          </div>

          {/* Unboxed clean readout */}
          <div className="hidden lg:flex items-center gap-2 text-xs text-[#4f5751] font-mono-tabular whitespace-nowrap px-3 border-l border-r border-[#dfd9cc]">
            {inVehicle ? (
              <span className="font-bold text-[#b8292f]">{telemetry.speedKmh} km/s</span>
            ) : (
              <span>Yön: {telemetry.facingLabel}</span>
            )}
            <span aria-hidden="true">·</span>
            <span>{telemetry.budgetTl} TL</span>
          </div>

          {/* Camera presets & Audio */}
          <div className="hidden sm:flex items-center gap-2 shrink-0">
            <div className="flex items-center gap-1 p-1 bg-[#ebe6dc] rounded-lg">
              {cameraOptions.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onCameraPreset(opt.id)}
                  className={`px-2 py-1 text-xs font-semibold rounded-md cursor-pointer transition-colors whitespace-nowrap ${
                    cameraPreset === opt.id
                      ? "bg-white text-[#1e2421] shadow-sm"
                      : "text-[#5a635d] hover:text-[#1e2421]"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted ? "Sesi aç" : "Sesi kapat"}
              className="w-8 h-8 flex items-center justify-center rounded-lg bg-[#f3f1ec] border border-[#d2cbbe] text-[#1e2421] hover:bg-[#e8e3d9] cursor-pointer transition-colors"
            >
              {muted ? <VolumeX className="w-4 h-4 text-[#8f3d3e]" /> : <Volume2 className="w-4 h-4" />}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
