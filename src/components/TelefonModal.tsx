import { useState } from "react";
import {
  Bell,
  CheckCircle2,
  MapPin,
  Package,
  RefreshCw,
  ShoppingCart,
  Smartphone,
  Wallet,
  X,
} from "lucide-react";
import {
  SHOP_FURNITURE,
  type PhoneNotification,
  type PhoneOrder,
  type PlayerShopState,
  type ShopFurnitureItem,
} from "../types";

interface TelefonModalProps {
  budgetTl: number;
  shop: PlayerShopState;
  orders: PhoneOrder[];
  notifications: PhoneNotification[];
  onAcceptOrder: (orderId: number) => void;
  onDeliverOrder: (orderId: number) => void;
  onRequestNewOrder: () => void;
  onBuyFurniture: (item: ShopFurnitureItem) => void;
  onMarkAllRead: () => void;
  onClose: () => void;
}

type PhoneTab = "notifications" | "orders" | "upgrade";

export function TelefonModal({
  budgetTl,
  shop,
  orders,
  notifications,
  onAcceptOrder,
  onDeliverOrder,
  onRequestNewOrder,
  onBuyFurniture,
  onMarkAllRead,
  onClose,
}: TelefonModalProps) {
  const [tab, setTab] = useState<PhoneTab>("notifications");
  const unreadCount = notifications.filter((n) => !n.read).length;
  const activeOrdersCount = orders.filter((o) => o.status !== "done").length;

  const handleOpenTab = (next: PhoneTab) => {
    setTab(next);
    if (next === "notifications") onMarkAllRead();
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#101614]/65 p-3 sm:p-5">
      <div className="w-full max-w-[360px] h-[min(640px,90vh)] rounded-[28px] border-[5px] border-[#1b2022] bg-[#f7f5f0] shadow-2xl overflow-hidden flex flex-col">
        {/* Phone Top Status Header */}
        <div className="bg-[#1b2022] text-white px-5 pt-2.5 pb-3 shrink-0">
          <div className="w-16 h-1.5 rounded-full bg-white/25 mx-auto mb-2" />
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Smartphone className="w-4 h-4 text-[#f2c94c]" />
              <span className="font-display text-sm font-bold">Telefonum</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white/10 text-[11px] font-mono-tabular text-[#8ee3b3]">
                <Wallet className="w-3 h-3" />
                {budgetTl} TL
              </span>
              <button
                type="button"
                onClick={onClose}
                aria-label="Telefonu kapat"
                className="p-1 rounded-lg text-white/80 hover:bg-white/15 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Phone Body */}
        <div className="flex-1 min-h-0 overflow-y-auto p-3.5 space-y-2.5">
          {tab === "notifications" && (
            <>
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wide text-[#5a635d]">
                  Bildirimler
                </h3>
                <button
                  type="button"
                  onClick={onMarkAllRead}
                  className="text-[11px] font-semibold text-[#0f6e6e] hover:underline cursor-pointer"
                >
                  Tümünü okundu say
                </button>
              </div>
              {notifications.length === 0 ? (
                <div className="p-6 text-center text-xs text-[#6f7671] bg-white rounded-xl border border-[#e3ddd0]">
                  Henüz yeni bildirim yok.
                </div>
              ) : (
                notifications.map((n) => (
                  <div
                    key={n.id}
                    className={`p-3 rounded-xl border transition-colors ${
                      n.read
                        ? "bg-white border-[#e4ded1]"
                        : "bg-[#fff8eb] border-[#e6b655]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-0.5">
                      <span className="text-xs font-bold text-[#1e2421] flex items-center gap-1.5">
                        {!n.read && <span className="w-2 h-2 rounded-full bg-[#b8292f] inline-block" />}
                        {n.title}
                      </span>
                      <span className="text-[10px] font-mono-tabular text-[#737a75]">
                        {n.timeLabel}
                      </span>
                    </div>
                    <p className="text-xs text-[#4f5751] leading-snug">{n.body}</p>
                  </div>
                ))
              )}
            </>
          )}

          {tab === "orders" && (
            <>
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wide text-[#5a635d]">
                  Yemeksepeti & Getir
                </h3>
                <button
                  type="button"
                  onClick={onRequestNewOrder}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#ebe6dc] hover:bg-[#ded7c9] text-[11px] font-bold text-[#1e2421] cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3" />
                  Yeni Sipariş
                </button>
              </div>
              {orders.length === 0 ? (
                <div className="p-6 text-center text-xs text-[#6f7671] bg-white rounded-xl border border-[#e3ddd0]">
                  Şu an bekleyen sipariş yok. Yukarıdan yeni sipariş iste!
                </div>
              ) : (
                orders.map((order) => {
                  const isYs = order.platform === "Yemeksepeti";
                  return (
                    <div
                      key={order.id}
                      className="p-3 rounded-xl bg-white border border-[#e0d9cb] space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className="px-2 py-0.5 rounded-md text-[10px] font-extrabold text-white"
                          style={{ backgroundColor: isYs ? "#fa0050" : "#5d3ebc" }}
                        >
                          {order.platform}
                        </span>
                        <span className="text-xs font-mono-tabular font-bold text-[#165c3a]">
                          +{order.rewardTl} TL
                        </span>
                      </div>

                      <div>
                        <div className="text-sm font-bold text-[#1e2421]">
                          {order.customerName}
                        </div>
                        <div className="text-xs text-[#4f5751]">
                          {order.qty}x {order.itemLabel}
                        </div>
                        <div className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-[#7a4b2a]">
                          <MapPin className="w-3 h-3" />
                          Adres: {order.city}
                        </div>
                      </div>

                      {order.status === "pending" && (
                        <button
                          type="button"
                          onClick={() => onAcceptOrder(order.id)}
                          className="w-full py-2 rounded-lg bg-[#1e2a24] hover:bg-[#2b3c34] text-white text-xs font-bold cursor-pointer transition-colors"
                        >
                          Siparişi Kabul Et
                        </button>
                      )}
                      {order.status === "delivering" && (
                        <button
                          type="button"
                          onClick={() => onDeliverOrder(order.id)}
                          className="w-full py-2 rounded-lg bg-[#165c3a] hover:bg-[#0f442a] text-white text-xs font-bold cursor-pointer transition-colors"
                        >
                          Kurye ile Teslim Et (+{order.rewardTl} TL)
                        </button>
                      )}
                      {order.status === "done" && (
                        <div className="inline-flex items-center gap-1 text-xs font-bold text-[#2c7a52]">
                          <CheckCircle2 className="w-4 h-4" />
                          Teslim edildi
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </>
          )}

          {tab === "upgrade" && (
            <>
              <div className="space-y-0.5">
                <h3 className="text-xs font-bold uppercase tracking-wide text-[#5a635d]">
                  Dükkân Büyüt & Eşya Al
                </h3>
                {!shop.founded && (
                  <p className="text-[11px] text-[#b8292f] font-semibold">
                    Önce haritadaki Firma Kurma Yerine gidip dükkânını aç!
                  </p>
                )}
              </div>

              {SHOP_FURNITURE.map((item) => {
                const owned = shop.ownedFurniture.includes(item.id);
                const canBuy = shop.founded && !owned && budgetTl >= item.priceTl;
                return (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-2.5 p-3 rounded-xl bg-white border border-[#e0d9cb]"
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      <span className="text-xl shrink-0">{item.emoji}</span>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[#1e2421]">{item.name}</div>
                        <div className="text-[11px] text-[#666d68] leading-snug">
                          {item.description}
                        </div>
                      </div>
                    </div>

                    {owned ? (
                      <span className="px-2.5 py-1.5 rounded-lg bg-[#e6f3ec] text-[#165c3a] text-[11px] font-bold whitespace-nowrap shrink-0">
                        Alındı ✓
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onBuyFurniture(item)}
                        disabled={!canBuy}
                        className={`px-2.5 py-2 rounded-lg text-[11px] font-bold whitespace-nowrap shrink-0 transition-colors ${
                          canBuy
                            ? "bg-[#b8292f] hover:bg-[#961f24] text-white cursor-pointer"
                            : "bg-[#ebe6dc] text-[#989e99] cursor-not-allowed"
                        }`}
                      >
                        {item.priceTl} TL
                      </button>
                    )}
                  </div>
                );
              })}
            </>
          )}
        </div>

        {/* Phone Bottom Navigation Tabs */}
        <div className="grid grid-cols-3 border-t border-[#ddd6c8] bg-white shrink-0">
          <button
            type="button"
            onClick={() => handleOpenTab("notifications")}
            className={`relative flex flex-col items-center justify-center py-2.5 gap-0.5 text-[11px] font-bold cursor-pointer ${
              tab === "notifications" ? "text-[#b8292f]" : "text-[#6c726d]"
            }`}
          >
            <Bell className="w-4 h-4" />
            <span>Bildirimler</span>
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-6 min-w-[16px] h-4 px-1 rounded-full bg-[#b8292f] text-white text-[9px] flex items-center justify-center">
                {unreadCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => handleOpenTab("orders")}
            className={`relative flex flex-col items-center justify-center py-2.5 gap-0.5 text-[11px] font-bold cursor-pointer ${
              tab === "orders" ? "text-[#fa0050]" : "text-[#6c726d]"
            }`}
          >
            <Package className="w-4 h-4" />
            <span>Siparişler</span>
            {activeOrdersCount > 0 && (
              <span className="absolute top-1.5 right-6 min-w-[16px] h-4 px-1 rounded-full bg-[#fa0050] text-white text-[9px] flex items-center justify-center">
                {activeOrdersCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => handleOpenTab("upgrade")}
            className={`flex flex-col items-center justify-center py-2.5 gap-0.5 text-[11px] font-bold cursor-pointer ${
              tab === "upgrade" ? "text-[#165c3a]" : "text-[#6c726d]"
            }`}
          >
            <ShoppingCart className="w-4 h-4" />
            <span>Dükkân Al</span>
          </button>
        </div>
      </div>
    </div>
  );
}
