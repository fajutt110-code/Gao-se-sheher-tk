import { SaveData } from './types';

const SAVE_KEY = 'gaon_se_shehr_save_v1';

export function createInitialSave(): SaveData {
  return {
    version: 1,
    cash: 1200,
    bank: 0,
    totalEarned: 0,
    totalExpenses: 0,
    day: 1,
    timeOfDay: 8.2,
    energy: 95,
    hunger: 85,
    thirst: 88,
    mood: 88,
    freshness: 90,
    playerX: 4,
    playerY: 0,
    playerZ: 28,
    playerYaw: Math.PI * 0.65,
    visitedCity: false,
    currentOutfit: 'village_worn',
    ownedOutfits: ['village_worn'],
    ownedVehicles: [],
    rentedFlat: false,
    villageHomeLevel: 1,
    ownedProperties: ['village_house'],
    ownedBusinesses: [],
    businessLevels: {},
    inventory: { wheat: 2, milk: 1, eggs: 2, water: 2, flour: 1, tea_leaf: 1 },
    farmPlots: [
      { stage: 'ready', crop: 'wheat', progress: 100 },
      { stage: 'needs_water', crop: 'tomato', progress: 10 },
      { stage: 'growing', crop: 'rice', progress: 55 },
      { stage: 'empty', crop: null, progress: 0 },
      { stage: 'empty', crop: null, progress: 0 },
      { stage: 'empty', crop: null, progress: 0 },
    ],
    animalCare: {
      buffaloFed: true,
      buffaloProgress: 100,
      hensFed: true,
      hensProgress: 100,
    },
    jobCounts: {},
    stage: 1,
    weather: 'clear',
    vehiclePositions: {},
  };
}

export function loadSave(): SaveData | null {
  try {
    const raw = window.localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    if (!parsed || typeof parsed.cash !== 'number') return null;
    const base = createInitialSave();
    return {
      ...base,
      ...parsed,
      thirst: typeof parsed.thirst === 'number' ? Math.max(0, Math.min(100, parsed.thirst)) : base.thirst,
      mood: typeof parsed.mood === 'number' ? parsed.mood : base.mood,
      freshness: typeof parsed.freshness === 'number' ? parsed.freshness : base.freshness,
      villageHomeLevel: typeof parsed.villageHomeLevel === 'number' ? Math.max(1, Math.min(3, parsed.villageHomeLevel)) : 1,
      ownedOutfits: Array.isArray(parsed.ownedOutfits) && parsed.ownedOutfits.length > 0
        ? parsed.ownedOutfits
        : base.ownedOutfits,
      ownedVehicles: Array.isArray(parsed.ownedVehicles) ? parsed.ownedVehicles : [],
      ownedProperties: Array.isArray(parsed.ownedProperties) && parsed.ownedProperties.length > 0
        ? parsed.ownedProperties
        : ['village_house'],
      ownedBusinesses: Array.isArray(parsed.ownedBusinesses) ? parsed.ownedBusinesses : [],
      businessLevels:
        parsed.businessLevels && typeof parsed.businessLevels === 'object' ? parsed.businessLevels : {},
      inventory:
        parsed.inventory && typeof parsed.inventory === 'object' ? parsed.inventory : {},
      farmPlots:
        Array.isArray(parsed.farmPlots) && parsed.farmPlots.length === 6
          ? parsed.farmPlots
          : base.farmPlots,
      animalCare:
        parsed.animalCare && typeof parsed.animalCare === 'object'
          ? {
              buffaloFed: !!parsed.animalCare.buffaloFed,
              buffaloProgress: typeof parsed.animalCare.buffaloProgress === 'number' ? parsed.animalCare.buffaloProgress : 100,
              hensFed: !!parsed.animalCare.hensFed,
              hensProgress: typeof parsed.animalCare.hensProgress === 'number' ? parsed.animalCare.hensProgress : 100,
            }
          : base.animalCare,
      jobCounts: parsed.jobCounts && typeof parsed.jobCounts === 'object' ? parsed.jobCounts : {},
      vehiclePositions:
        parsed.vehiclePositions && typeof parsed.vehiclePositions === 'object'
          ? parsed.vehiclePositions
          : {},
    };
  } catch {
    return null;
  }
}

export function writeSave(data: SaveData): void {
  try {
    window.localStorage.setItem(SAVE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors on restricted mobile browsers
  }
}

export function clearSave(): void {
  try {
    window.localStorage.removeItem(SAVE_KEY);
  } catch {
    // Ignore
  }
}

export function hasSavedGame(): boolean {
  return loadSave() !== null;
}
