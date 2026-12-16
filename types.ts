export type Language = 'hi' | 'en';
export type GraphicsQuality = 'low' | 'medium' | 'high';
export type TimeOfDay = 'day' | 'sunset' | 'night';
export type CharacterId = 'jeevan' | 'ramu' | 'monu' | 'roshni' | 'payal';
export type VehicleKind = 'scorpio_black' | 'scorpio_n' | 'thar_red' | 'police_car' | 'sports_bike';

export interface LocalizedText {
  hi: string;
  en: string;
}

export interface CharacterDef {
  id: CharacterId;
  name: LocalizedText;
  role: LocalizedText;
  bio: LocalizedText;
  outfitColor: number;
  accentColor: number;
  pantsColor: number;
  skinColor: number;
  hairColor: number;
  hasSunglasses: boolean;
  isHero?: boolean;
  badgeColor: string;
  speedMul: number;
  powerMul: number;
}

export const CHARACTERS: CharacterDef[] = [
  {
    id: 'jeevan',
    name: { hi: 'जीवन लाल गरासिया', en: 'Jeevan Lal Garasiya' },
    role: { hi: 'मुख्य हीरो · अंडरवर्ल्ड बॉस', en: 'Main Hero · Underworld Boss' },
    bio: {
      hi: 'काला कोट, धूप का चश्मा और काली स्कॉर्पियो — गरासिया सिटी का असली बादशाह।',
      en: 'Signature black coat, aviator shades, and the Black Scorpio — ruler of Garasiya City.',
    },
    outfitColor: 0x12141a,
    accentColor: 0xd4af37,
    pantsColor: 0x161820,
    skinColor: 0xc98f66,
    hairColor: 0x141418,
    hasSunglasses: true,
    isHero: true,
    badgeColor: '#D4AF37',
    speedMul: 1.08,
    powerMul: 1.25,
  },
  {
    id: 'ramu',
    name: { hi: 'रामू', en: 'Ramu' },
    role: { hi: 'खास साथी · स्ट्रीट कमांडर', en: 'Right Hand · Street Commander' },
    bio: {
      hi: 'गैंगस्टर डिस्ट्रिक्ट की हर गली से वाकिफ, भारी ताकत और वफादार इरादे।',
      en: 'Knows every alley in the Gangster District; unmatched grit and street loyalty.',
    },
    outfitColor: 0x4b5838,
    accentColor: 0xd97706,
    pantsColor: 0x263142,
    skinColor: 0xb87d56,
    hairColor: 0x181614,
    hasSunglasses: false,
    badgeColor: '#84CC16',
    speedMul: 1.0,
    powerMul: 1.2,
  },
  {
    id: 'monu',
    name: { hi: 'मोनू', en: 'Monu' },
    role: { hi: 'व्हीलमैन · टेक एक्सपर्ट', en: 'Wheelman · Tech Specialist' },
    bio: {
      hi: 'तेज़ ड्राइविंग, गाड़ी कस्टमाइज़ेशन और सिटी नेटवर्क का मास्टर।',
      en: 'Master of high-speed getaways, vehicle tuning, and city surveillance.',
    },
    outfitColor: 0x991b1b,
    accentColor: 0xfbbf24,
    pantsColor: 0x1e222c,
    skinColor: 0xd29c74,
    hairColor: 0x1c1816,
    hasSunglasses: true,
    badgeColor: '#EF4444',
    speedMul: 1.12,
    powerMul: 1.0,
  },
  {
    id: 'roshni',
    name: { hi: 'रोशनी', en: 'Roshni' },
    role: { hi: 'रणनीतिकार · बिज़नेस हेड', en: 'Strategist · Empire Lead' },
    bio: {
      hi: 'वीआईपी कॉलोनी और बाज़ार के बड़े सौदों की असली दिमाग़।',
      en: 'Sharp mind behind VIP Colony alliances and city commercial takeovers.',
    },
    outfitColor: 0x0f5257,
    accentColor: 0xf5d061,
    pantsColor: 0x1a1d24,
    skinColor: 0xd8a37d,
    hairColor: 0x191412,
    hasSunglasses: false,
    badgeColor: '#14B8A6',
    speedMul: 1.06,
    powerMul: 1.05,
  },
  {
    id: 'payal',
    name: { hi: 'पायल', en: 'Payal' },
    role: { hi: 'एक्शन एक्सपर्ट · एनफोर्सर', en: 'Action Specialist · Enforcer' },
    bio: {
      hi: 'फुर्तीली फाइटर और मुश्किल मिशन में सबसे आगे रहने वाली साथी।',
      en: 'Agile combat specialist who leads high-risk rescue and turf missions.',
    },
    outfitColor: 0x6b1d3e,
    accentColor: 0xe2e8f0,
    pantsColor: 0x17181f,
    skinColor: 0xd69f79,
    hairColor: 0x241712,
    hasSunglasses: false,
    badgeColor: '#EC4899',
    speedMul: 1.15,
    powerMul: 1.1,
  },
];

export interface DistrictDef {
  id: string;
  name: LocalizedText;
  x: number;
  z: number;
  color: string;
  type: 'hub' | 'garage' | 'mansion' | 'police' | 'hospital' | 'airport' | 'market' | 'underground' | 'village';
}

export const DISTRICTS: DistrictDef[] = [
  { id: 'downtown', name: { hi: 'डाउनटाउन सिटी', en: 'Downtown City' }, x: 0, z: 0, color: '#D4AF37', type: 'hub' },
  { id: 'gangster', name: { hi: 'गैंगस्टर डिस्ट्रिक्ट', en: 'Gangster District' }, x: -135, z: 95, color: '#EF4444', type: 'hub' },
  { id: 'vip_mansion', name: { hi: 'वीआईपी कॉलोनी · मेंशन', en: 'VIP Colony · Mansion' }, x: 140, z: -130, color: '#F59E0B', type: 'mansion' },
  { id: 'garage', name: { hi: 'गारासिया गैराज', en: 'Garasiya Garage' }, x: 95, z: -60, color: '#38BDF8', type: 'garage' },
  { id: 'shopping', name: { hi: 'शॉपिंग मार्केट', en: 'Shopping District' }, x: 120, z: 95, color: '#EC4899', type: 'market' },
  { id: 'police', name: { hi: 'पुलिस स्टेशन', en: 'Police Station' }, x: -95, z: -85, color: '#3B82F6', type: 'police' },
  { id: 'hospital', name: { hi: 'सिटी हॉस्पिटल', en: 'City Hospital' }, x: 85, z: 165, color: '#10B981', type: 'hospital' },
  { id: 'village', name: { hi: 'गारासिया गाँव', en: 'Village Area' }, x: -195, z: -155, color: '#A3E635', type: 'village' },
  { id: 'airport', name: { hi: 'गारासिया एयरपोर्ट', en: 'Garasiya Airport' }, x: -200, z: 185, color: '#94A3B8', type: 'airport' },
  { id: 'underground', name: { hi: 'गुप्त अंडरग्राउंड गेट', en: 'Secret Underground Gate' }, x: -165, z: 10, color: '#A855F7', type: 'underground' },
];

export interface VehicleDef {
  kind: VehicleKind;
  name: LocalizedText;
  topSpeed: number; // m/s
  accel: number;
  handling: number;
  defaultColor: number;
  isSignature?: boolean;
}

export const VEHICLE_DEFS: Record<VehicleKind, VehicleDef> = {
  scorpio_black: {
    kind: 'scorpio_black',
    name: { hi: 'ब्लैक स्कॉर्पियो (VIP)', en: 'Black Scorpio (VIP)' },
    topSpeed: 38,
    accel: 20,
    handling: 2.5,
    defaultColor: 0x0d0f14,
    isSignature: true,
  },
  scorpio_n: {
    kind: 'scorpio_n',
    name: { hi: 'स्कॉर्पियो एन (पर्ल व्हाइट)', en: 'Scorpio N (Pearl White)' },
    topSpeed: 40,
    accel: 22,
    handling: 2.6,
    defaultColor: 0xe8eaef,
  },
  thar_red: {
    kind: 'thar_red',
    name: { hi: 'थार 4x4 (क्रिमसन)', en: 'Thar 4x4 (Crimson)' },
    topSpeed: 34,
    accel: 19,
    handling: 2.75,
    defaultColor: 0xa61b1b,
  },
  police_car: {
    kind: 'police_car',
    name: { hi: 'सिटी पुलिस इंटरसेप्टर', en: 'City Police Interceptor' },
    topSpeed: 42,
    accel: 24,
    handling: 2.8,
    defaultColor: 0x162238,
  },
  sports_bike: {
    kind: 'sports_bike',
    name: { hi: 'सुपर स्पोर्ट्स बाइक', en: 'Super Sports Bike' },
    topSpeed: 45,
    accel: 28,
    handling: 3.3,
    defaultColor: 0xd97706,
  },
};

export interface MissionStep {
  type: 'reach' | 'drive_vehicle' | 'defeat_enemies';
  targetX: number;
  targetZ: number;
  radius: number;
  requiredVehicle?: VehicleKind;
  enemyCount?: number;
  hint: LocalizedText;
}

export interface MissionDef {
  id: number;
  title: LocalizedText;
  description: LocalizedText;
  reward: number;
  startX: number;
  startZ: number;
  steps: MissionStep[];
  dialogueStart: LocalizedText;
  dialogueComplete: LocalizedText;
}

export const PHASE1_MISSIONS: MissionDef[] = [
  {
    id: 1,
    title: { hi: '1. गारासिया सिटी में प्रवेश', en: '1. Enter Garasiya City' },
    description: {
      hi: 'जीवन लाल डाउनटाउन पहुँचे हैं। रामू से मिलने के लिए सेंट्रल चौक पर जाएँ।',
      en: 'Jeevan Lal arrives in Downtown. Head to Central Plaza to meet Ramu.',
    },
    reward: 5000,
    startX: 0,
    startZ: 28,
    steps: [
      {
        type: 'reach',
        targetX: -28,
        targetZ: -12,
        radius: 5.5,
        hint: { hi: 'गोल्डन बीकन (रामू का पॉइंट) पर जाएँ', en: 'Walk or sprint to the golden beacon to meet Ramu' },
      },
    ],
    dialogueStart: {
      hi: 'जीवन लाल: "गारासिया सिटी में कदम रख दिया है। सबसे पहले रामू से मिलना होगा!"',
      en: 'Jeevan Lal: "Stepped into Garasiya City. First, let’s meet Ramu at the plaza!"',
    },
    dialogueComplete: {
      hi: 'रामू: "बॉस जीवन लाल! शहर में आपका स्वागत है। मोनू आपका इंतज़ार कर रहा है!"',
      en: 'Ramu: "Boss Jeevan Lal! Welcome to the city. Monu is waiting in Gangster District!"',
    },
  },
  {
    id: 2,
    title: { hi: '2. मोनू से मुलाकात', en: '2. Meet Monu' },
    description: {
      hi: 'गैंगस्टर डिस्ट्रिक्ट में जाकर व्हीलमैन मोनू से मिलें।',
      en: 'Travel to the Gangster District hub and connect with wheelman Monu.',
    },
    reward: 10000,
    startX: -125,
    startZ: 85,
    steps: [
      {
        type: 'reach',
        targetX: -135,
        targetZ: 95,
        radius: 6,
        hint: { hi: 'गैंगस्टर डिस्ट्रिक्ट में मोनू के पास पहुँचें (पैदल या गाड़ी से)', en: 'Reach Monu in Gangster District (on foot or by vehicle)' },
      },
    ],
    dialogueStart: {
      hi: 'रामू: "मोनू गैंगस्टर डिस्ट्रिक्ट में हमारी गाड़ियों की जानकारी जुटा रहा है।"',
      en: 'Ramu: "Monu is gathering intel on our rides over in the Gangster District."',
    },
    dialogueComplete: {
      hi: 'मोनू: "बॉस! आपकी काली स्कॉर्पियो तैयार हो रही है। पहले रोशनी और पायल को साथ ले लें!"',
      en: 'Monu: "Boss! Your Black Scorpio is being prepped. Let’s link up with Roshni & Payal first!"',
    },
  },
  {
    id: 3,
    title: { hi: '3. रोशनी और पायल से मिलें', en: '3. Meet Roshni & Payal' },
    description: {
      hi: 'शॉपिंग मार्केट जाकर रोशनी और पायल को अपनी टीम में शामिल करें।',
      en: 'Head to the Shopping District to recruit Roshni and Payal into the crew.',
    },
    reward: 15000,
    startX: 110,
    startZ: 85,
    steps: [
      {
        type: 'reach',
        targetX: 120,
        targetZ: 95,
        radius: 6,
        hint: { hi: 'शॉपिंग मार्केट में रोशनी व पायल से मिलें', en: 'Meet Roshni and Payal at the Shopping District' },
      },
    ],
    dialogueStart: {
      hi: 'जीवन लाल: "रोशनी और पायल के बिना गारासिया सिटी की बाज़ी अधूरी है।"',
      en: 'Jeevan Lal: "Without Roshni and Payal, our takeover of Garasiya City is incomplete."',
    },
    dialogueComplete: {
      hi: 'रोशनी: "पूरी टीम तैयार है जीवन! अब गैराज से अपनी ब्लैक स्कॉर्पियो उठाओ!"',
      en: 'Roshni: "The whole crew is assembled, Jeevan! Go claim your Black Scorpio at the Garage!"',
    },
  },
  {
    id: 4,
    title: { hi: '4. ब्लैक स्कॉर्पियो हासिल करें', en: '4. Claim the Black Scorpio' },
    description: {
      hi: 'गारासिया गैराज में ब्लैक स्कॉर्पियो (JEEVAN) में बैठें और हाईवे चेकपॉइंट पार करें।',
      en: 'Enter your signature Black Scorpio (JEEVAN) at Garasiya Garage and hit the highway checkpoints.',
    },
    reward: 25000,
    startX: 95,
    startZ: -60,
    steps: [
      {
        type: 'drive_vehicle',
        targetX: 95,
        targetZ: -60,
        radius: 10,
        requiredVehicle: 'scorpio_black',
        hint: { hi: 'ब्लैक स्कॉर्पियो के पास जाकर [E] या Drive बटन दबाएँ', en: 'Approach the Black Scorpio and press [E] / Enter Vehicle' },
      },
      {
        type: 'reach',
        targetX: 0,
        targetZ: -120,
        radius: 9,
        hint: { hi: 'ब्लैक स्कॉर्पियो चलाकर नॉर्थ हाईवे चेकपॉइंट तक जाएँ', en: 'Drive the Black Scorpio to the North Highway checkpoint' },
      },
      {
        type: 'reach',
        targetX: 140,
        targetZ: -130,
        radius: 10,
        hint: { hi: 'अब वीआईपी कॉलोनी में जीवन लाल के मेंशन पर पहुँचें', en: 'Drive to Jeevan Lal’s VIP Mansion in VIP Colony' },
      },
    ],
    dialogueStart: {
      hi: 'मोनू: "नंबर प्लेट JEEVAN के साथ आपकी नई ब्लैक स्कॉर्पियो गैराज में खड़ी है!"',
      en: 'Monu: "Your custom Black Scorpio with the JEEVAN plate is parked at the garage!"',
    },
    dialogueComplete: {
      hi: 'जीवन लाल: "ये हुई न बात! अब पूरा शहर इस काली स्कॉर्पियो की आवाज़ पहचानेगा।"',
      en: 'Jeevan Lal: "That’s power! Every street in Garasiya City will know this Black Scorpio."',
    },
  },
  {
    id: 5,
    title: { hi: '5. शहर पर दबदबा (फेज़ 1 फिनाले)', en: '5. Rule the Streets (Phase 1 Finale)' },
    description: {
      hi: 'गैंगस्टर डिस्ट्रिक्ट में प्रतिद्वंद्वी गुंडों को सबक सिखाएँ और वीआईपी मेंशन लौटें।',
      en: 'Confront rival thugs in Gangster District and return victorious to the VIP Mansion.',
    },
    reward: 50000,
    startX: -125,
    startZ: 110,
    steps: [
      {
        type: 'defeat_enemies',
        targetX: -145,
        targetZ: 120,
        radius: 14,
        enemyCount: 3,
        hint: { hi: 'लाल मार्कर वाले 3 दुश्मनों को [F / Attack] से हराएँ', en: 'Defeat the 3 rival thugs using [F / Punch]' },
      },
      {
        type: 'reach',
        targetX: 140,
        targetZ: -130,
        radius: 10,
        hint: { hi: 'वीआईपी कॉलोनी में अपने मेंशन पर वापस पहुँचें', en: 'Return to Jeevan Lal’s VIP Mansion' },
      },
    ],
    dialogueStart: {
      hi: 'पायल: "गैंगस्टर डिस्ट्रिक्ट में कुछ गुंडे हमारे इलाके में दखल दे रहे हैं। चलो उन्हें रोकें!"',
      en: 'Payal: "Rival thugs are trespassing in our Gangster District turf. Let’s clear them out!"',
    },
    dialogueComplete: {
      hi: 'जीवन लाल: "गारासिया सिटी अब हमारी है! फेज़ 1 की कहानी पूरी हुई — फ़्री रोम में शहर घूमें!"',
      en: 'Jeevan Lal: "Garasiya City belongs to us! Phase 1 complete — enjoy Free Roam & Garage!"',
    },
  },
];

export const ROADMAP_MISSIONS: { id: number; phase: string; title: LocalizedText }[] = [
  { id: 6, phase: 'Phase 2', title: { hi: 'शहर का विस्तार और एक्सप्लोरेशन', en: 'Explore Expanded Garasiya City' } },
  { id: 7, phase: 'Phase 2', title: { hi: 'अपनी खुद की गैंग बनाएँ', en: 'Build Your Own Gang' } },
  { id: 8, phase: 'Phase 2', title: { hi: 'गैंग राइवलरी मिशन', en: 'Gang Rivalry Showdown' } },
  { id: 9, phase: 'Phase 2', title: { hi: 'पुलिस चेज़ मिशन', en: 'High-Speed Police Chase' } },
  { id: 10, phase: 'Phase 2', title: { hi: 'बैंक डकैती (फिक्शनल मिशन)', en: 'Garasiya Bank Heist' } },
  { id: 11, phase: 'Phase 2', title: { hi: 'एस्केप मिशन', en: 'Highway Escape Run' } },
  { id: 12, phase: 'Phase 2', title: { hi: 'मिडनाइट कार रेसिंग', en: 'Midnight Street Racing' } },
  { id: 13, phase: 'Phase 3', title: { hi: 'वीआईपी मेंशन की सुरक्षा', en: 'Protect the VIP Mansion' } },
  { id: 14, phase: 'Phase 4', title: { hi: 'गुप्त अंडरग्राउंड सिटी मिशन', en: 'Secret Underground City' } },
  { id: 15, phase: 'Phase 4', title: { hi: 'हेलीकॉप्टर स्काई मिशन', en: 'Helicopter Sky Patrol' } },
  { id: 16, phase: 'Phase 3', title: { hi: 'रेस्क्यू मिशन', en: 'Crew Rescue Operation' } },
  { id: 17, phase: 'Phase 3', title: { hi: 'टेरिटरी कंट्रोल मिशन', en: 'District Territory Control' } },
  { id: 18, phase: 'Phase 3', title: { hi: 'बिज़नेस और एम्पायर विस्तार', en: 'Empire & Business Expansion' } },
  { id: 19, phase: 'Phase 4', title: { hi: 'फाइनल गैंगस्टर बॉस मिशन', en: 'Final Underworld Boss' } },
  { id: 20, phase: 'Phase 4', title: { hi: 'गारासिया सिटी ग्रैंड फिनाले', en: 'Complete Main Story' } },
];

export interface AdConfig {
  adsEnabled: boolean;
  publisherId: string;
  slotId: string;
}

export interface AdMetrics {
  impressions: number;
  completedViews: number;
  bonusCashEarned: number;
}

export interface SaveState {
  selectedCharacter: CharacterId;
  money: number;
  bankBalance: number;
  completedMissions: number[];
  activeMissionId: number | null;
  playerPos: { x: number; y: number; z: number; rotY: number };
  scorpioColor: number;
  scorpioPlate: string;
  language: Language;
  graphicsQuality: GraphicsQuality;
  timeOfDay: TimeOfDay;
  soundEnabled: boolean;
  forceTouchControls: boolean;
  cameraSensitivity: number;
  playerName: string;
  adConfig: AdConfig;
  adMetrics: AdMetrics;
}

export const DEFAULT_SAVE: SaveState = {
  selectedCharacter: 'jeevan',
  money: 25000,
  bankBalance: 100000,
  completedMissions: [],
  activeMissionId: 1,
  playerPos: { x: 6, y: 0, z: 26, rotY: Math.PI },
  scorpioColor: 0x0d0f14,
  scorpioPlate: 'JEEVAN',
  language: 'hi',
  graphicsQuality: 'high',
  timeOfDay: 'sunset',
  soundEnabled: true,
  forceTouchControls: false,
  cameraSensitivity: 1.0,
  playerName: 'JeevanBoss',
  adConfig: {
    adsEnabled: true,
    publisherId: '',
    slotId: '',
  },
  adMetrics: {
    impressions: 0,
    completedViews: 0,
    bonusCashEarned: 0,
  },
};

export interface HudSnapshot {
  health: number;
  maxHealth: number;
  money: number;
  inVehicle: boolean;
  vehicleName: LocalizedText | null;
  vehicleHealth: number;
  speedKmh: number;
  gear: 'P' | 'D' | 'R';
  headlightsOn: boolean;
  nearVehicleName: LocalizedText | null;
  playerX: number;
  playerZ: number;
  playerRotY: number;
  districtName: LocalizedText;
  activeMission: MissionDef | null;
  missionStepIndex: number;
  missionTarget: { x: number; z: number } | null;
  enemiesRemaining: number;
  vehicles: { x: number; z: number; kind: VehicleKind }[];
  enemies: { x: number; z: number; alive: boolean }[];
}

export const UI_TEXT = {
  playGame: { hi: 'गेम खेलें', en: 'PLAY GAME' },
  resumeGame: { hi: 'खेल जारी रखें', en: 'RESUME GAME' },
  storyMode: { hi: 'स्टोरी मोड', en: 'STORY MODE' },
  selectChar: { hi: 'पात्र चुनें', en: 'SELECT CHARACTER' },
  onlineMode: { hi: 'ऑनलाइन मोड', en: 'ONLINE MODE' },
  garage: { hi: 'गैराज', en: 'GARAGE' },
  missions: { hi: 'मिशन', en: 'MISSIONS' },
  settings: { hi: 'सेटिंग्स', en: 'SETTINGS' },
  exitGame: { hi: 'बाहर निकलें', en: 'EXIT GAME' },
  back: { hi: 'वापस', en: 'BACK' },
  save: { hi: 'सेव करें', en: 'SAVE PROGRESS' },
  savedToast: { hi: 'प्रोग्रेस सेव हो गई!', en: 'Progress Saved!' },
};
