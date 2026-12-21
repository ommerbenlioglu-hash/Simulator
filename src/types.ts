export type GameState = "TITLE_MENU" | "PLAYING" | "PAUSED" | "ROUND_SUMMARY";

export type CameraPreset = "follow" | "closeup" | "overview";

export type ActivePanel =
  | "game"
  | "map"
  | "controls"
  | "studio"
  | "barber"
  | "market"
  | "cafe"
  | "restaurant"
  | "firm_setup"
  | "my_shop"
  | "phone"
  | "competitor_shop"
  | "dealership";

export type HairStyleId = "normal" | "amerikan" | "lowfade" | "hirt";

export type ShopType = "pizza" | "burger";
export type CompetitorShopId = "dominos" | "burger" | "pizzaci";
export type CharacterUniformMode = "default" | "pizzaci" | "police" | "courier";

export interface HairStyleOption {
  id: HairStyleId;
  name: string;
  priceTl: number;
  description: string;
}

export const HAIR_STYLES: HairStyleOption[] = [
  {
    id: "normal",
    name: "Normal",
    priceTl: 10,
    description: "Klasik, temiz ve doğal taranmış erkek saçı.",
  },
  {
    id: "amerikan",
    name: "Amerikan Tıraşı",
    priceTl: 10,
    description: "Yanlar kısa ve keskin, üstler hafif hacimli klasik kesim.",
  },
  {
    id: "lowfade",
    name: "Low Fade",
    priceTl: 10,
    description: "Ense ve şakaklarda yumuşak geçişli modern doku.",
  },
  {
    id: "hirt",
    name: "Hırt",
    priceTl: 10,
    description: "Üstü dik ve dağınık, yanlarda çizgili iddialı sokak stili.",
  },
];

export interface MarketItem {
  id: string;
  name: string;
  priceTl: number;
  restoreHunger: number;
  description: string;
}

export const MARKET_ITEMS: MarketItem[] = [
  {
    id: "taze_ekmek",
    name: "🥖 Taze Ekmek",
    priceTl: 10,
    restoreHunger: 28,
    description: "Fırından yeni çıkmış sıcacık, çıtır kabuklu taze bakkal ekmeği.",
  },
  {
    id: "sicak_pide",
    name: "🫓 Sıcak Pide",
    priceTl: 15,
    restoreHunger: 38,
    description: "Bol susamlı, yumuşacık taze mahalle pidesi.",
  },
  {
    id: "tas_firin",
    name: "🍞 Taş Fırın Ekmeği",
    priceTl: 18,
    restoreHunger: 44,
    description: "Köy usulü kızarmış, mis kokulu taş fırın ekmeği.",
  },
  {
    id: "simit_ayran",
    name: "Simit + Ayran",
    priceTl: 15,
    restoreHunger: 30,
    description: "Taze susamlı simit ve soğuk ayran.",
  },
  {
    id: "tost",
    name: "Kaşarlı Tost",
    priceTl: 25,
    restoreHunger: 45,
    description: "Sıcak, bol kaşarlı çıtır tost.",
  },
  {
    id: "doner",
    name: "Döner Dürüm",
    priceTl: 45,
    restoreHunger: 72,
    description: "Lavaşta sıcak et döner ve turşu.",
  },
  {
    id: "menu",
    name: "Izgara Menü",
    priceTl: 75,
    restoreHunger: 100,
    description: "Doyurucu köfte tabağı, pilav ve içecek.",
  },
];

export type ShowroomCarId = "tofas" | "bmw" | "mercedes" | "ferrari" | "bugatti";

export interface DealershipCarSpec {
  id: ShowroomCarId;
  name: string;
  brand: string;
  priceTl: number;
  topSpeedKmh: number;
  colorHex: string;
  accentHex?: string;
  plate: string;
  tagline: string;
}

export const DEALERSHIP_CARS: DealershipCarSpec[] = [
  {
    id: "tofas",
    name: "Tofaş Doğan SLX",
    brand: "TOFAŞ",
    priceTl: 50,
    topSpeedKmh: 120,
    colorHex: "#f4f2ec",
    plate: "34 SLX 50",
    tagline: "Mahalle efsanesi, tertemiz SLX!",
  },
  {
    id: "bmw",
    name: "BMW 320i M-Sport",
    brand: "BMW",
    priceTl: 250,
    topSpeedKmh: 200,
    colorHex: "#14488a",
    plate: "34 BMW 250",
    tagline: "Mavi metalik, Angel Eye LED farlı!",
  },
  {
    id: "mercedes",
    name: "Mercedes-AMG C200",
    brand: "MERCEDES",
    priceTl: 500,
    topSpeedKmh: 220,
    colorHex: "#191d23",
    plate: "34 MBZ 500",
    tagline: "Yıldızlı lüks sedan, AMG jantlı!",
  },
  {
    id: "ferrari",
    name: "Ferrari F8 Tributo",
    brand: "FERRARİ",
    priceTl: 1000,
    topSpeedKmh: 280,
    colorHex: "#d91620",
    plate: "34 FRR 1000",
    tagline: "Rosso Corsa süper spor efsanesi!",
  },
  {
    id: "bugatti",
    name: "Bugatti Chiron",
    brand: "BUGATTİ",
    priceTl: 1000,
    topSpeedKmh: 320,
    colorHex: "#0f46b8",
    accentHex: "#111418",
    plate: "34 BUG 1000",
    tagline: "Çift renkli hiper otomobil, 320 km/s!",
  },
];

export interface CoffeeItem {
  id: string;
  name: string;
  priceTl: number;
  restoreHunger: number;
  boostSeconds: number;
  description: string;
}

export const COFFEE_ITEMS: CoffeeItem[] = [
  {
    id: "cay",
    name: "Demli Çay",
    priceTl: 10,
    restoreHunger: 8,
    boostSeconds: 12,
    description: "İnce belli bardakta sıcak Rize çayı.",
  },
  {
    id: "turk_kahvesi",
    name: "Türk Kahvesi",
    priceTl: 20,
    restoreHunger: 14,
    boostSeconds: 20,
    description: "Orta şekerli, bol köpüklü geleneksel kahve ve lokum.",
  },
  {
    id: "espresso",
    name: "Espresso",
    priceTl: 25,
    restoreHunger: 10,
    boostSeconds: 25,
    description: "Yoğun kavrulmuş çekirdekten enerji veren shot.",
  },
  {
    id: "latte",
    name: "Latte",
    priceTl: 35,
    restoreHunger: 20,
    boostSeconds: 22,
    description: "Süt köpüklü yumuşak içimli büyük boy latte.",
  },
  {
    id: "soguk_kahve",
    name: "Buzlu Kahve",
    priceTl: 40,
    restoreHunger: 18,
    boostSeconds: 28,
    description: "Ferahlatıcı buzlu kahve ve karamel notaları.",
  },
];

export interface RestaurantItem {
  id: string;
  name: string;
  priceTl: number;
  restoreHunger: number;
  plateColor: string;
  description: string;
}

export const RESTAURANT_ITEMS: RestaurantItem[] = [
  {
    id: "mercimek",
    name: "Mercimek Çorbası",
    priceTl: 40,
    restoreHunger: 38,
    plateColor: "#d99b38",
    description: "Kıtır ekmek ve limon eşliğinde sıcak süzme mercimek.",
  },
  {
    id: "lahmacun",
    name: "Lahmacun Menü",
    priceTl: 75,
    restoreHunger: 62,
    plateColor: "#b84a32",
    description: "İki çıtır lahmacun, sumaklı soğan ve soğuk ayran.",
  },
  {
    id: "adana",
    name: "Adana Kebap",
    priceTl: 110,
    restoreHunger: 88,
    plateColor: "#8f3224",
    description: "Zırh kıymasından közlenmiş biber, domates ve bulgur pilavı.",
  },
  {
    id: "iskender",
    name: "İskender Kebap",
    priceTl: 130,
    restoreHunger: 100,
    plateColor: "#c23b2b",
    description: "Tereyağlı sıcak sos, pide, döner ve yoğurt.",
  },
  {
    id: "kunefe",
    name: "Künefe & Çay",
    priceTl: 65,
    restoreHunger: 50,
    plateColor: "#d49b27",
    description: "Antep fıstıklı, sıcak uzayan künefe ve çay.",
  },
];

export interface ShopFurnitureItem {
  id: string;
  name: string;
  priceTl: number;
  description: string;
  emoji: string;
}

export const SHOP_FURNITURE: ShopFurnitureItem[] = [
  {
    id: "sehpa",
    name: "Ahşap Sehpa",
    priceTl: 100,
    description: "Dükkân önüne şık ahşap servis sehpası ekler.",
    emoji: "🪑",
  },
  {
    id: "masa_sandalye",
    name: "Masa & Sandalye",
    priceTl: 100,
    description: "Müşterilerin oturup pizza/hamburger yiyeceği 2 kişilik masa takımı.",
    emoji: "🍽️",
  },
  {
    id: "ek_firin",
    name: "Ekstra Taş Fırın",
    priceTl: 200,
    description: "Pişirme hızını 2 katına çıkaran ikinci profesyonel fırın.",
    emoji: "🔥",
  },
  {
    id: "bitki",
    name: "Süs Bitkileri",
    priceTl: 75,
    description: "Girişe ferah saksı ağaçları ve çiçekler koyar.",
    emoji: "🌿",
  },
  {
    id: "teras",
    name: "Genişletilmiş Teras",
    priceTl: 250,
    description: "Dükkânın önünü büyütür, ekstra masa ve tente ekler.",
    emoji: "🏠",
  },
];

export interface CompetitorMenuItem {
  id: string;
  name: string;
  priceTl: number;
  restoreHunger: number;
  description: string;
}

export interface CompetitorShopSpec {
  id: CompetitorShopId;
  name: string;
  subtitle: string;
  accentHex: string;
  description: string;
  menu: CompetitorMenuItem[];
}

export const COMPETITOR_SHOPS: Record<CompetitorShopId, CompetitorShopSpec> = {
  dominos: {
    id: "dominos",
    name: "Domino's Pizza",
    subtitle: "30 Dakikada Kapıda",
    accentHex: "#006491",
    description: "İçeride fırından yeni çıkmış karışık ve sucuksever pizzalar tezgâhta dizili.",
    menu: [
      { id: "dom_karisik", name: "Bol Malzemos", priceTl: 45, restoreHunger: 62, description: "Sucuk, sosis, zeytin, mantar ve bol mozzarella." },
      { id: "dom_sucuk", name: "Sucuksever", priceTl: 40, restoreHunger: 55, description: "Çıtır hamur üzerinde kasap sucuk ve kaşar." },
      { id: "dom_sarimsak", name: "Sarımsaklı Ekmek", priceTl: 25, restoreHunger: 30, description: "Tereyağlı sıcak kenar ekmekler." },
    ],
  },
  burger: {
    id: "burger",
    name: "Burger Evi",
    subtitle: "Ateş Üstünde Lezzet",
    accentHex: "#d35400",
    description: "Izgarada cızırdayan köfteler, erimiş cheddar ve çıtır patates kızartması.",
    menu: [
      { id: "brg_classic", name: "Klasik Cheeseburger", priceTl: 50, restoreHunger: 65, description: "Dana köfte, cheddar, marul ve özel sos." },
      { id: "brg_double", name: "Double Steak Burger", priceTl: 75, restoreHunger: 90, description: "Çift katlı et köfte ve karamelize soğan." },
      { id: "brg_patates", name: "Büyük Patates", priceTl: 20, restoreHunger: 28, description: "Baharatlı sıcak patates kızartması." },
    ],
  },
  pizzaci: {
    id: "pizzaci",
    name: "Napoliten Pizza",
    subtitle: "Odun Ateşinde",
    accentHex: "#1e7a46",
    description: "Taş fırında pişen İtalyan usulü ince hamurlu taze pizzalar.",
    menu: [
      { id: "nap_marg", name: "Margarita", priceTl: 35, restoreHunger: 48, description: "Domates sos, taze mozzarella ve fesleğen." },
      { id: "nap_dort", name: "Dört Peynirli", priceTl: 55, restoreHunger: 70, description: "Gorgonzola, parmesan, kaşar ve beyaz peynir." },
      { id: "nap_ton", name: "Ton Balıklı Pizza", priceTl: 50, restoreHunger: 64, description: "Mısır, kırmızı soğan ve taze ton balığı." },
    ],
  },
};

export interface PhoneOrder {
  id: number;
  platform: "Yemeksepeti" | "Getir";
  customerName: string;
  city: string;
  itemLabel: string;
  qty: number;
  rewardTl: number;
  status: "pending" | "delivering" | "done";
}

export interface PhoneNotification {
  id: number;
  title: string;
  body: string;
  timeLabel: string;
  read: boolean;
}

export interface PlayerShopState {
  founded: boolean;
  name: string;
  type: ShopType;
  rawCount: number;
  bakingCount: number;
  bakingProgress: number; // 0..1
  readyCount: number;
  servedCount: number;
  earnedTl: number;
  ownedFurniture: string[];
  wearingUniform: boolean;
}

export const INITIAL_PLAYER_SHOP: PlayerShopState = {
  founded: false,
  name: "",
  type: "pizza",
  rawCount: 3,
  bakingCount: 0,
  bakingProgress: 0,
  readyCount: 2,
  servedCount: 0,
  earnedTl: 0,
  ownedFurniture: [],
  wearingUniform: false,
};

export const TURKISH_ORDER_CITIES = [
  "İstanbul",
  "Adana",
  "Konya",
  "Edirne",
  "İzmir",
  "Ankara",
  "Bursa",
  "Antalya",
  "Trabzon",
  "Gaziantep",
  "Eskişehir",
  "Samsun",
];

export const TURKISH_CUSTOMER_NAMES = [
  "Ali Abi",
  "Mehmet Usta",
  "Zeynep Hanım",
  "Ayşe Teyze",
  "Emre",
  "Burak Reis",
  "Hasan Abi",
  "Elif",
  "Kadir",
  "Fatma Abla",
];

export type MapPlaceId =
  | "west_hood"
  | "burger_shop"
  | "house"
  | "barber"
  | "market"
  | "cafe"
  | "restaurant"
  | "dominos_shop"
  | "pizzaci_shop"
  | "east_hood"
  | "firm_plot"
  | "forest"
  | "motorcycle"
  | "mega_hood"
  | "mega_pitch"
  | "mega_park"
  | "dealership";

export interface MapPlaceSpec {
  id: MapPlaceId;
  name: string;
  shortLabel: string;
  category: string;
  description: string;
  x: number;
  z: number;
  spawnX: number;
  spawnZ: number;
  spawnFacing: number;
  color: string;
}

export const MAP_PLACES: MapPlaceSpec[] = [
  {
    id: "west_hood",
    name: "Batı Keko Mahallesi",
    shortLabel: "BATI MAH.",
    category: "Mahalle",
    description: "Renkli apartmanlar, yeni evler, basket sahası ve keko ekibinin bankları.",
    x: -56.0,
    z: -9.5,
    spawnX: -54.0,
    spawnZ: -3.0,
    spawnFacing: Math.PI,
    color: "#3f3856",
  },
  {
    id: "burger_shop",
    name: "Burger Evi",
    shortLabel: "BURGER",
    category: "Restoran",
    description: "İçeri girip ızgara hamburgerleri ve patatesleri incele, sipariş ver.",
    x: -36.0,
    z: -8.8,
    spawnX: -36.0,
    spawnZ: -3.0,
    spawnFacing: Math.PI,
    color: "#d35400",
  },
  {
    id: "house",
    name: "Evim",
    shortLabel: "EVİM",
    category: "Konut",
    description: "İki katlı balkonlu evin. Verandada dinlenip ücretsiz kahve iç.",
    x: -23.5,
    z: -9.5,
    spawnX: -23.5,
    spawnZ: -3.2,
    spawnFacing: Math.PI,
    color: "#b4603e",
  },
  {
    id: "barber",
    name: "Berber (Kemal Usta)",
    shortLabel: "BERBER",
    category: "Dükkân",
    description: "İçeri girip 10 TL’ye Normal, Amerikan Tıraşı, Low Fade veya Hırt yaptır.",
    x: -12.5,
    z: -8.6,
    spawnX: -12.5,
    spawnZ: -3.2,
    spawnFacing: Math.PI,
    color: "#1c4a75",
  },
  {
    id: "market",
    name: "Market",
    shortLabel: "MARKET",
    category: "Alışveriş",
    description: "Taze simit, ayran, tost ve dürüm alarak yemek barını doldur.",
    x: -1.5,
    z: -8.6,
    spawnX: -1.5,
    spawnZ: -3.2,
    spawnFacing: Math.PI,
    color: "#1d6b45",
  },
  {
    id: "cafe",
    name: "Mahalle Kafe",
    shortLabel: "KAFE",
    category: "Kahve",
    description: "Türk kahvesi, latte veya buzlu kahve içip yürüme hızını güçlendir.",
    x: 9.5,
    z: -8.6,
    spawnX: 9.5,
    spawnZ: -3.2,
    spawnFacing: Math.PI,
    color: "#7a4b2a",
  },
  {
    id: "restaurant",
    name: "Lezzet Restoran",
    shortLabel: "RESTORAN",
    category: "Yemek",
    description: "İçeri geçip masaya oturarak çorba, kebap, İskender ve künefe ye.",
    x: 22.0,
    z: -8.8,
    spawnX: 22.0,
    spawnZ: -3.2,
    spawnFacing: Math.PI,
    color: "#9e2d2d",
  },
  {
    id: "dominos_shop",
    name: "Domino's Pizza",
    shortLabel: "DOMİNO'S",
    category: "Pizzacı",
    description: "İçeri girip fırındaki pizzalara ve kutulara bak, sıcak pizza al.",
    x: 34.5,
    z: -8.8,
    spawnX: 34.5,
    spawnZ: -3.0,
    spawnFacing: Math.PI,
    color: "#006491",
  },
  {
    id: "pizzaci_shop",
    name: "Napoliten Pizza",
    shortLabel: "PİZZACI",
    category: "Pizzacı",
    description: "Odun ateşinde ince hamur pizzalar. İçeride tezgâha göz atabilirsin.",
    x: 59.0,
    z: -8.8,
    spawnX: 59.0,
    spawnZ: -3.0,
    spawnFacing: Math.PI,
    color: "#1e7a46",
  },
  {
    id: "east_hood",
    name: "Doğu Çarşı & Meydan",
    shortLabel: "DOĞU MAH.",
    category: "Mahalle",
    description: "Sekizgen mermer süs havuzlu geniş meydan ve yeni konutlar.",
    x: 47.0,
    z: 13.0,
    spawnX: 47.0,
    spawnZ: 8.0,
    spawnFacing: 0,
    color: "#2b5e66",
  },
  {
    id: "firm_plot",
    name: "Firma Kurma Yeri / Dükkânım",
    shortLabel: "FİRMA KUR",
    category: "İşletme",
    description: "Kendi pizzacını veya hamburgercini kur, pizza pişir, 5 TL’ye sat ve büyüt!",
    x: 19.5,
    z: 12.2,
    spawnX: 19.5,
    spawnZ: 8.4,
    spawnFacing: 0,
    color: "#b8292f",
  },
  {
    id: "forest",
    name: "Büyük Orman ve Banklar",
    shortLabel: "ORMAN",
    category: "Doğa",
    description: "Çam ve meşe ağaçlarının arasında yeni banklara oturup dinlen.",
    x: 0,
    z: 27.0,
    spawnX: -0.5,
    spawnZ: 18.0,
    spawnFacing: 0,
    color: "#2f6b3e",
  },
  {
    id: "motorcycle",
    name: "Motorum",
    shortLabel: "MOTOR",
    category: "Araç",
    description: "Kırmızı jantlı spor motorun. G tuşuna basıp 100 km/s sür.",
    x: 2.6,
    z: 4.5,
    spawnX: 2.6,
    spawnZ: 6.2,
    spawnFacing: Math.PI,
    color: "#b8292f",
  },
  {
    id: "mega_hood",
    name: "Büyük Mahalle · Meydan",
    shortLabel: "BÜYÜK MAH.",
    category: "Kocaman",
    description: "18 apartmanlı, eczane, fırın, kıraathane, oto tamir ve dev süs havuzlu yeni büyük mahalle!",
    x: 0,
    z: 75.0,
    spawnX: 0,
    spawnZ: 62.0,
    spawnFacing: 0,
    color: "#1e3a34",
  },
  {
    id: "mega_pitch",
    name: "Halı Saha",
    shortLabel: "HALI SAHA",
    category: "Spor",
    description: "Büyük Mahalle içindeki aydınlatmalı çim halı saha.",
    x: -35.0,
    z: 78.5,
    spawnX: -24.0,
    spawnZ: 74.0,
    spawnFacing: -Math.PI / 2,
    color: "#3b8c48",
  },
  {
    id: "mega_park",
    name: "Çocuk Parkı & Çay Evi",
    shortLabel: "PARK",
    category: "Park",
    description: "Kaydıraklı çocuk parkı, banklar ve Kıraathane karşısı dinlenme alanı.",
    x: 35.0,
    z: 78.5,
    spawnX: 24.5,
    spawnZ: 74.0,
    spawnFacing: Math.PI / 2,
    color: "#c47d2a",
  },
  {
    id: "dealership",
    name: "Oto Galeri · Lüks Araçlar",
    shortLabel: "OTO GALERİ",
    category: "Galeri",
    description: "Tofaş (50 TL), BMW (250 TL), Mercedes (500 TL), Ferrari (1000 TL), Bugatti (1000 TL)! Satın alıp sür.",
    x: 43.0,
    z: 31.5,
    spawnX: 43.0,
    spawnZ: 21.8,
    spawnFacing: 0,
    color: "#1b2838",
  },
];

export interface CharacterPalette {
  tunic: string;
  scarf: string;
  hair: string;
  satchel: string;
  trousers: string;
  skin: string;
}

export interface JoystickVector {
  x: number;
  y: number;
  magnitude: number;
}

export type NearbyZone =
  | "barber"
  | "market"
  | "cafe"
  | "restaurant"
  | "house"
  | "bench"
  | "doberman"
  | "motorcycle"
  | "firm_plot"
  | "my_shop"
  | "dominos"
  | "burger"
  | "pizzaci"
  | "dealership"
  | "owned_car"
  | null;

export interface MinimapNpcDot {
  x: number;
  z: number;
  isKeko?: boolean;
  isCrew?: boolean;
  roleKind?: "police" | "courier" | "customer";
}

export interface HeartBurstEvent {
  id: number;
  screenX: number;
  screenY: number;
}

export interface HitBurstEvent {
  id: number;
  screenX: number;
  screenY: number;
  label: string;
  isKick?: boolean;
}

export interface PlayerTelemetry {
  x: number;
  y: number;
  z: number;
  facingAngle: number;
  speed: number;
  speedKmh: number;
  isRiding: boolean;
  canBoardBike: boolean;
  isSeatedAtTable: boolean;
  isSeatedOnBench: boolean;
  isPettingDoberman: boolean;
  isDrinkingCoffee: boolean;
  coffeeBoostSeconds: number;
  kekoFollowMode: boolean;
  bikeX: number;
  bikeZ: number;
  facingLabel: string;
  isMoving: boolean;
  isGrounded: boolean;
  isSprinting: boolean;
  metCount: number;
  totalPeople: number;
  nearbyNpcId: string | null;
  nearbyNpcName: string | null;
  nearbyZone: NearbyZone;
  hunger: number;
  budgetTl: number;
  hairStyle: HairStyleId;
  nearbyFoodName: string | null;
  distanceWalked: number;
  npcDots: MinimapNpcDot[];
  shopFounded: boolean;
  shopName: string;
  shopType: ShopType;
  wearingUniform: boolean;
  ownedCars: ShowroomCarId[];
  activeCarId: ShowroomCarId | null;
  isDrivingCar: boolean;
  canEnterOwnedCar: boolean;
  ownedCarX: number;
  ownedCarZ: number;
}

export interface NpcScreenMarker {
  id: string;
  name: string;
  role: string;
  screenX: number;
  screenY: number;
  isNearby: boolean;
  isKeko?: boolean;
  isCrew?: boolean;
  isPet?: boolean;
  hp?: number;
  maxHp?: number;
  isKnockedDown?: boolean;
  met: boolean;
  visible: boolean;
}

export interface ActiveDialogue {
  id: string;
  name: string;
  role: string;
  greeting: string;
  details: string[];
  lineIndex: number;
}

export interface PressedKeysState {
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
  sprint: boolean;
  jump: boolean;
}

export interface SvgLayerInfo {
  id: string;
  index: number;
  label: string;
  visible: boolean;
  fill: string;
  stroke: string;
}

export interface SvgTextInfo {
  index: number;
  text: string;
  fill: string;
}

export const DEFAULT_CHARACTER_PALETTE: CharacterPalette = {
  tunic: "#165c66",
  scarf: "#c87a19",
  hair: "#2c1e16",
  satchel: "#6b4226",
  trousers: "#2d353c",
  skin: "#e8b48e",
};
