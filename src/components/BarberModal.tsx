import { Check, Scissors, X } from "lucide-react";
import { HAIR_STYLES, type HairStyleId } from "../types";

interface BarberModalProps {
  currentStyle: HairStyleId;
  budgetTl: number;
  onSelectStyle: (style: HairStyleId, priceTl: number) => void;
  onClose: () => void;
}

export function BarberModal({
  currentStyle,
  budgetTl,
  onSelectStyle,
  onClose,
}: BarberModalProps) {
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#1e2421]/50 p-4">
      <div className="w-full max-w-lg bg-[#faf8f4] border border-[#d6cfc2] rounded-xl shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 bg-[#172c40] text-white">
          <div className="flex items-center gap-2.5">
            <Scissors className="w-5 h-5 text-[#e6b655]" />
            <div>
              <h2 className="font-display text-lg font-bold leading-tight">BERBER · Kemal Usta</h2>
              <p className="text-xs text-[#c7d6e2]">Bütün saç stilleri 10 TL · Bütçe: {budgetTl} TL</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Kapat"
            className="p-2 rounded-lg text-[#d8e3ec] hover:bg-white/10 cursor-pointer transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-3">
          {HAIR_STYLES.map((style) => {
            const isCurrent = currentStyle === style.id;
            const canAfford = budgetTl >= style.priceTl;
            return (
              <div
                key={style.id}
                className={`flex items-center justify-between gap-4 p-3.5 rounded-xl border transition-colors ${
                  isCurrent
                    ? "bg-[#e8f2f0] border-[#0f6e6e]"
                    : "bg-white border-[#e0d9cc]"
                }`}
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-[#1e2421]">{style.name}</span>
                    {isCurrent && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0f6e6e]">
                        <Check className="w-3.5 h-3.5" /> Seçili
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#5a635d] mt-0.5">{style.description}</p>
                </div>

                <button
                  type="button"
                  disabled={!canAfford}
                  onClick={() => onSelectStyle(style.id, style.priceTl)}
                  className={`px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                    !canAfford
                      ? "bg-[#e5e0d6] text-[#909692] cursor-not-allowed"
                      : isCurrent
                        ? "bg-[#0f6e6e] hover:bg-[#0b5555] text-white cursor-pointer"
                        : "bg-[#172c40] hover:bg-[#234361] text-white cursor-pointer"
                  }`}
                >
                  {style.priceTl} TL · Kes
                </button>
              </div>
            );
          })}
        </div>

        <div className="px-6 py-3.5 bg-[#f2eee7] border-t border-[#e0d9cc] flex items-center justify-between text-xs text-[#5a635d]">
          <span>Kemal Usta: “Kahvem bitmeden hallederiz delikanlı.”</span>
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 font-semibold text-[#1e2421] bg-white border border-[#cfc8ba] rounded-lg hover:bg-[#f6f3ec] cursor-pointer"
          >
            Çıkış
          </button>
        </div>
      </div>
    </div>
  );
}
