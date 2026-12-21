import { Utensils, X } from "lucide-react";
import { MARKET_ITEMS, type MarketItem } from "../types";

interface MarketModalProps {
  budgetTl: number;
  hunger: number;
  onBuyFood: (item: MarketItem) => void;
  onClose: () => void;
}

export function MarketModal({ budgetTl, hunger, onBuyFood, onClose }: MarketModalProps) {
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#1e2421]/50 p-4">
      <div className="w-full max-w-lg bg-[#faf8f4] border border-[#d6cfc2] rounded-xl shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 bg-[#165c3a] text-white">
          <div className="flex items-center gap-2.5">
            <Utensils className="w-5 h-5 text-[#f2c94c]" />
            <div>
              <h2 className="font-display text-lg font-bold leading-tight">MARKET</h2>
              <p className="text-xs text-[#d1eadc]">Bütçe: {budgetTl} TL · Yemek: %{hunger}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Kapat"
            className="p-2 rounded-lg text-[#d8ece0] hover:bg-white/10 cursor-pointer transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-3">
          {MARKET_ITEMS.map((item) => {
            const canAfford = budgetTl >= item.priceTl;
            return (
              <div
                key={item.id}
                className="flex items-center justify-between gap-4 p-3.5 rounded-xl border bg-white border-[#e0d9cc]"
              >
                <div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-sm font-bold text-[#1e2421]">{item.name}</span>
                    <span className="text-xs font-mono-tabular text-[#2c7a52] font-semibold">
                      +{item.restoreHunger}%
                    </span>
                  </div>
                  <p className="text-xs text-[#5a635d] mt-0.5">{item.description}</p>
                </div>

                <button
                  type="button"
                  disabled={!canAfford}
                  onClick={() => onBuyFood(item)}
                  className={`px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                    canAfford
                      ? "bg-[#c87a19] hover:bg-[#a66310] text-white cursor-pointer"
                      : "bg-[#e5e0d6] text-[#909692] cursor-not-allowed"
                  }`}
                >
                  {item.priceTl} TL · Al
                </button>
              </div>
            );
          })}
        </div>

        <div className="px-6 py-3.5 bg-[#f2eee7] border-t border-[#e0d9cc] flex items-center justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 text-xs font-semibold text-[#1e2421] bg-white border border-[#cfc8ba] rounded-lg hover:bg-[#f6f3ec] cursor-pointer"
          >
            Kapat
          </button>
        </div>
      </div>
    </div>
  );
}
