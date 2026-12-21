import { useCallback, useEffect, useRef, useState } from "react";
import { Coffee, Gauge, Play, Store, Utensils, Wallet } from "lucide-react";
import { TopBar } from "./components/TopBar";
import { BottomControlDock } from "./components/BottomControlDock";
import { ControlsDrawer } from "./components/ControlsDrawer";
import { LayeredSvgStudio } from "./components/LayeredSvgStudio";
import { BarberModal } from "./components/BarberModal";
import { MarketModal } from "./components/MarketModal";
import { CafeModal } from "./components/CafeModal";
import { RestaurantModal } from "./components/RestaurantModal";
import { HaritaModal } from "./components/HaritaModal";
import { MiniMapWidget } from "./components/MiniMapWidget";
import { FirmaKurModal } from "./components/FirmaKurModal";
import { MyShopModal } from "./components/MyShopModal";
import { CompetitorShopModal } from "./components/CompetitorShopModal";
import { DealershipModal } from "./components/DealershipModal";
import { TelefonModal } from "./components/TelefonModal";
import { WelcomeModal } from "./components/WelcomeModal";
import { NeighborhoodGameEngine } from "./game/NeighborhoodGameEngine";
import { soundFx } from "./audio/soundFx";
import {
  DEFAULT_CHARACTER_PALETTE,
  INITIAL_PLAYER_SHOP,
  TURKISH_CUSTOMER_NAMES,
  TURKISH_ORDER_CITIES,
  type ActiveDialogue,
  type ActivePanel,
  type CameraPreset,
  type CharacterPalette,
  type CoffeeItem,
  type CompetitorMenuItem,
  type CompetitorShopId,
  type DealershipCarSpec,
  type HairStyleId,
  type HeartBurstEvent,
  type HitBurstEvent,
  type JoystickVector,
  type MapPlaceId,
  type MarketItem,
  type NpcScreenMarker,
  type PhoneNotification,
  type PhoneOrder,
  type PlayerShopState,
  type PlayerTelemetry,
  type PressedKeysState,
  type RestaurantItem,
  type ShopFurnitureItem,
  type ShopType,
  type ShowroomCarId,
} from "./types";

const INITIAL_TELEMETRY: PlayerTelemetry = {
  x: 0,
  y: 0,
  z: 7.4,
  facingAngle: Math.PI,
  speed: 0,
  speedKmh: 0,
  isRiding: false,
  canBoardBike: true,
  isSeatedAtTable: false,
  isSeatedOnBench: false,
  isPettingDoberman: false,
  isDrinkingCoffee: false,
  coffeeBoostSeconds: 0,
  kekoFollowMode: false,
  bikeX: 2.6,
  bikeZ: 4.6,
  facingLabel: "Kuzey",
  isMoving: false,
  isGrounded: true,
  isSprinting: false,
  metCount: 0,
  totalPeople: 14,
  nearbyNpcId: null,
  nearbyNpcName: null,
  nearbyZone: null,
  hunger: 86,
  budgetTl: 1000,
  hairStyle: "lowfade",
  nearbyFoodName: null,
  distanceWalked: 0,
  npcDots: [],
  shopFounded: false,
  shopName: "",
  shopType: "pizza",
  wearingUniform: false,
  ownedCars: [],
  activeCarId: null,
  isDrivingCar: false,
  canEnterOwnedCar: false,
  ownedCarX: 43.0,
  ownedCarZ: 20.8,
};

const INITIAL_KEYS: PressedKeysState = {
  up: false,
  down: false,
  left: false,
  right: false,
  sprint: false,
  jump: false,
};

function formatNowLabel(): string {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

function makeOrder(id: number, shopType: ShopType): PhoneOrder {
  const platform: "Yemeksepeti" | "Getir" = Math.random() > 0.45 ? "Yemeksepeti" : "Getir";
  const customerName = TURKISH_CUSTOMER_NAMES[id % TURKISH_CUSTOMER_NAMES.length];
  const city = TURKISH_ORDER_CITIES[(id * 3 + Math.floor(Math.random() * 5)) % TURKISH_ORDER_CITIES.length];
  const qty = 1 + (id % 3);
  const itemLabel = shopType === "burger" ? "Izgara Hamburger" : "Karışık Pizza";
  return {
    id,
    platform,
    customerName,
    city,
    itemLabel,
    qty,
    rewardTl: qty * 5 + 15,
    status: "pending",
  };
}

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<NeighborhoodGameEngine | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const nextOrderIdRef = useRef(3);
  const nextNotifIdRef = useRef(3);

  const [showWelcome, setShowWelcome] = useState(true);
  const showWelcomeRef = useRef(true);
  showWelcomeRef.current = showWelcome;
  const [isPaused, setIsPaused] = useState(false);
  const [activePanel, setActivePanel] = useState<ActivePanel>("game");
  const [activeCompetitorShop, setActiveCompetitorShop] = useState<CompetitorShopId>("dominos");
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>("follow");
  const [muted, setMuted] = useState(false);
  const [palette, setPalette] = useState<CharacterPalette>(DEFAULT_CHARACTER_PALETTE);
  const [telemetry, setTelemetry] = useState<PlayerTelemetry>(INITIAL_TELEMETRY);
  const [pressedKeys, setPressedKeys] = useState<PressedKeysState>(INITIAL_KEYS);
  const [npcMarkers, setNpcMarkers] = useState<NpcScreenMarker[]>([]);
  const [heartBursts, setHeartBursts] = useState<HeartBurstEvent[]>([]);
  const [hitBursts, setHitBursts] = useState<HitBurstEvent[]>([]);
  const [activeDialogue, setActiveDialogue] = useState<ActiveDialogue | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [webglLost, setWebglLost] = useState(false);

  const [shop, setShop] = useState<PlayerShopState>(INITIAL_PLAYER_SHOP);
  const [orders, setOrders] = useState<PhoneOrder[]>([
    {
      id: 1,
      platform: "Yemeksepeti",
      customerName: "Ali Abi",
      city: "Adana",
      itemLabel: "Karışık Pizza",
      qty: 2,
      rewardTl: 25,
      status: "pending",
    },
    {
      id: 2,
      platform: "Getir",
      customerName: "Zeynep Hanım",
      city: "Edirne",
      itemLabel: "Sucuklu Pizza",
      qty: 1,
      rewardTl: 20,
      status: "pending",
    },
  ]);
  const [notifications, setNotifications] = useState<PhoneNotification[]>([
    {
      id: 1,
      title: "Yemeksepeti Siparişi",
      body: "Ali Abi sipariş verdi: 2x Karışık Pizza · Adres: Adana",
      timeLabel: formatNowLabel(),
      read: false,
    },
    {
      id: 2,
      title: "Getir Bildirimi",
      body: "Zeynep Hanım sipariş verdi · Adres: Edirne. R tuşuyla telefonu aç!",
      timeLabel: formatNowLabel(),
      read: false,
    },
  ]);

  const unreadNotifications = notifications.filter((n) => !n.read).length;

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2800);
  }, []);

  const pushNotification = useCallback((title: string, body: string) => {
    const id = nextNotifIdRef.current++;
    setNotifications((prev) => [
      { id, title, body, timeLabel: formatNowLabel(), read: false },
      ...prev.slice(0, 14),
    ]);
  }, []);

  const handleHeartBurst = useCallback((event: HeartBurstEvent) => {
    setHeartBursts((prev) => [...prev.slice(-8), event]);
    window.setTimeout(() => {
      setHeartBursts((prev) => prev.filter((h) => h.id !== event.id));
    }, 1600);
  }, []);

  const handleHitBurst = useCallback((event: HitBurstEvent) => {
    setHitBursts((prev) => [...prev.slice(-6), event]);
    window.setTimeout(() => {
      setHitBursts((prev) => prev.filter((h) => h.id !== event.id));
    }, 760);
  }, []);

  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const engine = new NeighborhoodGameEngine(mount, DEFAULT_CHARACTER_PALETTE, {
      onTelemetry: (next) => setTelemetry(next),
      onKeysChange: (next) => setPressedKeys(next),
      onNpcMarkers: (markers) => setNpcMarkers(markers),
      onTalkNpc: (dialogue) => setActiveDialogue(dialogue),
      onOpenBarber: () => setActivePanel("barber"),
      onOpenMarket: () => setActivePanel("market"),
      onOpenCafe: () => setActivePanel("cafe"),
      onOpenRestaurant: () => setActivePanel("restaurant"),
      onOpenFirmSetup: () => setActivePanel("firm_setup"),
      onOpenMyShop: () => setActivePanel("my_shop"),
      onOpenCompetitorShop: (shopId) => {
        setActiveCompetitorShop(shopId);
        setActivePanel("competitor_shop");
      },
      onOpenDealership: () => setActivePanel("dealership"),
      onToggleMap: () => {
        if (showWelcomeRef.current) return;
        setActivePanel((prev) => (prev === "map" ? "game" : "map"));
      },
      onTogglePhone: () => {
        if (showWelcomeRef.current) return;
        setActivePanel((prev) => (prev === "phone" ? "game" : "phone"));
      },
      onHeartBurst: handleHeartBurst,
      onHitBurst: handleHitBurst,
      onToast: showToast,
      onContextLost: () => setWebglLost(true),
    });
    engineRef.current = engine;

    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      engine.dispose();
      engineRef.current = null;
    };
  }, [showToast, handleHeartBurst, handleHitBurst]);

  const isEffectivelyPlaying = activePanel === "game" && !showWelcome && !isPaused;

  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.setGameState(isEffectivelyPlaying ? "PLAYING" : "PAUSED");
  }, [isEffectivelyPlaying]);

  useEffect(() => {
    engineRef.current?.setTalkingNpcId(activeDialogue ? activeDialogue.id : null);
  }, [activeDialogue]);

  // Sync 3D ready pizza/burger count & glowing oven state whenever shop updates
  useEffect(() => {
    engineRef.current?.setShopReadyCount(shop.readyCount);
    engineRef.current?.setShopBaking(shop.bakingCount > 0);
  }, [shop.readyCount, shop.bakingCount]);

  // Live oven baking timer (2x faster with Ekstra Taş Fırın!) — pauses cleanly!
  useEffect(() => {
    if (!shop.founded || shop.bakingCount <= 0 || showWelcome || isPaused) return;
    const speedStep = shop.ownedFurniture.includes("ek_firin") ? 0.14 : 0.075;
    const timer = window.setInterval(() => {
      setShop((prev) => {
        if (prev.bakingCount <= 0) return prev;
        const nextProg = prev.bakingProgress + speedStep;
        if (nextProg >= 1) {
          const moved = prev.bakingCount;
          showToast(`${moved} adet ${prev.type === "pizza" ? "pizza" : "hamburger"} pişti, rafa kondu!`);
          return {
            ...prev,
            bakingCount: 0,
            bakingProgress: 0,
            readyCount: Math.min(6, prev.readyCount + moved),
          };
        }
        return { ...prev, bakingProgress: nextProg };
      });
    }, 200);
    return () => window.clearInterval(timer);
  }, [shop.founded, shop.bakingCount, shop.ownedFurniture, showWelcome, isPaused, showToast]);

  // Queuing customers automatically buy ready items (+5 TL each!) — pauses cleanly!
  useEffect(() => {
    if (!shop.founded || showWelcome || isPaused) return;
    const timer = window.setInterval(() => {
      setShop((prev) => {
        if (!prev.founded || prev.readyCount <= 0) return prev;
        engineRef.current?.adjustBudget(5);
        return {
          ...prev,
          readyCount: prev.readyCount - 1,
          servedCount: prev.servedCount + 1,
          earnedTl: prev.earnedTl + 5,
        };
      });
    }, 5200);
    return () => window.clearInterval(timer);
  }, [shop.founded, showWelcome, isPaused]);

  // Periodic incoming Turkish city Yemeksepeti / Getir notifications — pauses cleanly!
  useEffect(() => {
    if (showWelcome || isPaused) return;
    const timer = window.setInterval(() => {
      const order = makeOrder(nextOrderIdRef.current++, shop.type);
      setOrders((prev) => [order, ...prev.slice(0, 7)]);
      pushNotification(
        `${order.platform} Siparişi`,
        `${order.customerName} sipariş verdi: ${order.qty}x ${order.itemLabel} · Adres: ${order.city}`,
      );
      showToast(`📱 ${order.customerName} sipariş verdi (${order.city}) · R`);
    }, 28000);
    return () => window.clearInterval(timer);
  }, [shop.type, showWelcome, isPaused, pushNotification, showToast]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLElement) {
        const tag = e.target.tagName.toLowerCase();
        if (tag === "input" || tag === "textarea" || tag === "select") return;
      }
      if (showWelcome) return;
      const lower = e.key.toLowerCase();
      if ((lower === "p" || e.key === "Escape") && activePanel === "game") {
        setIsPaused((prev) => !prev);
        return;
      }
      if (lower === "h" && activePanel === "game" && !isPaused) {
        setDockCollapsed((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activePanel, showWelcome, isPaused]);

  const handleTogglePause = useCallback(() => {
    if (showWelcome) return;
    if (activePanel !== "game") {
      setActivePanel("game");
      setIsPaused(false);
      return;
    }
    setIsPaused((prev) => !prev);
  }, [showWelcome, activePanel]);

  const handleStartFromWelcome = useCallback(() => {
    setShowWelcome(false);
    setIsPaused(false);
    setActivePanel("game");
  }, []);

  const handleRestart = useCallback(() => {
    setActiveDialogue(null);
    setShowWelcome(false);
    setIsPaused(false);
    setActivePanel("game");
    engineRef.current?.resetGame();
  }, []);

  const handleCameraPreset = useCallback((preset: CameraPreset) => {
    setCameraPreset(preset);
    engineRef.current?.setCameraPreset(preset);
  }, []);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      soundFx.setMuted(next);
      return next;
    });
  }, []);

  const handleTogglePhone = useCallback(() => {
    setActivePanel((prev) => (prev === "phone" ? "game" : "phone"));
  }, []);

  const handleApplyPalette = useCallback((nextPalette: CharacterPalette) => {
    setPalette(nextPalette);
    engineRef.current?.applyCharacterPalette(nextPalette);
  }, []);

  const handleJoystickChange = useCallback((vec: JoystickVector) => {
    engineRef.current?.setJoystickVector(vec);
  }, []);

  const handleJump = useCallback(() => {
    engineRef.current?.triggerJump();
  }, []);

  const handleInteract = useCallback(() => {
    engineRef.current?.triggerInteract();
  }, []);

  const handleToggleMotorcycle = useCallback(() => {
    engineRef.current?.toggleMotorcycle(false);
  }, []);

  const handleToggleKekoFollow = useCallback(() => {
    engineRef.current?.toggleKekoFollow();
  }, []);

  const handlePetDoberman = useCallback(() => {
    engineRef.current?.petDoberman();
  }, []);

  const handlePunch = useCallback(() => {
    engineRef.current?.triggerPunch();
  }, []);

  const handleKick = useCallback(() => {
    engineRef.current?.triggerKick();
  }, []);

  const handleSelectHaircut = useCallback((style: HairStyleId, priceTl: number) => {
    engineRef.current?.buyHaircut(style, priceTl);
  }, []);

  const handleBuyFood = useCallback((item: MarketItem) => {
    engineRef.current?.buyFood(item.priceTl, item.restoreHunger);
  }, []);

  const handleBuyCoffee = useCallback((item: CoffeeItem) => {
    engineRef.current?.buyCoffee(item.priceTl, item.restoreHunger, item.boostSeconds, item.name);
    setActivePanel("game");
  }, []);

  const handleOrderMeal = useCallback((item: RestaurantItem) => {
    engineRef.current?.orderRestaurantMeal(item);
    setActivePanel("game");
  }, []);

  const handleBuyCompetitorItem = useCallback((item: CompetitorMenuItem, shopName: string) => {
    engineRef.current?.eatFood(item.priceTl, item.restoreHunger, `${shopName} ${item.name}`);
  }, []);

  const handleBuyShowroomCar = useCallback((car: DealershipCarSpec) => {
    engineRef.current?.buyShowroomCar(car);
  }, []);

  const handleSelectOwnedCar = useCallback((carId: ShowroomCarId) => {
    engineRef.current?.spawnOwnedCar(carId);
    setActivePanel("game");
  }, []);

  const handleStandUpRestaurant = useCallback(() => {
    engineRef.current?.standUp();
    setActivePanel("game");
  }, []);

  const handleGoToPlace = useCallback((placeId: MapPlaceId) => {
    engineRef.current?.teleportToPlace(placeId);
    setActivePanel("game");
  }, []);

  // --- Player's Custom Shop Handlers ---
  const handleFoundShop = useCallback(
    (name: string, type: ShopType) => {
      engineRef.current?.foundPlayerShop(name, type);
      setShop((prev) => ({
        ...prev,
        founded: true,
        name,
        type,
        wearingUniform: true,
      }));
      pushNotification(
        `${name} Açıldı!`,
        "Pizzacı kıyafetini giydin! Müşteriler kapıda bekliyor, her satış +5 TL.",
      );
      setActivePanel("my_shop");
    },
    [pushNotification],
  );

  const handlePrepRaw = useCallback(() => {
    setShop((prev) => ({ ...prev, rawCount: Math.min(12, prev.rawCount + 2) }));
    soundFx.playCollect(1);
  }, []);

  const handleStartBake = useCallback(() => {
    setShop((prev) => {
      if (prev.rawCount <= 0 || prev.readyCount + prev.bakingCount >= 6) return prev;
      return {
        ...prev,
        rawCount: prev.rawCount - 1,
        bakingCount: prev.bakingCount + 1,
        bakingProgress: Math.max(prev.bakingProgress, 0.05),
      };
    });
  }, []);

  const handleSellOne = useCallback(() => {
    setShop((prev) => {
      if (prev.readyCount <= 0) return prev;
      engineRef.current?.adjustBudget(5);
      showToast("Müşteriye satıldı! +5 TL");
      return {
        ...prev,
        readyCount: prev.readyCount - 1,
        servedCount: prev.servedCount + 1,
        earnedTl: prev.earnedTl + 5,
      };
    });
  }, [showToast]);

  const handleToggleUniform = useCallback(() => {
    setShop((prev) => {
      const nextWear = !prev.wearingUniform;
      engineRef.current?.setPlayerUniformMode(nextWear ? "pizzaci" : "default");
      showToast(nextWear ? "Pizzacı kıyafeti giyildi" : "Günlük kıyafete geçildi");
      return { ...prev, wearingUniform: nextWear };
    });
  }, [showToast]);

  // --- Smartphone Orders & Furniture Upgrades ---
  const handleAcceptOrder = useCallback(
    (orderId: number) => {
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status: "delivering" } : o)),
      );
      showToast("Sipariş kabul edildi! Kuryeye veriliyor...");
    },
    [showToast],
  );

  const handleDeliverOrder = useCallback(
    (orderId: number) => {
      const target = orders.find((o) => o.id === orderId);
      if (!target || target.status !== "delivering") return;
      engineRef.current?.adjustBudget(target.rewardTl);
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status: "done" } : o)),
      );
      pushNotification(
        "Teslimat Tamamlandı",
        `${target.customerName} (${target.city}) siparişini aldı! +${target.rewardTl} TL`,
      );
      showToast(`${target.city} siparişi teslim edildi! +${target.rewardTl} TL`);
    },
    [orders, pushNotification, showToast],
  );

  const handleRequestNewOrder = useCallback(() => {
    const order = makeOrder(nextOrderIdRef.current++, shop.type);
    setOrders((prev) => [order, ...prev.slice(0, 7)]);
    pushNotification(
      `${order.platform} Siparişi`,
      `${order.customerName} sipariş verdi: ${order.qty}x ${order.itemLabel} · Adres: ${order.city}`,
    );
    showToast(`Yeni sipariş: ${order.customerName} (${order.city})`);
  }, [shop.type, pushNotification, showToast]);

  const handleBuyFurniture = useCallback(
    (item: ShopFurnitureItem) => {
      if (!shop.founded || shop.ownedFurniture.includes(item.id)) return;
      const ok = engineRef.current?.adjustBudget(-item.priceTl);
      if (!ok) {
        showToast("Yetersiz bakiye!");
        return;
      }
      engineRef.current?.addShopFurniture(item.id);
      setShop((prev) => ({
        ...prev,
        ownedFurniture: [...prev.ownedFurniture, item.id],
      }));
      pushNotification("Dükkân Büyütüldü", `${item.name} dükkânına yerleştirildi!`);
      showToast(`${item.name} dükkânına eklendi!`);
    },
    [shop.founded, shop.ownedFurniture, pushNotification, showToast],
  );

  const handleMarkAllRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, []);

  const handleNextDialogueLine = useCallback(() => {
    setActiveDialogue((prev) => {
      if (!prev) return null;
      const totalLines = 1 + prev.details.length;
      if (prev.lineIndex + 1 >= totalLines) return null;
      return { ...prev, lineIndex: prev.lineIndex + 1 };
    });
  }, []);

  const activeDialogueText = activeDialogue
    ? activeDialogue.lineIndex === 0
      ? activeDialogue.greeting
      : activeDialogue.details[activeDialogue.lineIndex - 1]
    : "";

  const isLastDialogueLine = activeDialogue
    ? activeDialogue.lineIndex >= activeDialogue.details.length
    : true;

  const hungerStateLabel =
    telemetry.hunger >= 60 ? "Tok" : telemetry.hunger >= 25 ? "Acıkıyor" : "Aç";
  const hungerBarColor =
    telemetry.hunger >= 60
      ? "bg-[#2c7a52]"
      : telemetry.hunger >= 25
        ? "bg-[#c87a19]"
        : "bg-[#b53d38]";

  const zoneHint = telemetry.isSeatedAtTable
    ? "E: Menü · Yürü: Kalk"
    : telemetry.isSeatedOnBench
      ? "E / Yürü: Kalk"
      : telemetry.isDrivingCar
        ? "G: Arabadan İn"
        : telemetry.nearbyZone === "dealership"
          ? "E: Oto Galeri"
          : telemetry.nearbyZone === "owned_car"
            ? "G: Arabaya Bin"
            : telemetry.nearbyZone === "firm_plot"
              ? "E: Firma Kur"
              : telemetry.nearbyZone === "my_shop"
                ? "E: Dükkânım"
                : telemetry.nearbyZone === "dominos"
                  ? "E: Domino's"
                  : telemetry.nearbyZone === "burger"
                    ? "E: Burger Evi"
                    : telemetry.nearbyZone === "pizzaci"
                      ? "E: Pizzacı"
                      : telemetry.nearbyZone === "barber"
                        ? "E: Berber (10 TL)"
                        : telemetry.nearbyZone === "market"
                          ? "E: Market · Taze Ekmek"
                          : telemetry.nearbyZone === "cafe"
                            ? "E: Kafe"
                            : telemetry.nearbyZone === "restaurant"
                              ? "E: Otur ve Ye"
                              : telemetry.nearbyZone === "house"
                                ? "E: Evde Dinlen"
                                : telemetry.nearbyZone === "bench"
                                  ? "E: Banka Otur"
                                  : telemetry.nearbyZone === "doberman"
                                    ? "Tıkla / F: Sev"
                                    : telemetry.nearbyZone === "motorcycle"
                                      ? "G / Tıkla: Bin"
                                      : "R: Tel · Kaydır: Kamera";

  return (
    <div className="w-screen h-screen flex flex-col bg-[#f3f1ec] text-[#1e2421] overflow-hidden">
      <TopBar
        activePanel={activePanel}
        isPaused={isPaused}
        unreadNotifications={unreadNotifications}
        onSelectPanel={(panel) => {
          if (showWelcome) return;
          setIsPaused(false);
          setActivePanel(panel);
        }}
        onTogglePhone={() => {
          if (showWelcome) return;
          setIsPaused(false);
          handleTogglePhone();
        }}
        onTogglePause={handleTogglePause}
        onRestart={handleRestart}
      />

      <main className="relative flex-1 min-h-0 w-full overflow-hidden">
        <div ref={canvasMountRef} className="w-full h-full bg-[#cce0ec]" />

        {/* Projected Semantic Labels (Doberman & Motorcycle clickable!) */}
        {isEffectivelyPlaying && !activeDialogue && (
          <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
            {npcMarkers
              .filter((m) => m.visible)
              .map((m) =>
                m.isPet ? (
                  <button
                    key={m.id}
                    type="button"
                    onClick={handlePetDoberman}
                    className="pointer-events-auto absolute left-0 top-0 px-2 py-0.5 rounded-md border border-[#d92b2b] bg-[#161719]/92 text-white text-[10px] sm:text-[11px] font-semibold shadow-sm hover:bg-[#c92b2b] cursor-pointer whitespace-nowrap transition-colors"
                    style={{
                      transform: `translate(${m.screenX}px, ${m.screenY}px) translate(-50%, -100%)`,
                    }}
                  >
                    🐾 {m.name} {m.isNearby ? "· Sev ❤️" : ""}
                  </button>
                ) : m.role === "Arabam" ? (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => engineRef.current?.toggleOwnedCar(true)}
                    className="pointer-events-auto absolute left-0 top-0 px-2.5 py-0.5 rounded-md border border-[#1d4ed8] bg-[#1e3a8a]/95 hover:bg-[#1d4ed8] text-white text-[10px] sm:text-[11px] font-bold shadow-sm cursor-pointer whitespace-nowrap transition-colors"
                    style={{
                      transform: `translate(${m.screenX}px, ${m.screenY}px) translate(-50%, -100%)`,
                    }}
                  >
                    🚗 {m.name} · Bin (G)
                  </button>
                ) : m.role === "Araç" ? (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => engineRef.current?.toggleMotorcycle(true)}
                    className="pointer-events-auto absolute left-0 top-0 px-2.5 py-0.5 rounded-md border border-[#8c1d22] bg-[#b8292f]/95 hover:bg-[#961f24] text-white text-[10px] sm:text-[11px] font-bold shadow-sm cursor-pointer whitespace-nowrap transition-colors"
                    style={{
                      transform: `translate(${m.screenX}px, ${m.screenY}px) translate(-50%, -100%)`,
                    }}
                  >
                    🏍️ {m.name} · Bin (G)
                  </button>
                ) : (
                  <div
                    key={m.id}
                    className="absolute left-0 top-0 text-center whitespace-nowrap"
                    style={{
                      transform: `translate(${m.screenX}px, ${m.screenY}px) translate(-50%, -100%)`,
                    }}
                  >
                    <div
                      className={`px-2 py-0.5 rounded-md border text-[10px] sm:text-[11px] font-semibold shadow-sm ${
                        m.isNearby
                          ? "bg-[#0f6e6e] border-[#0b5555] text-white"
                          : m.isCrew
                            ? "bg-[#1a1b1e]/92 border-[#f2c94c] text-[#f2c94c]"
                            : m.isKeko
                              ? "bg-[#1e1e20]/90 border-[#d92b2b] text-white"
                              : "bg-[#f8f6f2]/92 border-[#cfc8ba] text-[#1e2421]"
                      }`}
                    >
                      {m.name}
                      {m.isCrew ? " · Ekibim" : ""}
                      {m.isNearby ? " · E" : ""}
                      {m.isKnockedDown ? " · 😵" : ""}
                    </div>
                    {typeof m.hp === "number" && typeof m.maxHp === "number" && m.hp < m.maxHp && !m.isKnockedDown && (
                      <div className="mt-0.5 mx-auto w-14 h-1.5 rounded-full bg-black/45 overflow-hidden">
                        <div
                          className="h-full bg-[#e63946] transition-[width] duration-150"
                          style={{ width: `${Math.max(4, (m.hp / m.maxHp) * 100)}%` }}
                        />
                      </div>
                    )}
                  </div>
                ),
              )}
          </div>
        )}

        {/* Floating ❤️ & Combat Pop Labels */}
        <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
          {heartBursts.map((h) => (
            <div
              key={h.id}
              className="absolute left-0 top-0 text-2xl sm:text-3xl animate-float-heart select-none"
              style={{ left: `${h.screenX}px`, top: `${h.screenY}px` }}
            >
              ❤️
            </div>
          ))}
          {hitBursts.map((h) => (
            <div
              key={h.id}
              className={`absolute left-0 top-0 font-display font-black text-xl sm:text-2xl animate-hit-pop select-none drop-shadow ${
                h.isKick ? "text-[#ff595e]" : "text-[#ffca3a]"
              }`}
              style={{
                left: `${h.screenX}px`,
                top: `${h.screenY}px`,
                textShadow: "0 2px 0 #1a1a1a",
              }}
            >
              {h.label}
            </div>
          ))}
        </div>

        {/* Mobile-Compact Top-Left Yemek Bar, Budget & Shop Status */}
        <div className="pointer-events-none fixed top-[52px] sm:top-[68px] left-2.5 sm:left-5 z-10 w-[184px] sm:w-[264px] px-2.5 sm:px-3.5 py-1.5 sm:py-2.5 rounded-xl bg-[#f8f6f2]/95 border border-[#d5cec0] shadow-sm space-y-1.5">
          <div className="flex items-center justify-between text-[10px] sm:text-xs font-mono-tabular text-[#1e2421]">
            <span className="inline-flex items-center gap-1 font-semibold">
              <Utensils className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#c87a19]" />
              Yemek · {hungerStateLabel}
            </span>
            <span className="font-semibold">%{telemetry.hunger}</span>
          </div>
          <div className="w-full h-2 sm:h-2.5 rounded-full bg-[#e3ddd2] overflow-hidden">
            <div
              className={`h-full rounded-full transition-[width] duration-200 ${hungerBarColor}`}
              style={{ width: `${Math.max(2, telemetry.hunger)}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-[10px] sm:text-xs font-mono-tabular text-[#1e2421]">
            <span className="inline-flex items-center gap-1 font-semibold text-[#165c3a]">
              <Wallet className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
              {telemetry.budgetTl} TL
            </span>
            <span className="text-[9px] sm:text-[11px] text-[#5a635d] truncate ml-1">{zoneHint}</span>
          </div>
          {shop.founded && (
            <div className="flex items-center justify-between text-[10px] font-mono-tabular text-[#b8292f] pt-1 border-t border-[#e5dfd3]">
              <span className="inline-flex items-center gap-1 font-bold truncate">
                <Store className="w-3 h-3 shrink-0" />
                {shop.name}
              </span>
              <span className="shrink-0">Hazır: {shop.readyCount}</span>
            </div>
          )}
          {telemetry.coffeeBoostSeconds > 0 && (
            <div className="flex items-center justify-between text-[10px] font-mono-tabular text-[#7a4b2a] pt-1 border-t border-[#e5dfd3]">
              <span className="inline-flex items-center gap-1 font-semibold">
                <Coffee className="w-3 h-3" /> Kahve Enerjisi
              </span>
              <span>{telemetry.coffeeBoostSeconds} sn</span>
            </div>
          )}
        </div>

        {/* Always-Clickable Live Mini-Map (Top-Right) */}
        {activePanel === "game" && !telemetry.isRiding && !telemetry.isDrivingCar && (
          <MiniMapWidget telemetry={telemetry} onOpenMap={() => setActivePanel("map")} />
        )}

        {/* Live Vehicle Speedometer when riding bike or driving owned car */}
        {(telemetry.isRiding || telemetry.isDrivingCar) && activePanel === "game" && (
          <div className="pointer-events-none fixed top-[52px] sm:top-[68px] right-2.5 sm:right-5 z-10 px-3 sm:px-4 py-2 sm:py-3 rounded-xl bg-[#1e2421]/92 border border-[#404844] text-white shadow-lg flex items-center gap-2 sm:gap-3">
            <Gauge className="w-5 h-5 sm:w-6 sm:h-6 text-[#f2c94c]" />
            <div>
              <div className="font-mono-tabular text-xl sm:text-2xl font-bold leading-none">
                {telemetry.speedKmh} <span className="text-[10px] sm:text-xs font-medium text-[#c5cac6]">km/s</span>
              </div>
              <div className="w-20 sm:w-28 h-1.5 mt-1 rounded-full bg-white/15 overflow-hidden">
                <div
                  className="h-full bg-[#f2c94c] transition-[width] duration-100"
                  style={{
                    width: `${Math.min(100, (telemetry.speedKmh / (telemetry.isDrivingCar ? 320 : 100)) * 100)}%`,
                  }}
                />
              </div>
            </div>
          </div>
        )}

        {/* Subtle Action Toast */}
        {toast && activePanel === "game" && (
          <div className="pointer-events-none fixed top-[54px] sm:top-[68px] left-1/2 -translate-x-1/2 z-20 max-w-[92vw] px-3.5 py-1.5 sm:py-2 rounded-lg bg-[#1e2a24]/92 text-white text-[11px] sm:text-xs font-semibold shadow-md border border-[#3a4a41] text-center">
            {toast}
          </div>
        )}

        {/* Active NPC / Keko Crew Conversation Card */}
        {activeDialogue && activePanel === "game" && (
          <div className="fixed bottom-32 sm:bottom-40 left-1/2 -translate-x-1/2 z-30 w-[min(560px,92vw)] bg-[#f9f7f2] border border-[#cfc8ba] rounded-xl shadow-2xl p-4 sm:p-5 space-y-3">
            <div className="flex items-baseline justify-between gap-4 border-b border-[#e5dfd3] pb-2">
              <div className="flex items-baseline gap-2">
                <h3 className="font-display text-base sm:text-lg font-bold text-[#1e2421]">
                  {activeDialogue.name}
                </h3>
                <span className="text-xs text-[#5a635d]">· {activeDialogue.role}</span>
              </div>
              <span className="text-xs font-mono-tabular text-[#7a807b]">
                {activeDialogue.lineIndex + 1}/{1 + activeDialogue.details.length}
              </span>
            </div>
            <p className="text-xs sm:text-sm leading-relaxed text-[#252b27]">{activeDialogueText}</p>
            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setActiveDialogue(null)}
                className="px-3.5 py-1.5 text-xs font-semibold text-[#5a635d] hover:text-[#1e2421] bg-[#ebe6dc] hover:bg-[#e1dbd0] rounded-lg cursor-pointer transition-colors"
              >
                Kapat
              </button>
              <button
                type="button"
                onClick={handleNextDialogueLine}
                className="px-4 py-1.5 text-xs font-semibold text-white bg-[#0f6e6e] hover:bg-[#0b5555] rounded-lg cursor-pointer transition-colors"
              >
                {isLastDialogueLine ? "Tamam" : "Devam Et"}
              </button>
            </div>
          </div>
        )}

        {/* Collapsible Mobile-Compact Bottom Control Dock */}
        <BottomControlDock
          collapsed={dockCollapsed}
          onToggleCollapse={() => setDockCollapsed((prev) => !prev)}
          keys={pressedKeys}
          telemetry={telemetry}
          cameraPreset={cameraPreset}
          muted={muted}
          unreadNotifications={unreadNotifications}
          onCameraPreset={handleCameraPreset}
          onToggleMute={handleToggleMute}
          onJoystickChange={handleJoystickChange}
          onJump={handleJump}
          onInteract={handleInteract}
          onToggleMotorcycle={handleToggleMotorcycle}
          onToggleKekoFollow={handleToggleKekoFollow}
          onPetDoberman={handlePetDoberman}
          onPunch={handlePunch}
          onKick={handleKick}
          onTogglePhone={handleTogglePhone}
        />

        {/* Paused Overlay with Prominent Green PLAY Button */}
        {isPaused && !showWelcome && activePanel === "game" && (
          <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#101613]/60 p-4">
            <div className="flex flex-col items-center gap-4 rounded-2xl bg-[#faf8f4] border-2 border-[#d4cbb9] shadow-2xl px-8 py-7 text-center">
              <div className="font-display text-xl sm:text-2xl font-extrabold text-[#1e2421]">
                Oyun Durduruldu
              </div>
              <button
                type="button"
                onClick={() => setIsPaused(false)}
                className="inline-flex items-center justify-center gap-3 px-10 py-4 rounded-2xl bg-[#16a34a] hover:bg-[#15803d] active:scale-[0.98] text-white font-display text-2xl font-black tracking-wide shadow-xl shadow-[#16a34a]/30 cursor-pointer transition-all"
              >
                <Play className="w-7 h-7 fill-white" />
                Play
              </button>
              <span className="text-xs text-[#5a635d]">
                Devam etmek için yeşil Play tuşuna bas (P)
              </span>
            </div>
          </div>
        )}

        {/* Welcome Career Screen on Entry */}
        {showWelcome && <WelcomeModal onStart={handleStartFromWelcome} />}

        {/* WebGL Fallback */}
        {webglLost && (
          <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#f3f1ec] p-6">
            <div className="max-w-md w-full bg-white border border-[#d9d3c7] rounded-xl p-6 text-center space-y-4">
              <h2 className="font-display text-lg font-bold">3D Görünüm Duraklatıldı</h2>
              <p className="text-sm text-[#5a635d]">
                Tarayıcının grafik bağlamı sıfırlandı. Sayfayı yenileyerek tekrar başlatabilirsiniz.
              </p>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="px-4 py-2 text-sm font-semibold text-white bg-[#0f6e6e] rounded-lg cursor-pointer"
              >
                Yenile
              </button>
            </div>
          </div>
        )}

        {activePanel === "map" && (
          <HaritaModal
            telemetry={telemetry}
            onGoToPlace={handleGoToPlace}
            onClose={() => setActivePanel("game")}
          />
        )}

        {activePanel === "firm_setup" && (
          <FirmaKurModal
            onFoundShop={handleFoundShop}
            onClose={() => setActivePanel("game")}
          />
        )}

        {activePanel === "my_shop" && (
          <MyShopModal
            shop={shop}
            budgetTl={telemetry.budgetTl}
            onPrepRaw={handlePrepRaw}
            onStartBake={handleStartBake}
            onSellOne={handleSellOne}
            onToggleUniform={handleToggleUniform}
            onOpenPhone={() => setActivePanel("phone")}
            onClose={() => setActivePanel("game")}
          />
        )}

        {activePanel === "competitor_shop" && (
          <CompetitorShopModal
            shopId={activeCompetitorShop}
            budgetTl={telemetry.budgetTl}
            hunger={telemetry.hunger}
            onBuyItem={handleBuyCompetitorItem}
            onClose={() => setActivePanel("game")}
          />
        )}

        {activePanel === "dealership" && (
          <DealershipModal
            budgetTl={telemetry.budgetTl}
            ownedCars={telemetry.ownedCars}
            activeCarId={telemetry.activeCarId}
            onBuyCar={handleBuyShowroomCar}
            onSelectActiveCar={handleSelectOwnedCar}
            onClose={() => setActivePanel("game")}
          />
        )}

        {activePanel === "phone" && (
          <TelefonModal
            budgetTl={telemetry.budgetTl}
            shop={shop}
            orders={orders}
            notifications={notifications}
            onAcceptOrder={handleAcceptOrder}
            onDeliverOrder={handleDeliverOrder}
            onRequestNewOrder={handleRequestNewOrder}
            onBuyFurniture={handleBuyFurniture}
            onMarkAllRead={handleMarkAllRead}
            onClose={() => setActivePanel("game")}
          />
        )}

        {activePanel === "barber" && (
          <BarberModal
            currentStyle={telemetry.hairStyle}
            budgetTl={telemetry.budgetTl}
            onSelectStyle={handleSelectHaircut}
            onClose={() => setActivePanel("game")}
          />
        )}

        {activePanel === "market" && (
          <MarketModal
            budgetTl={telemetry.budgetTl}
            hunger={telemetry.hunger}
            onBuyFood={handleBuyFood}
            onClose={() => setActivePanel("game")}
          />
        )}

        {activePanel === "cafe" && (
          <CafeModal
            budgetTl={telemetry.budgetTl}
            hunger={telemetry.hunger}
            onBuyCoffee={handleBuyCoffee}
            onClose={() => setActivePanel("game")}
          />
        )}

        {activePanel === "restaurant" && (
          <RestaurantModal
            budgetTl={telemetry.budgetTl}
            hunger={telemetry.hunger}
            onOrderMeal={handleOrderMeal}
            onStandUp={handleStandUpRestaurant}
            onClose={() => setActivePanel("game")}
          />
        )}

        {activePanel === "controls" && (
          <ControlsDrawer
            keys={pressedKeys}
            telemetry={telemetry}
            onClose={() => setActivePanel("game")}
          />
        )}

        {activePanel === "studio" && (
          <LayeredSvgStudio
            currentPalette={palette}
            onApplyPalette={handleApplyPalette}
            onClose={() => setActivePanel("game")}
          />
        )}
      </main>
    </div>
  );
}
