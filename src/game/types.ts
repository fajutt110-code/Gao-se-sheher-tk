export type ZoneId = 'village' | 'highway' | 'city';

export type WeatherMode = 'clear' | 'breeze' | 'rain';

export type OutfitId =
  | 'village_worn'
  | 'cotton_clean'
  | 'kurta_mustard'
  | 'jummah_green'
  | 'smart_casual'
  | 'denim_street'
  | 'royal_sherwani'
  | 'executive_suit';

export type VehicleType = 'bicycle' | 'motorcycle' | 'rickshaw' | 'car' | 'taxi';

export type PropertyId = 'village_house' | 'city_flat' | 'luxury_villa';

export type BusinessId =
  | 'village_chai_stall'
  | 'village_kiryana_shop'
  | 'village_dairy_farm'
  | 'city_mobile_shop'
  | 'city_bakery_cafe'
  | 'city_fitness_gym'
  | 'kiryana_branch'
  | 'city_pharmacy'
  | 'chai_cafe';

export type JobId =
  | 'construction'
  | 'village_electrician'
  | 'village_mechanic'
  | 'village_taxi'
  | 'factory_worker'
  | 'restaurant_worker'
  | 'shop_employee'
  | 'office_assistant'
  | 'city_pharmacist'
  | 'city_banker'
  | 'city_gym_trainer'
  | 'delivery_rider'
  | 'taxi_driver';

export type ShopPanelType =
  | null
  | 'kiryana'
  | 'supermarket'
  | 'bakery'
  | 'bank'
  | 'sabzi'
  | 'dhaba'
  | 'restaurant'
  | 'bazaar'
  | 'darzi'
  | 'boutique'
  | 'mandi'
  | 'medical'
  | 'fuel'
  | 'farm_plot'
  | 'showroom'
  | 'workshop'
  | 'property_flat'
  | 'property_villa'
  | 'business'
  | 'business_village'
  | 'house_upgrade'
  | 'wardrobe'
  | 'bus_village'
  | 'bus_city';

export type TradeGoodId =
  | 'wheat'
  | 'rice'
  | 'corn'
  | 'mustard'
  | 'potato'
  | 'tomato'
  | 'onion'
  | 'mangoes'
  | 'milk'
  | 'eggs'
  | 'flour'
  | 'sugar'
  | 'cooking_oil'
  | 'daal'
  | 'tea_leaf'
  | 'soap'
  | 'water'
  | 'juice'
  | 'tonic'
  | 'cloth'
  | 'electronics';

export type CropId = 'wheat' | 'rice' | 'corn' | 'mustard' | 'potato' | 'tomato' | 'onion';

export interface CropDef {
  id: CropId;
  name: string;
  localName: string;
  seedCost: number;
  growSeconds: number;
  yieldCount: number;
  plantColor: number;
  ripeColor: number;
  kind: 'grain' | 'veg';
}

export const CROP_DEFS: CropDef[] = [
  { id: 'wheat', name: 'Wheat', localName: 'Gandum', seedCost: 80, growSeconds: 32, yieldCount: 3, plantColor: 0x5c8a32, ripeColor: 0xd4ad42, kind: 'grain' },
  { id: 'rice', name: 'Rice', localName: 'Chawal', seedCost: 110, growSeconds: 38, yieldCount: 3, plantColor: 0x4b9447, ripeColor: 0xbdcb5b, kind: 'grain' },
  { id: 'corn', name: 'Corn', localName: 'Makki', seedCost: 95, growSeconds: 35, yieldCount: 3, plantColor: 0x417a34, ripeColor: 0xe6bf2e, kind: 'grain' },
  { id: 'mustard', name: 'Mustard', localName: 'Sarson', seedCost: 90, growSeconds: 30, yieldCount: 3, plantColor: 0x4c8236, ripeColor: 0xedc81f, kind: 'grain' },
  { id: 'potato', name: 'Potato', localName: 'Aloo', seedCost: 70, growSeconds: 26, yieldCount: 4, plantColor: 0x3b6e2d, ripeColor: 0x9c7a4c, kind: 'veg' },
  { id: 'tomato', name: 'Tomato', localName: 'Tamatar', seedCost: 100, growSeconds: 28, yieldCount: 4, plantColor: 0x38752c, ripeColor: 0xd93829, kind: 'veg' },
  { id: 'onion', name: 'Onion', localName: 'Pyaz', seedCost: 85, growSeconds: 27, yieldCount: 4, plantColor: 0x488240, ripeColor: 0xb3648c, kind: 'veg' },
];

export type FarmPlotStage = 'empty' | 'needs_water' | 'growing' | 'ready';

export interface FarmPlotState {
  stage: FarmPlotStage;
  crop: CropId | null;
  progress: number; // 0..100
}

export interface AnimalCareState {
  buffaloFed: boolean;
  buffaloProgress: number; // 0..100 (ready to milk at 100)
  hensFed: boolean;
  hensProgress: number; // 0..100 (ready to collect eggs at 100)
}

export interface TradeGoodDef {
  id: TradeGoodId;
  name: string;
  shortLabel: string;
  category: 'crop' | 'animal' | 'kiryana' | 'city';
  unit: string;
  /** Buy/sell prices at Village Kiryana / Sabzi Mandi */
  villagePrice: number;
  /** Buy/sell prices at City Wholesale Mandi / Bazaar */
  cityPrice: number;
  availableAt: ('kiryana' | 'supermarket' | 'sabzi' | 'mandi' | 'bazaar' | 'medical' | 'fuel')[];
  description: string;
  useEffect?: {
    energy?: number;
    hunger?: number;
    thirst?: number;
    mood?: number;
    freshness?: number;
    kind?: 'eat' | 'drink' | 'fresh';
    label: string;
  };
}

export const TRADE_GOODS: TradeGoodDef[] = [
  // === Crops & Fresh Vegetables (Grow in Khet, Use at home, or Sell at Sabzi/City Mandi) ===
  { id: 'wheat', name: 'Wheat (Gandum)', shortLabel: 'Gandum', category: 'crop', unit: 'bag', villagePrice: 420, cityPrice: 720, availableAt: ['kiryana', 'mandi'], description: 'Harvest from your khet; sell high in City Mandi.' },
  { id: 'rice', name: 'Rice (Chawal)', shortLabel: 'Chawal', category: 'crop', unit: 'bag', villagePrice: 520, cityPrice: 890, availableAt: ['kiryana', 'supermarket', 'mandi'], description: 'Basmati village paddy in strong city demand.', useEffect: { energy: 25, hunger: 32, mood: 10, kind: 'eat', label: 'Cook Chawal' } },
  { id: 'corn', name: 'Corn (Makki)', shortLabel: 'Makki', category: 'crop', unit: 'bag', villagePrice: 360, cityPrice: 640, availableAt: ['sabzi', 'mandi'], description: 'Sweet village makki for home or mandi.', useEffect: { energy: 18, hunger: 24, mood: 8, kind: 'eat', label: 'Eat Makki' } },
  { id: 'mustard', name: 'Mustard (Sarson)', shortLabel: 'Sarson', category: 'crop', unit: 'bag', villagePrice: 410, cityPrice: 700, availableAt: ['sabzi', 'mandi'], description: 'Golden sarson harvested from village fields.', useEffect: { energy: 22, hunger: 28, mood: 12, kind: 'eat', label: 'Cook Saag' } },
  { id: 'potato', name: 'Potato (Aloo)', shortLabel: 'Aloo', category: 'crop', unit: 'kg', villagePrice: 180, cityPrice: 320, availableAt: ['sabzi', 'supermarket', 'mandi'], description: 'Everyday sabzi from your field.', useEffect: { energy: 18, hunger: 26, mood: 6, kind: 'eat', label: 'Cook Aloo' } },
  { id: 'tomato', name: 'Tomato (Tamatar)', shortLabel: 'Tamatar', category: 'crop', unit: 'kg', villagePrice: 240, cityPrice: 430, availableAt: ['sabzi', 'supermarket', 'mandi'], description: 'Fresh red tomatoes for salan or mandi sale.', useEffect: { energy: 12, hunger: 18, thirst: 10, mood: 8, kind: 'eat', label: 'Eat Fresh' } },
  { id: 'onion', name: 'Onion (Pyaz)', shortLabel: 'Pyaz', category: 'crop', unit: 'kg', villagePrice: 210, cityPrice: 370, availableAt: ['sabzi', 'supermarket', 'mandi'], description: 'Daily kitchen onion crop.', useEffect: { energy: 10, hunger: 14, mood: 4, kind: 'eat', label: 'Use Kitchen' } },
  { id: 'mangoes', name: 'Sindhri Mangoes (Aam)', shortLabel: 'Aam', category: 'crop', unit: 'crate', villagePrice: 560, cityPrice: 980, availableAt: ['sabzi', 'supermarket', 'mandi'], description: 'Sweet orchard mangoes for eating or profit.', useEffect: { energy: 26, hunger: 28, thirst: 22, mood: 20, kind: 'eat', label: 'Eat Aam' } },

  // === Real Animal Products (Buffaloes & Hens) ===
  { id: 'milk', name: 'Fresh Milk (Doodh)', shortLabel: 'Doodh', category: 'animal', unit: 'jug', villagePrice: 280, cityPrice: 520, availableAt: ['kiryana', 'supermarket', 'mandi'], description: 'Milked from your buffaloes — drink or sell.', useEffect: { energy: 30, hunger: 22, thirst: 36, mood: 16, freshness: 10, kind: 'drink', label: 'Drink Doodh' } },
  { id: 'eggs', name: 'Desi Eggs (Anday)', shortLabel: 'Anday', category: 'animal', unit: 'tray', villagePrice: 260, cityPrice: 470, availableAt: ['kiryana', 'supermarket', 'mandi'], description: 'Fresh eggs collected from your hens.', useEffect: { energy: 28, hunger: 30, mood: 12, kind: 'eat', label: 'Fry Anday' } },

  // === Daily Life Kiryana Store & City Supermarket Groceries ===
  { id: 'water', name: 'Water Bottle (Pani)', shortLabel: 'Pani', category: 'kiryana', unit: 'bottle', villagePrice: 25, cityPrice: 60, availableAt: ['kiryana', 'supermarket', 'fuel', 'mandi', 'medical'], description: 'Clean chilled drinking water for instant hydration.', useEffect: { energy: 16, thirst: 70, mood: 8, freshness: 16, kind: 'drink', label: 'Drink Pani' } },
  { id: 'flour', name: 'Atta (Flour Bag)', shortLabel: 'Atta', category: 'kiryana', unit: 'bag', villagePrice: 680, cityPrice: 960, availableAt: ['kiryana', 'supermarket', 'mandi'], description: 'Household wheat flour for daily roti.', useEffect: { energy: 30, hunger: 42, mood: 10, kind: 'eat', label: 'Bake Roti' } },
  { id: 'sugar', name: 'Sugar (Chini)', shortLabel: 'Chini', category: 'kiryana', unit: 'pack', villagePrice: 220, cityPrice: 280, availableAt: ['kiryana', 'supermarket', 'mandi'], description: 'Everyday tea & kitchen sugar.', useEffect: { energy: 16, hunger: 12, thirst: 10, mood: 10, kind: 'drink', label: 'Sweet Tea' } },
  { id: 'cooking_oil', name: 'Cooking Oil / Ghee', shortLabel: 'Oil/Ghee', category: 'kiryana', unit: 'pack', villagePrice: 540, cityPrice: 690, availableAt: ['kiryana', 'supermarket', 'mandi'], description: 'Daily kitchen oil for cooking salan & paratha.', useEffect: { energy: 26, hunger: 34, mood: 10, kind: 'eat', label: 'Cook Meal' } },
  { id: 'daal', name: 'Daal Chana', shortLabel: 'Daal', category: 'kiryana', unit: 'pack', villagePrice: 310, cityPrice: 430, availableAt: ['kiryana', 'supermarket', 'mandi'], description: 'Staple Pakistani lentils for home meals.', useEffect: { energy: 28, hunger: 38, mood: 12, kind: 'eat', label: 'Cook Daal' } },
  { id: 'tea_leaf', name: 'Chai Patti Pack', shortLabel: 'Chai', category: 'kiryana', unit: 'box', villagePrice: 460, cityPrice: 360, availableAt: ['kiryana', 'supermarket', 'mandi', 'bazaar'], description: 'Cheaper in city wholesale; make doodh patti!', useEffect: { energy: 26, thirst: 28, mood: 22, freshness: 14, kind: 'drink', label: 'Make Chai' } },
  { id: 'soap', name: 'Soap & Fresh Pack', shortLabel: 'Sabun', category: 'kiryana', unit: 'pack', villagePrice: 160, cityPrice: 140, availableAt: ['kiryana', 'supermarket', 'medical'], description: 'Daily bath & hygiene pack for freshness.', useEffect: { freshness: 48, mood: 16, energy: 10, kind: 'fresh', label: 'Freshen Up' } },

  // === City Goods & Refreshments ===
  { id: 'juice', name: 'Fresh Juice / Drink', shortLabel: 'Juice', category: 'city', unit: 'bottle', villagePrice: 150, cityPrice: 130, availableAt: ['fuel', 'supermarket', 'mandi', 'kiryana'], description: 'Chilled drink for instant energy, thirst & mood.', useEffect: { energy: 24, hunger: 12, thirst: 48, mood: 18, freshness: 20, kind: 'drink', label: 'Drink' } },
  { id: 'tonic', name: 'Health Tonic', shortLabel: 'Tonic', category: 'city', unit: 'bottle', villagePrice: 220, cityPrice: 240, availableAt: ['medical'], description: 'Carry medicine for instant full refresh.', useEffect: { energy: 55, thirst: 35, freshness: 45, mood: 25, kind: 'drink', label: 'Take Tonic' } },
  { id: 'cloth', name: 'Lawn Fabric Roll', shortLabel: 'Cloth', category: 'city', unit: 'roll', villagePrice: 1950, cityPrice: 1350, availableAt: ['kiryana', 'bazaar'], description: 'Buy cheap in City Bazaar, sell in Village!' },
  { id: 'electronics', name: 'Solar Fan / Phone', shortLabel: 'Phone', category: 'city', unit: 'unit', villagePrice: 4200, cityPrice: 3100, availableAt: ['kiryana', 'bazaar'], description: 'High-margin city trade item.' },
];

export interface OutfitDef {
  id: OutfitId;
  name: string;
  price: number;
  shirtColor: number;
  pantsColor: number;
  accentColor: number;
  shoeColor: number;
  style: 'shalwar' | 'shirt' | 'suit';
  zone: 'village' | 'city';
  description: string;
}

export interface VehicleDef {
  id: VehicleType;
  name: string;
  price: number;
  maxSpeed: number; // m/s
  accel: number;
  turnSpeed: number;
  width: number;
  length: number;
  seatHeight: number;
  color: number;
  description: string;
  unlocksJob?: JobId;
}

export interface FoodDef {
  id: string;
  name: string;
  price: number;
  energy: number;
  hunger: number;
  thirst?: number;
  isDrink?: boolean;
  vendor: 'kiryana' | 'dhaba' | 'restaurant' | 'bakery' | 'supermarket';
}

export interface PropertyDef {
  id: PropertyId;
  name: string;
  zone: ZoneId;
  rentPerDay: number;
  buyPrice: number;
  description: string;
  spawnPos: [number, number, number];
}

export interface BusinessDef {
  id: BusinessId;
  zone: 'village' | 'city';
  name: string;
  cost: number;
  dailyProfit: number;
  description: string;
}

export interface VillageHomeLevelDef {
  level: number;
  name: string;
  upgradeCost: number;
  dailyBill: number;
  perk: string;
}

export const VILLAGE_HOME_LEVELS: VillageHomeLevelDef[] = [
  {
    level: 1,
    name: 'Kacha Mud House',
    upgradeCost: 0,
    dailyBill: 180,
    perk: 'Simple family mud home with low village bills.',
  },
  {
    level: 2,
    name: 'Paka Brick House',
    upgradeCost: 15000,
    dailyBill: 320,
    perk: 'Solid brick facade, awning, gate pillars & rooftop water tank (+Mood on sleep).',
  },
  {
    level: 3,
    name: 'Double-Story Pakka Haveli',
    upgradeCost: 65000,
    dailyBill: 500,
    perk: 'Full 2nd floor room, balcony, green roof & proud village residence.',
  },
];

export interface JobDef {
  id: JobId;
  title: string;
  zone: ZoneId;
  mode?: 'cargo' | 'taxi' | 'service';
  payPerShift: number;
  energyCost: number;
  tasksRequired: number;
  locationLabel: string;
  requiresVehicle?: VehicleType[];
  hint: string;
  pos: [number, number]; // x, z marker for minimap & guide
}

export interface StageDef {
  stage: number;
  title: string;
  goal: string;
}

export const OUTFITS: OutfitDef[] = [
  // === Village Darzi Outfit Shop (Affordable Traditional Wear) ===
  {
    id: 'village_worn',
    name: 'Simple Shalwar Kameez',
    price: 0,
    shirtColor: 0x8b7e6a,
    pantsColor: 0x6f6659,
    accentColor: 0x5c5346,
    shoeColor: 0x3b2a1e,
    style: 'shalwar',
    zone: 'village',
    description: 'Simple everyday village kurta and leather chappals.',
  },
  {
    id: 'cotton_clean',
    name: 'Pressed Cotton Shalwar',
    price: 2200,
    shirtColor: 0xe6e0d2,
    pantsColor: 0xd9d2c3,
    accentColor: 0x2d4a3e,
    shoeColor: 0x4b2f1c,
    style: 'shalwar',
    zone: 'village',
    description: 'Crisp off-white cotton suit with green shawl accent.',
  },
  {
    id: 'kurta_mustard',
    name: 'Desi Mustard Kurta',
    price: 3200,
    shirtColor: 0xc98a2c,
    pantsColor: 0xf0eadc,
    accentColor: 0x5b361a,
    shoeColor: 0x3f2414,
    style: 'shalwar',
    zone: 'village',
    description: 'Festive Punjabi mustard kurta with white shalwar.',
  },
  {
    id: 'jummah_green',
    name: 'Jummah Emerald Suit',
    price: 4500,
    shirtColor: 0x235b44,
    pantsColor: 0xe8e4da,
    accentColor: 0xd4a442,
    shoeColor: 0x2d1d14,
    style: 'suit',
    zone: 'village',
    description: 'Clean emerald suit & golden-trim waistcoat for Jummah.',
  },

  // === City Fashion Boutique (Premium Urban & Designer Wear) ===
  {
    id: 'smart_casual',
    name: 'City Shirt & Chinos',
    price: 8500,
    shirtColor: 0x2d5375,
    pantsColor: 0x383c42,
    accentColor: 0x6e4f2c,
    shoeColor: 0x241f1c,
    style: 'shirt',
    zone: 'city',
    description: 'Collared button-down shirt and tailored city trousers.',
  },
  {
    id: 'denim_street',
    name: 'Urban Denim Jacket',
    price: 12500,
    shirtColor: 0x365b8a,
    pantsColor: 0x212936,
    accentColor: 0xe5e0d5,
    shoeColor: 0xf0eee8,
    style: 'shirt',
    zone: 'city',
    description: 'Modern street-style denim look with crisp sneakers.',
  },
  {
    id: 'royal_sherwani',
    name: 'Designer Prince Coat',
    price: 22000,
    shirtColor: 0x6b1d2f,
    pantsColor: 0xede6d5,
    accentColor: 0xd9a441,
    shoeColor: 0x1d1410,
    style: 'suit',
    zone: 'city',
    description: 'Royal maroon designer prince coat with gold trim.',
  },
  {
    id: 'executive_suit',
    name: 'Executive Waistcoat Suit',
    price: 28000,
    shirtColor: 0xf0ede6,
    pantsColor: 0x1c232d,
    accentColor: 0x212936,
    shoeColor: 0x121214,
    style: 'suit',
    zone: 'city',
    description: 'Sharp charcoal waistcoat over crisp corporate shirt.',
  },
];

export const VEHICLES: VehicleDef[] = [
  {
    id: 'bicycle',
    name: 'Roadster Bicycle',
    price: 3500,
    maxSpeed: 10.5,
    accel: 9,
    turnSpeed: 2.6,
    width: 0.7,
    length: 1.85,
    seatHeight: 0.88,
    color: 0x1e3528,
    description: 'Reliable steel frame cycle for village lanes and local errands.',
  },
  {
    id: 'motorcycle',
    name: '70cc Commuter Bike',
    price: 45000,
    maxSpeed: 22,
    accel: 16,
    turnSpeed: 2.8,
    width: 0.82,
    length: 2.0,
    seatHeight: 0.78,
    color: 0xa12622,
    description: 'Fast, fuel-efficient red motorcycle ideal for city delivery work.',
    unlocksJob: 'delivery_rider',
  },
  {
    id: 'rickshaw',
    name: 'CNG Auto Rickshaw',
    price: 130000,
    maxSpeed: 16,
    accel: 11,
    turnSpeed: 2.4,
    width: 1.4,
    length: 2.7,
    seatHeight: 0.65,
    color: 0x1f6b43,
    description: 'Classic green-and-yellow Pakistani three-wheeler.',
  },
  {
    id: 'car',
    name: 'Compact Hatchback',
    price: 350000,
    maxSpeed: 26,
    accel: 14,
    turnSpeed: 2.1,
    width: 1.85,
    length: 3.85,
    seatHeight: 0.56,
    color: 0xd9dce0,
    description: 'Clean white family hatchback for comfortable GT Road travel.',
  },
  {
    id: 'taxi',
    name: 'City Taxi Sedan',
    price: 480000,
    maxSpeed: 27,
    accel: 14.5,
    turnSpeed: 2.0,
    width: 1.9,
    length: 4.25,
    seatHeight: 0.56,
    color: 0xd9a426,
    description: 'Licensed yellow-and-black cab. Unlocks high-paying Taxi shifts.',
    unlocksJob: 'taxi_driver',
  },
];

export const FOODS: FoodDef[] = [
  // Village affordable everyday food & drinks (sasta khrcha)
  { id: 'roti_dal', name: 'Home Roti, Dal & Pani', price: 0, energy: 30, hunger: 36, thirst: 28, vendor: 'kiryana' },
  { id: 'village_water', name: 'Cool Matka Water', price: 0, energy: 10, hunger: 0, thirst: 65, isDrink: true, vendor: 'kiryana' },
  { id: 'biscuits', name: 'Tea Biscuits Pack', price: 80, energy: 20, hunger: 18, vendor: 'kiryana' },
  { id: 'fruit_crate', name: 'Seasonal Mangoes', price: 180, energy: 32, hunger: 35, thirst: 22, vendor: 'kiryana' },
  { id: 'ration_bag', name: 'Grocery Ration Pack', price: 360, energy: 50, hunger: 60, thirst: 15, vendor: 'kiryana' },
  { id: 'dhaba_water', name: 'Thanda Pani Jug', price: 15, energy: 12, hunger: 0, thirst: 70, isDrink: true, vendor: 'dhaba' },
  { id: 'doodh_patti', name: 'Doodh Patti Chai', price: 60, energy: 32, hunger: 12, thirst: 36, isDrink: true, vendor: 'dhaba' },
  { id: 'aloo_paratha', name: 'Aloo Paratha & Chai', price: 140, energy: 45, hunger: 55, thirst: 26, vendor: 'dhaba' },
  { id: 'chana_naan', name: 'Halwa Puri Plate', price: 180, energy: 55, hunger: 65, thirst: 18, vendor: 'dhaba' },
  // City higher-priced meals & cafes (shehr mein mehnga khrcha)
  { id: 'city_water', name: 'Mineral Water Bottle', price: 70, energy: 14, hunger: 0, thirst: 75, isDrink: true, vendor: 'restaurant' },
  { id: 'chicken_biryani', name: 'Chicken Biryani', price: 650, energy: 60, hunger: 75, thirst: 10, vendor: 'restaurant' },
  { id: 'karahi_naan', name: 'Mutton Karahi Meal', price: 1450, energy: 90, hunger: 100, thirst: 25, vendor: 'restaurant' },
  { id: 'lassi', name: 'Sweet Mango Lassi', price: 320, energy: 38, hunger: 22, thirst: 60, isDrink: true, vendor: 'restaurant' },
  { id: 'bakery_water', name: 'Chilled Water Bottle', price: 60, energy: 12, hunger: 0, thirst: 70, isDrink: true, vendor: 'bakery' },
  { id: 'samosa_chai', name: 'Samosa & Chai', price: 180, energy: 28, hunger: 24, thirst: 32, vendor: 'bakery' },
  { id: 'cake_rusk', name: 'Cake Rusk & Doodh Patti', price: 240, energy: 32, hunger: 26, thirst: 30, vendor: 'bakery' },
  { id: 'fresh_pastry', name: 'Fresh Cream Pastry', price: 320, energy: 34, hunger: 30, vendor: 'bakery' },
  { id: 'chicken_roll', name: 'Chicken Roll Paratha', price: 420, energy: 46, hunger: 52, thirst: 10, vendor: 'bakery' },
  { id: 'club_sandwich', name: 'Club Sandwich & Drink', price: 580, energy: 58, hunger: 62, thirst: 45, vendor: 'bakery' },
  { id: 'super_water', name: 'Cold Water Bottle', price: 60, energy: 12, hunger: 0, thirst: 70, isDrink: true, vendor: 'supermarket' },
  { id: 'super_chips', name: 'Snack Pack & Juice', price: 220, energy: 26, hunger: 24, thirst: 40, vendor: 'supermarket' },
  { id: 'super_icecream', name: 'Kulfi / Ice Cream Cup', price: 260, energy: 32, hunger: 22, thirst: 28, vendor: 'supermarket' },
  { id: 'super_lunchbox', name: 'Ready Biryani Box', price: 620, energy: 58, hunger: 70, thirst: 15, vendor: 'supermarket' },
];

export const PROPERTIES: PropertyDef[] = [
  {
    id: 'village_house',
    name: 'Village Mud House',
    zone: 'village',
    rentPerDay: 0,
    buyPrice: 0,
    description: 'Small family mud-brick home in the village.',
    spawnPos: [-18, 0, 22],
  },
  {
    id: 'city_flat',
    name: 'City Plaza 2nd-Floor Flat',
    zone: 'city',
    rentPerDay: 1500,
    buyPrice: 320000,
    description: 'Furnished upstairs apartment above the shopping street with real stairs.',
    spawnPos: [-24, 3.3, -150],
  },
  {
    id: 'luxury_villa',
    name: 'Greenview Modern Villa',
    zone: 'city',
    rentPerDay: 0,
    buyPrice: 1200000,
    description: 'Gated luxury residence with marble courtyard, fountain, and balcony.',
    spawnPos: [0, 0.2, -238],
  },
];

export const BUSINESSES: BusinessDef[] = [
  // === Village Small Businesses (low investment, steady normal village income) ===
  {
    id: 'village_chai_stall',
    zone: 'village',
    name: 'Village Chai Stall',
    cost: 9000,
    dailyProfit: 900,
    description: 'Roadside doodh patti & paratha stall serving villagers every day.',
  },
  {
    id: 'village_kiryana_shop',
    zone: 'village',
    name: 'Apna Kiryana Shop',
    cost: 22000,
    dailyProfit: 2100,
    description: 'Your own neighborhood grocery store selling flour, sugar & oil.',
  },
  {
    id: 'village_dairy_farm',
    zone: 'village',
    name: 'Village Dairy Farm',
    cost: 45000,
    dailyProfit: 4200,
    description: 'Buffaloes & fresh milk supply earning steady daily village income.',
  },
  // === City Businesses (higher investment, big city profits!) ===
  {
    id: 'city_mobile_shop',
    zone: 'city',
    name: 'City Mobile & Cloth Shop',
    cost: 120000,
    dailyProfit: 11000,
    description: 'Busy bazaar shop selling phones, accessories & lawn fabric.',
  },
  {
    id: 'city_bakery_cafe',
    zone: 'city',
    name: 'City Bakery & Chai Cafe',
    cost: 185000,
    dailyProfit: 16500,
    description: 'Popular city bakery earning strong daily sales from samosas, cakes & chai.',
  },
  {
    id: 'city_fitness_gym',
    zone: 'city',
    name: 'City Fitness Gym Club',
    cost: 290000,
    dailyProfit: 24000,
    description: 'Modern gym membership club with high recurring city income.',
  },
  {
    id: 'kiryana_branch',
    zone: 'city',
    name: 'Supermarket Supply Franchise',
    cost: 420000,
    dailyProfit: 32000,
    description: 'Supplies city supermarkets with flour, rice, oil, dairy & tea.',
  },
  {
    id: 'city_pharmacy',
    zone: 'city',
    name: 'City Pharmacy & Clinic',
    cost: 580000,
    dailyProfit: 42000,
    description: 'Licensed hospital pharmacy & diagnostics serving the whole city.',
  },
  {
    id: 'chai_cafe',
    zone: 'city',
    name: 'Highway Chai & Biryani Cafe',
    cost: 780000,
    dailyProfit: 56000,
    description: 'Famous roadside restaurant empire earning massive daily profits.',
  },
];

export const JOBS: JobDef[] = [
  // === VILLAGE JOBS (Normal, modest village earnings + proper Sawari Taxi!) ===
  {
    id: 'construction',
    title: 'Mistri / Brick Builder',
    zone: 'village',
    mode: 'cargo',
    payPerShift: 1400,
    energyCost: 22,
    tasksRequired: 3,
    locationLabel: 'Brick Site',
    hint: 'Carry red brick bundles from the stack to the village wall.',
    pos: [44, 18],
  },
  {
    id: 'village_electrician',
    title: 'Bijli / Solar Mistri',
    zone: 'village',
    mode: 'service',
    payPerShift: 1650,
    energyCost: 16,
    tasksRequired: 3,
    locationLabel: 'Chowk & Khet',
    hint: 'Inspect & repair village tube-well, solar & street-light boxes.',
    pos: [-2, 24],
  },
  {
    id: 'village_mechanic',
    title: 'Workshop Mechanic',
    zone: 'village',
    mode: 'service',
    payPerShift: 1500,
    energyCost: 18,
    tasksRequired: 3,
    locationLabel: 'Ustad Workshop',
    hint: 'Check & tune bikes, cycles & rickshaws around the village.',
    pos: [38, 34],
  },
  {
    id: 'village_taxi',
    title: 'Gaon ↔ Shehr Taxi / Sawari',
    zone: 'village',
    mode: 'taxi',
    payPerShift: 2800,
    energyCost: 18,
    tasksRequired: 3,
    locationLabel: 'Village Bus Stand',
    hint: 'Pick up NPC passengers & drop them around Village or to City & back!',
    pos: [6, 4],
  },
  // === CITY JOBS (Higher city pay + higher city expenses!) ===
  {
    id: 'shop_employee',
    title: 'Bazaar Shop Employee',
    zone: 'city',
    mode: 'cargo',
    payPerShift: 4800,
    energyCost: 16,
    tasksRequired: 3,
    locationLabel: 'Anarkali Bazaar',
    hint: 'Restock fabric bolts across 3 stalls inside the bazaar.',
    pos: [-28, -222],
  },
  {
    id: 'restaurant_worker',
    title: 'Restaurant Worker',
    zone: 'city',
    mode: 'cargo',
    payPerShift: 5200,
    energyCost: 18,
    tasksRequired: 3,
    locationLabel: 'Biryani House',
    hint: 'Pick up hot biryani trays at the kitchen counter and serve tables.',
    pos: [24, -148],
  },
  {
    id: 'factory_worker',
    title: 'Textile Factory Worker',
    zone: 'city',
    mode: 'cargo',
    payPerShift: 5500,
    energyCost: 22,
    tasksRequired: 4,
    locationLabel: 'Textile Mill',
    hint: 'Move woven cloth bales from the looms to the loading bay.',
    pos: [34, -190],
  },
  {
    id: 'city_gym_trainer',
    title: 'Fitness Gym Trainer',
    zone: 'city',
    mode: 'service',
    payPerShift: 6800,
    energyCost: 18,
    tasksRequired: 3,
    locationLabel: 'Fitness Gym Club',
    hint: 'Check gym equipment & coach members around East City.',
    pos: [52.6, -226],
  },
  {
    id: 'city_pharmacist',
    title: 'Hospital Pharmacy Staff',
    zone: 'city',
    mode: 'service',
    payPerShift: 7200,
    energyCost: 15,
    tasksRequired: 3,
    locationLabel: 'City Hospital',
    hint: 'Deliver medicine checklists between Hospital, Flat & Bazaar.',
    pos: [52.6, -144],
  },
  {
    id: 'office_assistant',
    title: 'Office Assistant',
    zone: 'city',
    mode: 'cargo',
    payPerShift: 8500,
    energyCost: 15,
    tasksRequired: 4,
    locationLabel: 'Business Center',
    hint: 'Collect folders from reception and deliver to office desks.',
    pos: [-26, -190],
  },
  {
    id: 'city_banker',
    title: 'Bank Cash Officer',
    zone: 'city',
    mode: 'service',
    payPerShift: 9800,
    energyCost: 15,
    tasksRequired: 3,
    locationLabel: 'City Bank & ATM',
    hint: 'Collect cash slips & verify ATMs across Business Center & Mart.',
    pos: [52.6, -186],
  },
  {
    id: 'delivery_rider',
    title: 'City Delivery Rider',
    zone: 'city',
    mode: 'cargo',
    payPerShift: 10500,
    energyCost: 20,
    tasksRequired: 3,
    locationLabel: 'Biryani -> City',
    requiresVehicle: ['motorcycle', 'rickshaw', 'car', 'taxi'],
    hint: 'Use a motorcycle or vehicle to deliver hot food across the city.',
    pos: [20, -142],
  },
  {
    id: 'taxi_driver',
    title: 'City Taxi Driver (Shehr ↔ Gaon)',
    zone: 'city',
    mode: 'taxi',
    payPerShift: 16500,
    energyCost: 18,
    tasksRequired: 3,
    locationLabel: 'City Taxi Stand',
    requiresVehicle: ['taxi', 'car', 'rickshaw'],
    hint: 'Pick up waiting passengers & drive them across City or to Village & back!',
    pos: [6, -130],
  },
];

export const STAGES: StageDef[] = [
  { stage: 1, title: 'Ghareeb Gaon Ka Jawan', goal: 'Start your life in the Pakistani village' },
  { stage: 2, title: 'Pehli Kamai (Farm, Dairy ya Job)', goal: 'Harvest crops, milk buffaloes, sell goods, or finish a job' },
  { stage: 3, title: 'Paise Jama Karna', goal: 'Save PKR 2,500+ or upgrade your clothes/cycle' },
  { stage: 4, title: 'Shehar Ka Safar', goal: 'Travel to the City via Bus, Van, or GT Road' },
  { stage: 5, title: 'Shehar Mein Ghar Rent', goal: 'Rent or buy the City Plaza 2nd-floor flat' },
  { stage: 6, title: 'Apni Motorcycle', goal: 'Purchase the 70cc Commuter Bike' },
  { stage: 7, title: 'Behtar City Job', goal: 'Complete any job shift in the City' },
  { stage: 8, title: 'Apni Car', goal: 'Purchase the Hatchback or City Taxi' },
  { stage: 9, title: 'Chhota Business', goal: 'Start your first village or city business' },
  { stage: 10, title: 'Apna Ghar aur Property', goal: 'Own the City Flat or Greenview Modern Villa' },
  { stage: 11, title: 'Business Expansion', goal: 'Expand a business to Level 2 or own both franchises' },
  { stage: 12, title: 'Kamyab Businessman', goal: 'Own Greenview Villa + expanded business + PKR 500k earned' },
];

export const BUS_FARE = 150;
export const VAN_FARE = 280;

export interface ActiveJobState {
  jobId: JobId;
  title: string;
  step: number;
  totalSteps: number;
  carrying: boolean;
  targetLabel: string;
  targetX: number;
  targetZ: number;
  targetY: number;
}

export interface SaveData {
  version: number;
  cash: number;
  bank: number;
  totalEarned: number;
  totalExpenses: number;
  day: number;
  timeOfDay: number; // 0..24
  energy: number; // 0..100
  hunger: number; // 0..100
  thirst: number; // 0..100
  mood: number; // 0..100
  freshness: number; // 0..100
  playerX: number;
  playerY: number;
  playerZ: number;
  playerYaw: number;
  visitedCity: boolean;
  currentOutfit: OutfitId;
  ownedOutfits: OutfitId[];
  ownedVehicles: VehicleType[];
  rentedFlat: boolean;
  villageHomeLevel: number;
  ownedProperties: PropertyId[];
  ownedBusinesses: BusinessId[];
  businessLevels: Partial<Record<BusinessId, number>>;
  inventory: Partial<Record<TradeGoodId, number>>;
  farmPlots: FarmPlotState[];
  animalCare: AnimalCareState;
  jobCounts: Partial<Record<JobId, number>>;
  stage: number;
  weather: WeatherMode;
  vehiclePositions: Partial<Record<VehicleType, [number, number, number, number]>>; // x, y, z, yaw
}

export interface InteractPrompt {
  id: string;
  label: string;
  sublabel?: string;
  kind: 'door' | 'job' | 'shop' | 'sleep' | 'travel' | 'vehicle' | 'wardrobe' | 'life' | 'talk';
}

export interface MinimapMarker {
  x: number;
  z: number;
  label: string;
  kind: 'job' | 'shop' | 'home' | 'bus' | 'vehicle' | 'target';
}

export interface HudSnapshot {
  started: boolean;
  hasSave: boolean;
  cash: number;
  bank: number;
  totalEarned: number;
  totalExpenses: number;
  day: number;
  timeOfDay: number;
  energy: number;
  hunger: number;
  thirst: number;
  mood: number;
  freshness: number;
  fatigueLevel: number; // 0..1 (tired / hungry / thirsty intensity)
  sleepFade: number; // 0..1 eyelids closing/opening overlay
  sleepText: string | null;
  actionAnim: 'none' | 'eat' | 'drink' | 'sleep';
  zone: ZoneId;
  weather: WeatherMode;
  stage: number;
  stageTitle: string;
  stageGoal: string;
  insideBuilding: string | null;
  playerX: number;
  playerZ: number;
  playerYaw: number;
  inVehicle: VehicleType | null;
  vehicleSpeedKmh: number;
  isRunning: boolean;
  muted: boolean;
  currentOutfit: OutfitId;
  ownedOutfits: OutfitId[];
  ownedVehicles: VehicleType[];
  rentedFlat: boolean;
  villageHomeLevel: number;
  ownedProperties: PropertyId[];
  ownedBusinesses: BusinessId[];
  businessLevels: Partial<Record<BusinessId, number>>;
  inventory: Partial<Record<TradeGoodId, number>>;
  farmPlots: FarmPlotState[];
  activePlotIndex: number | null;
  animalCare: AnimalCareState;
  jobCounts: Partial<Record<JobId, number>>;
  activeJob: ActiveJobState | null;
  trackedLabel: string | null;
  targetDistanceM: number | null;
  interactPrompt: InteractPrompt | null;
  vehiclePrompt: string | null;
  openPanel: ShopPanelType;
  toast: { id: number; text: string; tone: 'neutral' | 'gain' | 'warn' } | null;
  markers: MinimapMarker[];
}
