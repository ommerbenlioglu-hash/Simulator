import { X } from "lucide-react";
import type { PlayerTelemetry, PressedKeysState } from "../types";

interface ControlsDrawerProps {
  keys: PressedKeysState;
  telemetry: PlayerTelemetry;
  onClose: () => void;
}

function KeyCap({ label, active, wide }: { label: string; active: boolean; wide?: boolean }) {
  return (
    <span
      className={`inline-flex items-center justify-center rounded-md border text-xs font-mono-tabular font-semibold transition-colors ${
        wide ? "px-3.5 h-9" : "w-9 h-9"
      } ${
        active
          ? "bg-[#0f6e6e] border-[#0b5555] text-white"
          : "bg-[#f3f1ec] border-[#d2cbbe] text-[#1e2421]"
      }`}
    >
      {label}
    </span>
  );
}

export function ControlsDrawer({ keys, telemetry, onClose }: ControlsDrawerProps) {
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#1e2421]/45 p-4">
      <div className="w-full max-w-2xl bg-white border border-[#d9d3c7] rounded-xl shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#e6e1d7]">
          <h2 className="font-display text-xl font-bold text-[#1e2421]">Kontroller ve Mahalle Rehberi</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Kapat"
            className="p-2 rounded-lg text-[#5a635d] hover:text-[#1e2421] hover:bg-[#f3f1ec] cursor-pointer transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          <div className="grid sm:grid-cols-2 gap-6">
            <div className="space-y-3">
              <p className="text-sm font-semibold text-[#1e2421]">360° Yuvarlak Kontrol & WASD</p>
              <div className="flex flex-col items-start gap-2">
                <div className="pl-11">
                  <KeyCap label="W" active={keys.up} />
                </div>
                <div className="flex items-center gap-2">
                  <KeyCap label="A" active={keys.left} />
                  <KeyCap label="S" active={keys.down} />
                  <KeyCap label="D" active={keys.right} />
                </div>
              </div>
              <p className="text-xs text-[#5a635d] leading-relaxed">
                Hem yürürken hem motor sürerken alttaki yuvarlak joystick veya WASD / Yön tuşları ile istediğiniz yöne akıcı dönebilirsiniz.
              </p>
            </div>

            <div className="space-y-3">
              <p className="text-sm font-semibold text-[#1e2421]">Etkileşimler</p>
              <div className="space-y-2.5 text-xs text-[#5a635d]">
                <div className="flex items-center gap-3">
                  <KeyCap label="M" active={false} />
                  <span>Haritayı aç (Batı Mah., Merkez, Doğu Mah., Orman)</span>
                </div>
                <div className="flex items-center gap-3">
                  <KeyCap label="F" active={telemetry.isPettingDoberman} />
                  <span>Doberman’ı sev (veya köpeğin üzerine tıkla / dokun)</span>
                </div>
                <div className="flex items-center gap-3">
                  <KeyCap label="K" active={telemetry.kekoFollowMode} />
                  <span>Keko Ekibin: Takip Et / Bekle</span>
                </div>
                <div className="flex items-center gap-3">
                  <KeyCap label="G" active={telemetry.isRiding || telemetry.nearbyZone === "motorcycle"} />
                  <span>Kırmızı motora bin / in (Maks. 100 km/s)</span>
                </div>
                <div className="flex items-center gap-3">
                  <KeyCap label="E" active={Boolean(telemetry.nearbyZone || telemetry.nearbyNpcId)} />
                  <span>Evim, BERBER, MARKET, KAFE, RESTORAN, banklar & insanlar</span>
                </div>
                <div className="flex items-center gap-3">
                  <KeyCap label="Sürükle" active={false} wide />
                  <span>Ekrana dokunup kaydırarak 3. şahıs kamerayı çevir</span>
                </div>
              </div>
            </div>
          </div>

          <div className="pt-5 border-t border-[#e6e1d7] flex flex-wrap items-center justify-between gap-4 text-xs text-[#5a635d]">
            <div className="flex items-center gap-2 font-mono-tabular">
              <span>Bütçe: {telemetry.budgetTl} TL</span>
              <span aria-hidden="true">·</span>
              <span>Yemek: %{telemetry.hunger}</span>
              <span aria-hidden="true">·</span>
              <span>Tanışılan: {telemetry.metCount}/{telemetry.totalPeople}</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-white bg-[#0f6e6e] hover:bg-[#0b5555] rounded-lg cursor-pointer transition-colors"
            >
              Mahalleye Dön
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
