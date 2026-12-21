import * as THREE from "three";
import { buildHumanCharacter, type HumanCharacterRig } from "./buildHumanCharacter";
import { getTerrainHeight } from "./terrainMath";
import type { CharacterPalette, HairStyleId } from "../types";

export interface ForestPersonSpec {
  id: string;
  name: string;
  role: string;
  isKeko?: boolean;
  isCrew?: boolean;
  crewSlot?: number;
  startsSeated?: boolean;
  seatFacing?: number;
  build: "muscular" | "broad" | "regular" | "slim";
  hairStyle: HairStyleId;
  hasBeard?: boolean;
  hasSunglasses?: boolean;
  hasChain?: boolean;
  hasTracksuitStripes?: boolean;
  hasCrossbodyBag?: boolean;
  hasBucketHat?: boolean;
  roleKind?: "police" | "courier" | "customer";
  uniformMode?: "default" | "pizzaci" | "police" | "courier";
  courierColor?: number;
  palette: CharacterPalette;
  scale: number;
  waypoints: Array<[number, number]>;
  walkSpeed: number;
  greeting: string;
  details: string[];
}

export interface ForestNpcRuntime {
  spec: ForestPersonSpec;
  rig: HumanCharacterRig;
  x: number;
  z: number;
  facingAngle: number;
  waypointIndex: number;
  pauseTimer: number;
  met: boolean;
  hp: number;
  maxHp: number;
  isKnockedDown: boolean;
  receiveHit: (damage: number, pushX: number, pushZ: number) => { knockedDown: boolean; hp: number };
  update: (
    dt: number,
    elapsed: number,
    playerX: number,
    playerZ: number,
    playerFacing: number,
    isTalkingToThis: boolean,
    kekoFollowMode: boolean,
  ) => void;
  dispose: () => void;
}

export const FOREST_PEOPLE_SPECS: ForestPersonSpec[] = [
  // --- BENİM KEKO EKİBİM (Seated & chilling together in the neighborhood by default — NEVER follow unless toggled!) ---
  {
    id: "keko_sercan",
    name: "Sercan",
    role: "Ekibim · Keko",
    isKeko: true,
    isCrew: true,
    crewSlot: 0,
    startsSeated: true,
    seatFacing: 0,
    build: "muscular",
    hairStyle: "hirt",
    hasSunglasses: true,
    hasChain: true,
    hasTracksuitStripes: true,
    hasCrossbodyBag: true,
    hasBucketHat: true,
    palette: {
      tunic: "#17181b",
      scarf: "#d92b2b",
      hair: "#1a1410",
      satchel: "#111111",
      trousers: "#17181b",
      skin: "#dda67f",
    },
    scale: 1.06,
    waypoints: [[-3.8, 7.9]], // Seated on the left side of the park bench in Merkez Mahalle!
    walkSpeed: 4.5,
    greeting: "Abi biz burada bankta oturup mahalleyi izliyoruz, kafana göre takıl!",
    details: [
      "İstersen K tuşuna basıp bizi çağırabilirsin, yoksa burada otururuz.",
      "Yumruk (J) veya Tekme (L) ile istediğin kişiyle şakalaşabilirsin!",
    ],
  },
  {
    id: "keko_firat",
    name: "Fırat",
    role: "Ekibim · Keko",
    isKeko: true,
    isCrew: true,
    crewSlot: 1,
    startsSeated: true,
    seatFacing: 0,
    build: "muscular",
    hairStyle: "hirt",
    hasSunglasses: true,
    hasChain: true,
    hasTracksuitStripes: true,
    palette: {
      tunic: "#7b1e32",
      scarf: "#f2f0ec",
      hair: "#1f1814",
      satchel: "#222222",
      trousers: "#1e2024",
      skin: "#e3af89",
    },
    scale: 1.04,
    waypoints: [[-5.0, 7.9]], // Seated next to Sercan in Merkez Mahalle!
    walkSpeed: 4.5,
    greeting: "Eyvallah abi, çayımız kahvemiz hazır. Biz mahallede takılıyoruz!",
    details: [
      "Caddeden taksiler ve arabalar geçiyor, dikkatli sür!",
      "Doberman’a tıklayınca oturup seviliyor, çok tatlı.",
    ],
  },
  {
    id: "keko_cem",
    name: "Cem",
    role: "Ekibim · Keko",
    isKeko: true,
    isCrew: true,
    crewSlot: 2,
    startsSeated: true,
    seatFacing: 0,
    build: "regular",
    hairStyle: "lowfade",
    hasSunglasses: true,
    hasTracksuitStripes: true,
    hasCrossbodyBag: true,
    palette: {
      tunic: "#182848",
      scarf: "#f2c94c",
      hair: "#241913",
      satchel: "#1e1e1e",
      trousers: "#182848",
      skin: "#e6b892",
    },
    scale: 1.05,
    waypoints: [[-53.3, 9.6]], // Seated in expanded Batı Keko Mahallesi!
    walkSpeed: 4.5,
    greeting: "Batı Mahallesinde oturup basketbol sahasını gözlüyoruz abi.",
    details: [
      "Haritadan Batı Keko Mahallesine tek tıkla gelip bizimle oturabilirsin.",
      "Ekibimiz hep mahallede hazır!",
    ],
  },
  {
    id: "keko_emir",
    name: "Emir",
    role: "Ekibim · Keko",
    isKeko: true,
    isCrew: true,
    crewSlot: 3,
    startsSeated: true,
    seatFacing: 0,
    build: "muscular",
    hairStyle: "amerikan",
    hasSunglasses: true,
    hasChain: true,
    hasTracksuitStripes: true,
    palette: {
      tunic: "#1c382a",
      scarf: "#f2c94c",
      hair: "#1a1410",
      satchel: "#1e1e1e",
      trousers: "#1b1d1e",
      skin: "#e2ab86",
    },
    scale: 1.06,
    waypoints: [[-54.6, 9.6]], // Seated next to Cem in Batı Keko Mahallesi!
    walkSpeed: 4.5,
    greeting: "Reis motor fena yakıyor, sen gez biz burada oturuyoruz!",
    details: [
      "Berbere gidip yeni tıraş yakışır valla.",
      "R tuşuyla telefonunu açıp Yemeksepeti/Getir siparişlerine bak!",
    ],
  },
  // --- Diverse Strolling Residents across ALL 3 Neighborhoods ---
  {
    id: "burak",
    name: "Burak",
    role: "Sporcu",
    build: "muscular",
    hairStyle: "amerikan",
    hasBeard: true,
    palette: {
      tunic: "#1c2833",
      scarf: "#c93b32",
      hair: "#241913",
      satchel: "#333333",
      trousers: "#474f56",
      skin: "#e3af89",
    },
    scale: 1.08,
    waypoints: [
      [-15.5, 7.8],
      [-9.5, 8.2],
      [-12.2, 11.4],
    ],
    walkSpeed: 2.2,
    greeting: "Selam kardeşim! İdmandan çıktım, Doberman köpeğin çok asil duruyor!",
    details: [
      "Ona tıklayıp seversen hemen oturup ❤️ atıyor.",
      "Sağdaki Doğu Meydanda çok güzel süs havuzu var.",
    ],
  },
  {
    id: "ahmet_amca",
    name: "Ahmet Amca",
    role: "Mahalle Sakini",
    build: "broad",
    hairStyle: "normal",
    hasBeard: true,
    palette: {
      tunic: "#5e6b54",
      scarf: "#ded6c5",
      hair: "#8c8c8c",
      satchel: "#5c4028",
      trousers: "#3a3d40",
      skin: "#e6b892",
    },
    scale: 1.02,
    waypoints: [
      [-5.5, -3.5],
      [3.0, -3.5],
      [-1.0, -3.8],
    ],
    walkSpeed: 1.25,
    greeting: "Hoş geldin evlat, caddeden arabalar geçiyor, karşıya geçerken dikkat et.",
    details: [
      "Marketten simit, Kafeden Türk kahvesi alabilirsin.",
      "Ormandaki banklarda komşular oturup dinleniyor.",
    ],
  },
  {
    id: "selim",
    name: "Selim",
    role: "Komşu",
    build: "slim",
    hairStyle: "lowfade",
    palette: {
      tunic: "#386b65",
      scarf: "#f2d6a2",
      hair: "#4d3322",
      satchel: "#6b4226",
      trousers: "#343b42",
      skin: "#f0c29e",
    },
    scale: 1.0,
    waypoints: [
      [-23.5, -3.2],
      [-17.2, -3.4],
      [-21.0, -3.8],
    ],
    walkSpeed: 1.55,
    greeting: "Günaydın komşu! Evin bahçesi ve yeni mahalleler harika olmuş.",
    details: [
      "Evimin önündeki kapıda E tuşuna basıp evde ücretsiz kahve içebilirsin.",
      "Motorunla Batı ve Doğu mahallelerine kadar rahatça gidebilirsin.",
    ],
  },
  {
    id: "mert",
    name: "Mert",
    role: "Doğu Meydan Sakini",
    build: "muscular",
    hairStyle: "amerikan",
    hasBeard: true,
    palette: {
      tunic: "#2e5f7a",
      scarf: "#e6b655",
      hair: "#2e1f16",
      satchel: "#7d4f32",
      trousers: "#2d3033",
      skin: "#e3b28d",
    },
    scale: 1.04,
    waypoints: [
      [42.0, 9.2],
      [51.5, 9.2],
      [47.0, 17.5],
    ],
    walkSpeed: 1.6,
    greeting: "Doğu Meydana hoş geldin! Süs havuzu başında hava çok ferah.",
    details: [
      "Domino’s ve Napoliten Pizza’ya yürüyüp içerideki pizzalara bakabilirsin.",
      "Kendi dükkânını da hemen meydanın karşısındaki Firma Kurma Yerinde aç!",
    ],
  },
  {
    id: "yusuf",
    name: "Yusuf",
    role: "Batı Mah. Basketbolcu",
    build: "muscular",
    hairStyle: "lowfade",
    palette: {
      tunic: "#c87a19",
      scarf: "#1e2421",
      hair: "#241913",
      satchel: "#4e3322",
      trousers: "#2d3033",
      skin: "#e3b28d",
    },
    scale: 1.05,
    waypoints: [
      [-57.0, 11.4],
      [-51.0, 11.4],
      [-54.0, 14.0],
    ],
    walkSpeed: 1.9,
    greeting: "Batı Keko Mahallesine hoş geldin! Burger Evi de hemen ileride açıldı.",
    details: [
      "Senin keko ekibin bankta oturuyor.",
      "Orman tarafında yeni banklar ve ağaçlar var.",
    ],
  },
  // --- TRAFİK POLİSLERİ (Patrolling the main boulevard!) ---
  {
    id: "polis_kenan",
    name: "Polis Kenan",
    role: "Trafik Polisi",
    roleKind: "police",
    uniformMode: "police",
    build: "muscular",
    hairStyle: "amerikan",
    hasBeard: true,
    hasSunglasses: true,
    palette: {
      tunic: "#16294a",
      scarf: "#cbe82e",
      hair: "#1e1612",
      satchel: "#111317",
      trousers: "#16294a",
      skin: "#e0ac84",
    },
    scale: 1.07,
    waypoints: [
      [-18.0, 5.9],
      [6.0, 5.9],
      [26.0, 5.9],
    ],
    walkSpeed: 1.7,
    greeting: "İyi günler vatandaş! Cadde genişledi, motorla hız yaparken yayalara dikkat edelim.",
    details: [
      "Kendi dükkânını açıp büyütmek için telefonunda (R) Dükkan Büyüt sekmesi var.",
      "Trafik akışı bizden sorulur!",
    ],
  },
  {
    id: "polis_zeynep",
    name: "Polis Zeynep",
    role: "Trafik Polisi",
    roleKind: "police",
    uniformMode: "police",
    build: "regular",
    hairStyle: "normal",
    palette: {
      tunic: "#16294a",
      scarf: "#cbe82e",
      hair: "#2b1c12",
      satchel: "#111317",
      trousers: "#16294a",
      skin: "#ecc09d",
    },
    scale: 1.02,
    waypoints: [
      [34.0, -3.1],
      [-2.0, -3.1],
      [-34.0, -3.1],
    ],
    walkSpeed: 1.85,
    greeting: "Merhaba! Domino’s ve Burger Evi önünde yoğunluk var, kolay gelsin.",
    details: [
      "Yeni evler ve büyük orman alanları açıldı, keyifli gezmeler!",
    ],
  },
  {
    id: "polis_ahmet",
    name: "Polis Ahmet",
    role: "Trafik Polisi",
    roleKind: "police",
    uniformMode: "police",
    build: "broad",
    hairStyle: "amerikan",
    hasBeard: true,
    palette: {
      tunic: "#16294a",
      scarf: "#cbe82e",
      hair: "#1d1612",
      satchel: "#111317",
      trousers: "#16294a",
      skin: "#e3b08c",
    },
    scale: 1.04,
    waypoints: [
      [4.5, 5.95],
      [19.5, 6.2],
      [9.5, 5.95],
    ],
    walkSpeed: 1.65,
    greeting: "Selamünaleyküm! Yaya geçidi ve dükkân önü güvenliği bende.",
    details: [
      "Tofaşlar ve Fluence’lar caddeden akıyor, kurallara uyalım!",
    ],
  },
  {
    id: "polis_mehmet",
    name: "Polis Mehmet",
    role: "Trafik Polisi",
    roleKind: "police",
    uniformMode: "police",
    build: "muscular",
    hairStyle: "lowfade",
    palette: {
      tunic: "#16294a",
      scarf: "#cbe82e",
      hair: "#2b1c12",
      satchel: "#111317",
      trousers: "#16294a",
      skin: "#ddb08c",
    },
    scale: 1.05,
    waypoints: [
      [-36.0, -3.15],
      [-52.0, -3.15],
      [-24.0, -3.15],
    ],
    walkSpeed: 1.75,
    greeting: "İyi günler! Burger Evi ve Batı Mahallesi trafiğini kontrol ediyorum.",
    details: [
      "Kaskını takıp motorla dikkatli sür kardeşim!",
    ],
  },
  {
    id: "polis_fatih",
    name: "Polis Fatih",
    role: "Trafik Polisi",
    roleKind: "police",
    uniformMode: "police",
    build: "regular",
    hairStyle: "normal",
    hasBeard: true,
    palette: {
      tunic: "#16294a",
      scarf: "#cbe82e",
      hair: "#1b1410",
      satchel: "#111317",
      trousers: "#16294a",
      skin: "#e6b892",
    },
    scale: 1.03,
    waypoints: [
      [47.0, 6.0],
      [34.5, 6.0],
      [59.0, 6.0],
    ],
    walkSpeed: 1.7,
    greeting: "Kolay gelsin! Domino’s, Doğu Meydan ve Napoliten hattında devriyedeyim.",
    details: [
      "Büyüyen mahallede düzen ve huzur bizim işimiz.",
    ],
  },
  // --- KURYELER (Yemeksepeti, Getir & Domino's Delivery Couriers!) ---
  {
    id: "kurye_ys",
    name: "Yemeksepeti Kurye",
    role: "Kurye",
    roleKind: "courier",
    uniformMode: "courier",
    courierColor: 0xfa0050,
    build: "slim",
    hairStyle: "lowfade",
    palette: {
      tunic: "#fa0050",
      scarf: "#ffffff",
      hair: "#241913",
      satchel: "#1f2428",
      trousers: "#1f2428",
      skin: "#e8b48e",
    },
    scale: 1.0,
    waypoints: [
      [-35.0, -3.6],
      [20.0, -3.6],
      [58.0, -3.6],
    ],
    walkSpeed: 4.3,
    greeting: "Usta yetiştiriyorum! İstanbul, Adana, Konya, Edirne siparişleri telefona (R) yağıyor!",
    details: [
      "R tuşuna basıp siparişleri onayla, getir-götür kazançlarını topla.",
    ],
  },
  {
    id: "kurye_getir",
    name: "Getir Kurye",
    role: "Kurye",
    roleKind: "courier",
    uniformMode: "courier",
    courierColor: 0x5d3ebc,
    build: "regular",
    hairStyle: "amerikan",
    palette: {
      tunic: "#5d3ebc",
      scarf: "#ffd300",
      hair: "#2b1d14",
      satchel: "#ffd300",
      trousers: "#1f2428",
      skin: "#e3af89",
    },
    scale: 1.02,
    waypoints: [
      [52.0, -2.9],
      [19.5, 8.2],
      [-22.0, -2.9],
    ],
    walkSpeed: 4.4,
    greeting: "Selam reis! Dakikalar içinde getir-götür yapıyoruz, dükkânın açılınca uğrarım.",
    details: [
      "Firma Kurma Yerine gidip kendi pizzacını veya hamburgercini kurabilirsin!",
    ],
  },
  {
    id: "kurye_dominos",
    name: "Domino's Kurye",
    role: "Kurye",
    roleKind: "courier",
    uniformMode: "courier",
    courierColor: 0x006491,
    build: "regular",
    hairStyle: "normal",
    palette: {
      tunic: "#006491",
      scarf: "#e31837",
      hair: "#1a1410",
      satchel: "#111111",
      trousers: "#1f2428",
      skin: "#ddb08c",
    },
    scale: 1.02,
    waypoints: [
      [34.5, -3.4],
      [12.0, 7.6],
      [-10.0, -3.4],
    ],
    walkSpeed: 4.1,
    greeting: "Sıcak pizza gidiyor abi! 30 dakikada kapıda.",
    details: [
      "Domino’s şubesine girip sıcak pizzalara bakabilirsin.",
    ],
  },
  // --- BÜYÜK MAHALLE SAKİNLERİ (Grand Meydan, Halı Saha, Çocuk Parkı & Esnaf!) ---
  {
    id: "ismail_usta",
    name: "İsmail Usta",
    role: "Oto Tamircisi",
    build: "broad",
    hairStyle: "normal",
    hasBeard: true,
    palette: {
      tunic: "#2c3e50",
      scarf: "#c94a38",
      hair: "#3c3530",
      satchel: "#1e1e1e",
      trousers: "#263238",
      skin: "#dfa882",
    },
    scale: 1.05,
    waypoints: [
      [-18.0, 53.0],
      [-6.0, 53.0],
      [-12.0, 62.5],
    ],
    walkSpeed: 1.45,
    greeting: "Hoş geldin usta! Büyük Mahalle açıldı, Tofaş’ın yağını suyunu kontrol ederiz.",
    details: [
      "Oto Tamir ve Eczane hemen caddenin başında.",
      "İlerideki dev süs havuzunun etrafı çok ferah.",
    ],
  },
  {
    id: "neriman_teyze",
    name: "Neriman Teyze",
    role: "Büyük Mahalle Sakini",
    build: "regular",
    hairStyle: "normal",
    palette: {
      tunic: "#7b4f6e",
      scarf: "#f2e7d5",
      hair: "#6e6a65",
      satchel: "#5c4028",
      trousers: "#3a3d40",
      skin: "#ecc2a0",
    },
    scale: 0.98,
    waypoints: [
      [-8.5, 72.0],
      [0.0, 66.5],
      [8.5, 72.0],
      [0.0, 83.0],
    ],
    walkSpeed: 1.15,
    greeting: "Ah evladım hoş geldin! Fırından sıcak ekmek aldım, meydanda dolaşıyorum.",
    details: [
      "Büyük Mahalle’nin meydanında oturup soluklanabileceğin banklar var.",
    ],
  },
  {
    id: "gokhan_hali",
    name: "Gökhan",
    role: "Halı Saha Kaptanı",
    build: "muscular",
    hairStyle: "lowfade",
    hasBeard: true,
    palette: {
      tunic: "#1b7a43",
      scarf: "#f2c94c",
      hair: "#1e1612",
      satchel: "#111111",
      trousers: "#1f2428",
      skin: "#e3af89",
    },
    scale: 1.06,
    waypoints: [
      [-23.5, 70.0],
      [-23.5, 83.0],
      [-32.0, 65.5],
    ],
    walkSpeed: 2.15,
    greeting: "Akşam 8-9 maçımız var reis! Halı sahada yerin hazır.",
    details: [
      "Haritadan Halı Saha’ya tek tıkla ışınlanabilirsin.",
    ],
  },
  {
    id: "melike_park",
    name: "Melike",
    role: "Mahalle Sakini",
    build: "slim",
    hairStyle: "normal",
    palette: {
      tunic: "#c96a4b",
      scarf: "#f6efe4",
      hair: "#3c2618",
      satchel: "#6b4226",
      trousers: "#2d3c4d",
      skin: "#f0c6a4",
    },
    scale: 1.0,
    waypoints: [
      [23.5, 70.5],
      [28.5, 65.5],
      [24.5, 83.5],
    ],
    walkSpeed: 1.5,
    greeting: "Çocuk Parkı ve Çay Evi tarafı çok güzel oldu, hava almaya çıktım!",
    details: [
      "Salıncak ve kaydırağın hemen önünde oturacak banklar var.",
    ],
  },
  {
    id: "polis_burak",
    name: "Polis Burak",
    role: "Trafik Polisi",
    roleKind: "police",
    uniformMode: "police",
    build: "muscular",
    hairStyle: "amerikan",
    hasSunglasses: true,
    palette: {
      tunic: "#16294a",
      scarf: "#cbe82e",
      hair: "#1a1410",
      satchel: "#111317",
      trousers: "#16294a",
      skin: "#e1ad87",
    },
    scale: 1.06,
    waypoints: [
      [-12.0, 62.0],
      [12.0, 62.0],
      [12.0, 88.0],
      [-12.0, 88.0],
    ],
    walkSpeed: 1.7,
    greeting: "Büyük Mahalle meydanında devriyedeyim, güvenli sürüşler!",
    details: [
      "İki yeni cadde ve çevre yolları trafiğe açık.",
    ],
  },
];

const CREW_OFFSETS: Array<[number, number]> = [
  [-1.9, 1.8],
  [1.9, 1.8],
  [-3.1, 3.2],
  [3.1, 3.2],
];

export function buildForestPeople(
  scene: THREE.Scene,
  contactShadowTex: THREE.Texture,
  sneakerTexture?: THREE.Texture,
): ForestNpcRuntime[] {
  return FOREST_PEOPLE_SPECS.map((spec, idx) => {
    const rig = buildHumanCharacter(spec.palette, contactShadowTex, {
      build: spec.build,
      hairStyle: spec.hairStyle,
      hasBeard: spec.hasBeard,
      hasSunglasses: spec.hasSunglasses,
      hasChain: spec.hasChain,
      hasTracksuitStripes: spec.hasTracksuitStripes,
      hasCrossbodyBag: spec.hasCrossbodyBag,
      hasBucketHat: spec.hasBucketHat,
      uniformMode: spec.uniformMode,
      courierColor: spec.courierColor,
      sneakerTexture,
    });
    rig.root.scale.setScalar(spec.scale);
    const [startX, startZ] = spec.waypoints[0];
    const startY = getTerrainHeight(startX, startZ);

    rig.root.position.set(startX, startY, startZ);
    rig.contactShadow.position.set(startX, startY + 0.03, startZ);

    scene.add(rig.root);
    scene.add(rig.contactShadow);

    let hitRecoil = 0;
    let knockVelX = 0;
    let knockVelZ = 0;
    let knockdownTimer = 0;
    let hp = 100;
    const maxHp = 100;

    const npc: ForestNpcRuntime = {
      spec,
      rig,
      x: startX,
      z: startZ,
      facingAngle: spec.seatFacing ?? (idx * 1.1) % (Math.PI * 2),
      waypointIndex: spec.waypoints.length > 1 ? 1 : 0,
      pauseTimer: (idx % 3) * 0.9,
      met: false,
      get hp() {
        return hp;
      },
      maxHp,
      get isKnockedDown() {
        return knockdownTimer > 0;
      },
      receiveHit(damage, pushX, pushZ) {
        hp = Math.max(0, hp - damage);
        hitRecoil = 1.0;
        knockVelX = pushX;
        knockVelZ = pushZ;
        let justKnockedDown = false;
        if (hp === 0 && knockdownTimer <= 0) {
          knockdownTimer = 3.2;
          justKnockedDown = true;
        }
        return { knockedDown: justKnockedDown, hp };
      },
      update(dt, elapsed, playerX, playerZ, playerFacing, isTalkingToThis, kekoFollowMode) {
        // Apply knockback impulse smoothly
        if (Math.hypot(knockVelX, knockVelZ) > 0.05) {
          this.x = THREE.MathUtils.clamp(this.x + knockVelX * dt, -72, 72);
          this.z = THREE.MathUtils.clamp(this.z + knockVelZ * dt, -16, 114);
          knockVelX = THREE.MathUtils.damp(knockVelX, 0, 7, dt);
          knockVelZ = THREE.MathUtils.damp(knockVelZ, 0, 7, dt);
        }

        if (hitRecoil > 0) {
          hitRecoil = Math.max(0, hitRecoil - dt * 3.8);
        }

        if (knockdownTimer > 0) {
          knockdownTimer = Math.max(0, knockdownTimer - dt);
          if (knockdownTimer === 0) {
            hp = maxHp; // Gets back up refreshed!
          }
          const gy = getTerrainHeight(this.x, this.z);
          rig.root.position.set(this.x, gy, this.z);
          rig.root.rotation.y = this.facingAngle;
          rig.contactShadow.position.set(this.x, gy + 0.035, this.z);
          rig.updateAnimation({
            speedRatio: 0,
            isSprinting: false,
            isGrounded: true,
            verticalVelocity: 0,
            playerY: 0,
            dt,
            elapsed,
            isKnockedDown: true,
          });
          return;
        }

        const distPlayer = Math.hypot(playerX - this.x, playerZ - this.z);
        let speedRatio = 0;
        let isSeatedPose = false;

        if (spec.isCrew && !kekoFollowMode) {
          // Sit and chill peacefully in the neighborhood on their hangout bench!
          isSeatedPose = Boolean(spec.startsSeated);
          speedRatio = 0;
          if (distPlayer < 3.6 || isTalkingToThis) {
            const targetAngle = Math.atan2(playerX - this.x, playerZ - this.z);
            let delta = targetAngle - this.facingAngle;
            while (delta > Math.PI) delta -= Math.PI * 2;
            while (delta < -Math.PI) delta += Math.PI * 2;
            this.facingAngle += delta * (1 - Math.exp(-6 * dt));
          } else if (spec.seatFacing !== undefined) {
            this.facingAngle = spec.seatFacing;
          }
        } else if (spec.isCrew && kekoFollowMode && !isTalkingToThis) {
          const slot = spec.crewSlot ?? 0;
          const [ox, oz] = CREW_OFFSETS[slot % CREW_OFFSETS.length];
          const cosF = Math.cos(playerFacing);
          const sinF = Math.sin(playerFacing);
          const tx = playerX + cosF * ox - sinF * oz;
          const tz = playerZ - sinF * ox - cosF * oz;
          const dx = tx - this.x;
          const dz = tz - this.z;
          const dist = Math.hypot(dx, dz);

          if (dist > 22) {
            this.x = tx;
            this.z = tz;
          } else if (dist > 0.55) {
            const moveSpd = Math.min(8.2, Math.max(2.6, dist * 1.65));
            const step = Math.min(dist, moveSpd * dt);
            this.x += (dx / dist) * step;
            this.z += (dz / dist) * step;
            speedRatio = Math.min(1.4, moveSpd / 4.2);

            const targetAngle = Math.atan2(dx, dz);
            let delta = targetAngle - this.facingAngle;
            while (delta > Math.PI) delta -= Math.PI * 2;
            while (delta < -Math.PI) delta += Math.PI * 2;
            this.facingAngle += delta * (1 - Math.exp(-8 * dt));
          }
        } else if (distPlayer < 3.1 || isTalkingToThis) {
          const targetAngle = Math.atan2(playerX - this.x, playerZ - this.z);
          let delta = targetAngle - this.facingAngle;
          while (delta > Math.PI) delta -= Math.PI * 2;
          while (delta < -Math.PI) delta += Math.PI * 2;
          this.facingAngle += delta * (1 - Math.exp(-8 * dt));
        } else if (this.pauseTimer > 0) {
          this.pauseTimer -= dt;
        } else {
          const [tx, tz] = spec.waypoints[this.waypointIndex];
          const dx = tx - this.x;
          const dz = tz - this.z;
          const dist = Math.hypot(dx, dz);

          if (dist < 0.28) {
            this.waypointIndex = (this.waypointIndex + 1) % spec.waypoints.length;
            this.pauseTimer = 1.4 + ((idx * 17 + this.waypointIndex * 7) % 20) / 10;
          } else {
            const step = Math.min(dist, spec.walkSpeed * dt);
            this.x += (dx / dist) * step;
            this.z += (dz / dist) * step;
            speedRatio = Math.min(1, spec.walkSpeed / 4.2);

            const targetAngle = Math.atan2(dx, dz);
            let delta = targetAngle - this.facingAngle;
            while (delta > Math.PI) delta -= Math.PI * 2;
            while (delta < -Math.PI) delta += Math.PI * 2;
            this.facingAngle += delta * (1 - Math.exp(-7 * dt));
          }
        }

        const groundY = getTerrainHeight(this.x, this.z);
        const seatLift = isSeatedPose ? 0.34 : 0;
        rig.root.position.set(this.x, groundY + seatLift, this.z);
        rig.root.rotation.y = this.facingAngle;
        rig.contactShadow.position.set(this.x, groundY + 0.035, this.z);
        rig.contactShadow.visible = !isSeatedPose;

        rig.updateAnimation({
          speedRatio,
          isSprinting: speedRatio > 1.15,
          isGrounded: true,
          verticalVelocity: 0,
          playerY: 0,
          dt,
          elapsed: elapsed + idx * 1.7,
          isSeatedPose,
          hitRecoil,
        });
      },
      dispose() {
        scene.remove(rig.root);
        scene.remove(rig.contactShadow);
        rig.dispose();
      },
    };

    return npc;
  });
}
