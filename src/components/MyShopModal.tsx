import { Flame, PackageCheck, Shirt, Smartphone, Store, UtensilsCrossed, Wallet, X } from "lucide-react";
import type { PlayerShopState } from "../types";

interface MyShopModalProps {
  shop: PlayerShopState;
  budgetTl: number;
  onPrepRaw: () => void;
  onStartBake: () => void;
  onSellOne: () => void;
  onToggleUniform: () => void;
  onOpenPhone: () => void;
  onClose: () => void;
}

export function MyShopModal({
  shop,
  budgetTl,
  onPrepRaw,
  onStartBake,
  onSellOne,
  onToggleUniform,
  onOpenPhone,
  onClose,
}: MyShopModalProps) {
  const isPizza = shop.type === "pizza";
  const itemWord = isPizza ? "Pizza" : "Hamburger";
  const rawWord = isPizza ? "Hamur" : "Köfte";
  const cookWord = isPizza ? "Fırında Pişir" : "Izgarada Pişir";
  const accent = isPizza ? "#b8292f" : "#d35400";
  const hasExtraOven = shop.ownedFurniture.includes("ek_firin");

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#1e2421]/60 p-3 sm:p-5">
      <div className="w-full max-w-lg bg-[#faf8f4] border border-[#d6cfc2] rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div
          className="flex items-center justify-between px-5 py-3.5 text-white shrink-0"
          style={{ backgroundColor: accent }}
        >
          <div className="flex items-center gap-2.5">
            <Store className="w-5 h-5 text-[#f2c94c]" />
            <div>
              <h2 className="font-display text-lg font-bold leading-tight">
                {shop.name || "Dükkânım"}
              </h2>
              <p className="text-xs text-white/85">
                {isPizza ? "Pizzacı Tezgâhı" : "Hamburgerci Tezgâhı"} · Her müşteri 5 TL
              </p>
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

        <div className="p-4 sm:p-5 space-y-4 overflow-y-auto">
          {/* Quick stats */}
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="p-2.5 rounded-xl bg-white border border-[#e0d9cb]">
              <div className="text-[11px] text-[#666d68]">Bütçe</div>
              <div className="font-mono-tabular text-sm font-bold text-[#165c3a] inline-flex items-center gap-1 justify-center">
                <Wallet className="w-3.5 h-3.5" />
                {budgetTl} TL
              </div>
            </div>
            <div className="p-2.5 rounded-xl bg-white border border-[#e0d9cb]">
              <div className="text-[11px] text-[#666d68]">Satılan</div>
              <div className="font-mono-tabular text-sm font-bold text-[#1e2421]">
                {shop.servedCount} adet
              </div>
            </div>
            <div className="p-2.5 rounded-xl bg-white border border-[#e0d9cb]">
              <div className="text-[11px] text-[#666d68]">Kazanç</div>
              <div className="font-mono-tabular text-sm font-bold text-[#b8292f]">
                +{shop.earnedTl} TL
              </div>
            </div>
          </div>

          {/* 3-step live kitchen pipeline */}
          <div className="p-3.5 rounded-xl bg-white border border-[#ddd6c8] space-y-3">
            <div className="flex items-center justify-between text-xs font-bold text-[#1e2421]">
              <span>Mutfak Durumu</span>
              {hasExtraOven && (
                <span className="text-[11px] text-[#c87a19]">2x Hızlı Çift Fırın Aktif</span>
              )}
            </div>

            <div className="grid grid-cols-3 gap-2 text-center text-xs">
              <div className="p-2 rounded-lg bg-[#f6f3ed]">
                <div className="text-[10px] text-[#6c726d]">Çiğ {rawWord}</div>
                <div className="font-mono-tabular text-lg font-bold text-[#1e2421]">{shop.rawCount}</div>
              </div>
              <div className="p-2 rounded-lg bg-[#fff4ea]">
                <div className="text-[10px] text-[#a35312]">Pişen</div>
                <div className="font-mono-tabular text-lg font-bold text-[#d35400]">{shop.bakingCount}</div>
              </div>
              <div className="p-2 rounded-lg bg-[#edf6f1]">
                <div className="text-[10px] text-[#1e603f]">Rafta Hazır</div>
                <div className="font-mono-tabular text-lg font-bold text-[#165c3a]">{shop.readyCount}/6</div>
              </div>
            </div>

            {shop.bakingCount > 0 && (
              <div className="space-y-1">
                <div className="flex justify-between text-[11px] font-semibold text-[#a35312]">
                  <span>Pişiyor...</span>
                  <span className="font-mono-tabular">%{Math.round(shop.bakingProgress * 100)}</span>
                </div>
                <div className="w-full h-2.5 rounded-full bg-[#f0e3d6] overflow-hidden">
                  <div
                    className="h-full bg-[#d35400] transition-[width] duration-150"
                    style={{ width: `${Math.max(4, Math.round(shop.bakingProgress * 100))}%` }}
                  />
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <button
                type="button"
                onClick={onPrepRaw}
                disabled={shop.rawCount >= 12}
                className="flex flex-col items-center justify-center gap-1 px-3 py-2.5 rounded-xl bg-[#f3efe7] hover:bg-[#e8e1d5] border border-[#d6cec0] text-[#1e2421] text-xs font-bold cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
              >
                <UtensilsCrossed className="w-4 h-4 text-[#7a4b2a]" />
                {rawWord} Hazırla
              </button>

              <button
                type="button"
                onClick={onStartBake}
                disabled={shop.rawCount <= 0 || shop.readyCount + shop.bakingCount >= 6}
                className="flex flex-col items-center justify-center gap-1 px-3 py-2.5 rounded-xl bg-[#d35400] hover:bg-[#b54700] text-white text-xs font-bold cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
              >
                <Flame className="w-4 h-4" />
                {cookWord}
              </button>

              <button
                type="button"
                onClick={onSellOne}
                disabled={shop.readyCount <= 0}
                className="flex flex-col items-center justify-center gap-1 px-3 py-2.5 rounded-xl bg-[#165c3a] hover:bg-[#0f452b] text-white text-xs font-bold cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
              >
                <PackageCheck className="w-4 h-4" />
                Müşteriye Sat (+5 TL)
              </button>
            </div>
            <p className="text-[11px] text-[#666d68]">
              Rafta hazır {itemWord.toLowerCase()} oldukça dışarıda bekleyen müşteriler otomatik satın alır (+5 TL)!
            </p>
          </div>

          {/* Uniform & Phone upgrades */}
          <div className="flex items-center justify-between gap-2.5">
            <button
              type="button"
              onClick={onToggleUniform}
              className={`flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl border text-xs font-bold cursor-pointer transition-colors ${
                shop.wearingUniform
                  ? "bg-[#fff2f2] border-[#b8292f] text-[#8a1e22]"
                  : "bg-white border-[#d6cec0] text-[#1e2421] hover:bg-[#f2eee7]"
              }`}
            >
              <Shirt className="w-4 h-4" />
              {shop.wearingUniform ? "Pizzacı Kıyafeti: Açık" : "Pizzacı Kıyafeti Giy"}
            </button>

            <button
              type="button"
              onClick={onOpenPhone}
              className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-[#1e2a24] hover:bg-[#2a3b33] text-white text-xs font-bold cursor-pointer transition-colors"
            >
              <Smartphone className="w-4 h-4 text-[#f2c94c]" />
              Telefon · Büyüt (R)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
