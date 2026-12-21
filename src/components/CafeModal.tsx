import { Coffee, X } from "lucide-react";
import { COFFEE_ITEMS, type CoffeeItem } from "../types";

interface CafeModalProps {
  budgetTl: number;
  hunger: number;
  onBuyCoffee: (item: CoffeeItem) => void;
  onClose: () => void;
}

export function CafeModal({ budgetTl, hunger, onBuyCoffee, onClose }: CafeModalProps) {
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#1e2421]/50 p-4">
      <div className="w-full max-w-lg bg-[#faf8f4] border border-[#d6cfc2] rounded-xl shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 bg-[#5c361e] text-white">
          <div className="flex items-center gap-2.5">
            <Coffee className="w-5 h-5 text-[#f2d6a2]" />
            <div>
              <h2 className="font-display text-lg font-bold leading-tight">MAHALLE KAFE</h2>
              <p className="text-xs text-[#e7d6be]">Bütçe: {budgetTl} TL · Yemek: %{hunger}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Kapat"
            className="p-2 rounded-lg text-[#eedbc2] hover:bg-white/10 cursor-pointer transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-2.5">
          {COFFEE_ITEMS.map((item) => {
            const canAfford = budgetTl >= item.priceTl;
            return (
              <div
                key={item.id}
                className="flex items-center justify-between gap-4 p-3.5 rounded-xl border bg-white border-[#e0d9cc]"
              >
                <div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-sm font-bold text-[#1e2421]">{item.name}</span>
                    <span className="text-xs font-mono-tabular text-[#7a4b2a] font-semibold">
                      +{item.boostSeconds}sn enerji
                    </span>
                  </div>
                  <p className="text-xs text-[#5a635d] mt-0.5">{item.description}</p>
                </div>

                <button
                  type="button"
                  disabled={!canAfford}
                  onClick={() => onBuyCoffee(item)}
                  className={`px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                    canAfford
                      ? "bg-[#7a4b2a] hover:bg-[#5c361e] text-white cursor-pointer"
                      : "bg-[#e5e0d6] text-[#909692] cursor-not-allowed"
                  }`}
                >
                  {item.priceTl} TL · İç
                </button>
              </div>
            );
          })}
        </div>

        <div className="px-6 py-3.5 bg-[#f2eee7] border-t border-[#e0d9cc] flex items-center justify-between text-xs text-[#5a635d]">
          <span>Kahveni elinde yudumlarken daha hızlı yürürsün.</span>
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 font-semibold text-[#1e2421] bg-white border border-[#cfc8ba] rounded-lg hover:bg-[#f6f3ec] cursor-pointer"
          >
            Kapat
          </button>
        </div>
      </div>
    </div>
  );
}
