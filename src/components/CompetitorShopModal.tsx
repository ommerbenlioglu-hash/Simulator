import { Store, Utensils, Wallet, X } from "lucide-react";
import { COMPETITOR_SHOPS, type CompetitorMenuItem, type CompetitorShopId } from "../types";

interface CompetitorShopModalProps {
  shopId: CompetitorShopId;
  budgetTl: number;
  hunger: number;
  onBuyItem: (item: CompetitorMenuItem, shopName: string) => void;
  onClose: () => void;
}

export function CompetitorShopModal({
  shopId,
  budgetTl,
  hunger,
  onBuyItem,
  onClose,
}: CompetitorShopModalProps) {
  const shop = COMPETITOR_SHOPS[shopId];

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#1e2421]/55 p-3 sm:p-5">
      <div className="w-full max-w-md bg-[#faf8f4] border border-[#d6cfc2] rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div
          className="flex items-center justify-between px-5 py-3.5 text-white shrink-0"
          style={{ backgroundColor: shop.accentHex }}
        >
          <div className="flex items-center gap-2.5">
            <Store className="w-5 h-5 text-[#f2c94c]" />
            <div>
              <h2 className="font-display text-lg font-bold leading-tight">{shop.name}</h2>
              <p className="text-xs text-white/85">{shop.subtitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Kapat"
            className="p-1.5 rounded-lg text-white/85 hover:bg-white/15 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-3 overflow-y-auto">
          <div className="flex items-center justify-between text-xs font-mono-tabular px-3 py-2 rounded-lg bg-white border border-[#e0d9cb]">
            <span className="inline-flex items-center gap-1.5 font-bold text-[#165c3a]">
              <Wallet className="w-3.5 h-3.5" />
              {budgetTl} TL
            </span>
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#1e2421]">
              <Utensils className="w-3.5 h-3.5 text-[#c87a19]" />
              Yemek: %{hunger}
            </span>
          </div>

          <p className="text-xs text-[#545c56] leading-relaxed">{shop.description}</p>

          <div className="space-y-2">
            {shop.menu.map((item) => {
              const canAfford = budgetTl >= item.priceTl;
              return (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 p-3 rounded-xl bg-white border border-[#dfd8ca]"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-[#1e2421]">{item.name}</div>
                    <div className="text-[11px] text-[#666d68] leading-snug">{item.description}</div>
                    <div className="mt-1 text-[11px] font-semibold text-[#2c7a52]">
                      +{item.restoreHunger} Yemek
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onBuyItem(item, shop.name)}
                    disabled={!canAfford}
                    className={`px-3 py-2 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 transition-colors ${
                      canAfford
                        ? "text-white hover:opacity-90 cursor-pointer"
                        : "bg-[#ebe6dc] text-[#989e99] cursor-not-allowed"
                    }`}
                    style={canAfford ? { backgroundColor: shop.accentHex } : undefined}
                  >
                    {item.priceTl} TL Al
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
