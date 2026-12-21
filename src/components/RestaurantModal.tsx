import { UtensilsCrossed, X } from "lucide-react";
import { RESTAURANT_ITEMS, type RestaurantItem } from "../types";

interface RestaurantModalProps {
  budgetTl: number;
  hunger: number;
  onOrderMeal: (item: RestaurantItem) => void;
  onStandUp: () => void;
  onClose: () => void;
}

export function RestaurantModal({
  budgetTl,
  hunger,
  onOrderMeal,
  onStandUp,
  onClose,
}: RestaurantModalProps) {
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#1e2421]/35 p-4 pointer-events-auto">
      <div className="w-full max-w-lg bg-[#faf8f4] border border-[#d6cfc2] rounded-xl shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 bg-[#7a1f1f] text-white">
          <div className="flex items-center gap-2.5">
            <UtensilsCrossed className="w-5 h-5 text-[#f2c94c]" />
            <div>
              <h2 className="font-display text-lg font-bold leading-tight">LEZZET RESTORAN</h2>
              <p className="text-xs text-[#f0d5d5]">
                Masaya oturdun · Bütçe: {budgetTl} TL · Yemek: %{hunger}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Menüyü kapat"
            className="p-2 rounded-lg text-[#f0d5d5] hover:bg-white/10 cursor-pointer transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-2.5">
          {RESTAURANT_ITEMS.map((item) => {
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
                  onClick={() => onOrderMeal(item)}
                  className={`px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                    canAfford
                      ? "bg-[#9e2d2d] hover:bg-[#7a1f1f] text-white cursor-pointer"
                      : "bg-[#e5e0d6] text-[#909692] cursor-not-allowed"
                  }`}
                >
                  {item.priceTl} TL · Sipariş
                </button>
              </div>
            );
          })}
        </div>

        <div className="px-6 py-3.5 bg-[#f2eee7] border-t border-[#e0d9cc] flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onStandUp}
            className="px-3.5 py-1.5 text-xs font-semibold text-[#7a1f1f] bg-white border border-[#d6b6b6] rounded-lg hover:bg-[#fdf5f5] cursor-pointer"
          >
            Masadan Kalk
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 text-xs font-semibold text-white bg-[#0f6e6e] hover:bg-[#0b5555] rounded-lg cursor-pointer"
          >
            Oturarak Yemeğe Devam Et
          </button>
        </div>
      </div>
    </div>
  );
}
