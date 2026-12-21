import { useState } from "react";
import { Building2, Check, Pizza, Utensils, X } from "lucide-react";
import type { ShopType } from "../types";

interface FirmaKurModalProps {
  onFoundShop: (name: string, type: ShopType) => void;
  onClose: () => void;
}

export function FirmaKurModal({ onFoundShop, onClose }: FirmaKurModalProps) {
  const [name, setName] = useState("");
  const [shopType, setShopType] = useState<ShopType>("pizza");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = name.trim() || (shopType === "pizza" ? "Usta Pizza" : "Usta Burger");
    onFoundShop(cleaned.slice(0, 18), shopType);
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#1e2421]/60 p-3 sm:p-5">
      <div className="w-full max-w-md bg-[#faf8f4] border border-[#d6cfc2] rounded-2xl shadow-2xl overflow-hidden flex flex-col">
        <div className="flex items-center justify-between px-5 py-3.5 bg-[#b8292f] text-white">
          <div className="flex items-center gap-2.5">
            <Building2 className="w-5 h-5 text-[#f2c94c]" />
            <div>
              <h2 className="font-display text-lg font-bold leading-tight">Kendi Firmanı Kur</h2>
              <p className="text-xs text-white/85">Ücretsiz · Dükkân anında açılır & üniforma giyilir</p>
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

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="firm-name" className="block text-xs font-bold text-[#1e2421]">
              Firma Adı
            </label>
            <input
              id="firm-name"
              type="text"
              maxLength={18}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={shopType === "pizza" ? "Örn: Kral Pizza" : "Örn: Kral Burger"}
              className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#cfc8ba] text-sm font-semibold text-[#1e2421] focus:outline-none focus:border-[#b8292f]"
              autoFocus
            />
            <p className="text-[11px] text-[#666d68]">Bu isim 3D dükkânının tabelasında canlı olarak görünecek.</p>
          </div>

          <div className="space-y-1.5">
            <span className="block text-xs font-bold text-[#1e2421]">Dükkân Türü</span>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setShopType("pizza")}
                className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                  shopType === "pizza"
                    ? "bg-[#fff2f2] border-[#b8292f] text-[#7c191d]"
                    : "bg-white border-[#dfd8ca] text-[#454d48] hover:bg-[#f5f2eb]"
                }`}
              >
                <Pizza className="w-5 h-5 mb-1 text-[#b8292f]" />
                <div className="text-sm font-bold">Pizzacı</div>
                <div className="text-[11px] text-[#696f6b]">Taş fırın · 5 TL</div>
              </button>

              <button
                type="button"
                onClick={() => setShopType("burger")}
                className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                  shopType === "burger"
                    ? "bg-[#fff6ed] border-[#d35400] text-[#7a3100]"
                    : "bg-white border-[#dfd8ca] text-[#454d48] hover:bg-[#f5f2eb]"
                }`}
              >
                <Utensils className="w-5 h-5 mb-1 text-[#d35400]" />
                <div className="text-sm font-bold">Hamburgerci</div>
                <div className="text-[11px] text-[#696f6b]">Izgara burger · 5 TL</div>
              </button>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-[#eef4f1] border border-[#cde0d6] text-xs text-[#234d3a] leading-relaxed">
            Kurduğun anda önünde müşteriler sıraya girer. Hamur/köfte hazırla, fırında pişir, tezgâha koy ve her müşteriden <strong>5 TL</strong> kazan! Telefonunu <strong>R</strong> tuşuyla açıp sipariş alabilir ve sehpa/masa ekleyebilirsin.
          </div>

          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-[#b8292f] hover:bg-[#961f24] text-white text-sm font-bold cursor-pointer transition-colors"
          >
            <Check className="w-4 h-4" />
            Firmamı Kur ve Aç
          </button>
        </form>
      </div>
    </div>
  );
}
