import React, { useEffect, useState } from 'react';
import { ArrowLeft, X } from 'lucide-react';
import {
  BUS_FARE,
  BUSINESSES,
  BusinessId,
  CROP_DEFS,
  CropId,
  FOODS,
  HudSnapshot,
  OUTFITS,
  OutfitId,
  PROPERTIES,
  TRADE_GOODS,
  TradeGoodId,
  VAN_FARE,
  VEHICLES,
  VehicleType,
  VILLAGE_HOME_LEVELS,
} from '../game/types';

type TradeVendor = 'kiryana' | 'supermarket' | 'sabzi' | 'mandi' | 'bazaar' | 'medical' | 'fuel';

interface ShopPanelProps {
  snap: HudSnapshot;
  onClose: () => void;
  onBuyFood: (id: string) => void;
  onBuyOutfit: (id: OutfitId) => void;
  onBuyVehicle: (type: VehicleType) => void;
  onBuyGood: (goodId: TradeGoodId, vendor: TradeVendor) => void;
  onSellGood: (goodId: TradeGoodId, vendor: TradeVendor) => void;
  onSellAllGoods: (vendor: TradeVendor) => void;
  onUseItem: (goodId: TradeGoodId) => void;
  onPlantCrop: (plotIndex: number, cropId: CropId) => void;
  onFuelRefresh: () => void;
  onMedicalCheckup: () => void;
  onDeposit: (amt: number) => void;
  onWithdraw: (amt: number) => void;
  onRentFlat: () => void;
  onUpgradeVillageHome: () => void;
  onBuyProperty: (id: 'city_flat' | 'luxury_villa') => void;
  onBuyBusiness: (id: BusinessId) => void;
  onExpandBusiness: (id: BusinessId) => void;
  onServiceWorkshop: () => void;
  onTravel: (dest: 'city' | 'village', mode: 'bus' | 'van') => void;
}

export const ShopPanel: React.FC<ShopPanelProps> = ({
  snap,
  onClose,
  onBuyFood,
  onBuyOutfit,
  onBuyVehicle,
  onBuyGood,
  onSellGood,
  onSellAllGoods,
  onUseItem,
  onPlantCrop,
  onFuelRefresh,
  onMedicalCheckup,
  onDeposit,
  onWithdraw,
  onRentFlat,
  onUpgradeVillageHome,
  onBuyProperty,
  onBuyBusiness,
  onExpandBusiness,
  onServiceWorkshop,
  onTravel,
}) => {
  const panel = snap.openPanel;
  const [subTab, setSubTab] = useState<'trade' | 'extra' | 'sell'>('trade');

  useEffect(() => {
    setSubTab('trade');
  }, [panel]);

  if (!panel) return null;

  let title = '';
  let subtitle = '';
  if (panel === 'farm_plot') {
    const plotNum = (snap.activePlotIndex ?? 0) + 1;
    title = `Apna Khet — Plot ${plotNum}`;
    subtitle = 'Choose seeds to plant (Beejna), then give water (Pani) & harvest when ripe';
  } else if (panel === 'kiryana') {
    title = 'Kiryana Store';
    subtitle = 'Daily household groceries (Atta, Chini, Oil, Daal, Chai, Sabun), milk, eggs & snacks';
  } else if (panel === 'supermarket') {
    title = 'City Supermarket';
    subtitle = 'Full city mart — groceries, fresh dairy, sabzi, snacks & sell village goods';
  } else if (panel === 'bakery') {
    title = 'City Bakery & Chai Cafe';
    subtitle = 'Fresh samosa, cake rusk, cream pastry, roll paratha & club sandwich';
  } else if (panel === 'bank') {
    title = 'City Bank & ATM';
    subtitle = 'Save your earnings safely, withdraw cash & track daily bills vs profits';
  } else if (panel === 'sabzi') {
    title = 'Sabzi Mandi';
    subtitle = 'Buy or sell fresh village crops, vegetables & seasonal mangoes';
  } else if (panel === 'medical') {
    title = 'Hospital & Pharmacy';
    subtitle = 'Instant doctor checkup or buy health tonic & hygiene pack for your bag';
  } else if (panel === 'fuel') {
    title = 'GT Fuel & Mart';
    subtitle = 'Petrol pit-stop refresh & chilled drinks for the road';
  } else if (panel === 'mandi') {
    title = 'City Wholesale Mandi';
    subtitle = 'Sell village crops, milk & eggs for big city profit';
  } else if (panel === 'dhaba') {
    title = 'Chai Dhaba';
    subtitle = 'Fresh doodh patti & warm paratha';
  } else if (panel === 'restaurant') {
    title = 'Biryani House';
    subtitle = 'Full city meals for energy & hunger';
  } else if (panel === 'darzi') {
    title = 'Darzi Outfit Shop (Village)';
    subtitle = 'Affordable traditional shalwar kameez, kurta & Jummah suits';
  } else if (panel === 'boutique') {
    title = 'City Fashion Boutique';
    subtitle = 'Modern city shirts, denim jackets, designer prince coats & executive suits';
  } else if (panel === 'bazaar' || panel === 'wardrobe') {
    title = panel === 'wardrobe' ? 'My Home Wardrobe' : 'Anarkali Bazaar';
    subtitle =
      panel === 'wardrobe'
        ? 'Wear any outfit you own (buy more at Village Darzi or City Boutique)'
        : 'Buy & sell wholesale cloth, tea, electronics & city outfits';
  } else if (panel === 'showroom') {
    title = 'Motor Showroom';
    subtitle = 'Purchase vehicles to drive across the world';
  } else if (panel === 'workshop') {
    title = 'Workshop & Auto Garage';
    subtitle = 'Buy cycle, bike, rickshaw or small car, summon ride & tune-up';
  } else if (panel === 'property_flat') {
    title = 'City Plaza Apartment';
    subtitle = 'Rent first (PKR 1,500/day), then buy when ready';
  } else if (panel === 'property_villa') {
    title = 'Greenview Modern Villa';
    subtitle = 'Final residence for Stage 12';
  } else if (panel === 'house_upgrade') {
    title = 'Upgrade Village Home';
    subtitle = 'Turn your Kacha Mud House into a Paka Brick House & Double-Story Haveli';
  } else if (panel === 'business_village') {
    title = 'Village Small Businesses';
    subtitle = 'Unlock & expand your own village chai stall, kiryana & dairy farm';
  } else if (panel === 'business') {
    title = 'City Businesses & Franchises';
    subtitle = 'Buy and expand city shops for big daily passive income';
  } else if (panel === 'bus_village') {
    title = 'Village Bus Stop';
    subtitle = 'Choose transport to travel to the Pakistani City';
  } else if (panel === 'bus_city') {
    title = 'City Bus Stand';
    subtitle = 'Choose transport to return to the Village';
  }

  const isTradeVendor =
    panel === 'kiryana' ||
    panel === 'supermarket' ||
    panel === 'sabzi' ||
    panel === 'mandi' ||
    panel === 'bazaar' ||
    panel === 'medical' ||
    panel === 'fuel';
  const tradeVendor: TradeVendor | null = isTradeVendor ? panel : null;
  const totalBagItems = TRADE_GOODS.reduce((sum, g) => sum + (snap.inventory[g.id] ?? 0), 0);

  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center bg-[#090c10]/72 p-4">
      <div className="w-full max-w-[700px] max-h-[86%] bg-[#14181f] border border-white/15 rounded-xl flex flex-col overflow-hidden">
        <div className="flex items-center justify-between gap-3 px-4 py-2.5 border-b border-white/10">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={onClose}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#d9a441]/18 border border-[#d9a441]/55 text-[#ffd97d] text-xs font-semibold hover:bg-[#d9a441]/30 active:scale-[0.97] whitespace-nowrap shrink-0 cursor-pointer"
              aria-label="Back to gameplay"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back
            </button>
            <div className="min-w-0">
              <h2 className="font-display text-xl sm:text-2xl font-bold text-[#f5f3ee] leading-none truncate">{title}</h2>
              <p className="text-[11px] text-[#b8b3a8] mt-0.5 truncate">{subtitle}</p>
            </div>
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            <span className="text-xs font-semibold text-[#e5b852] tabular-nums whitespace-nowrap">
              PKR {snap.cash.toLocaleString()}
            </span>
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 flex items-center justify-center rounded-lg bg-white/8 text-[#f2efe8] hover:bg-white/18 cursor-pointer"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {(panel === 'kiryana' || panel === 'supermarket') && (
          <div className="flex items-center justify-between gap-2 px-5 py-2.5 bg-[#11151b] border-b border-white/8">
            <div className="flex items-center gap-1 bg-[#1b212b] p-1 rounded-lg">
              <button
                onClick={() => setSubTab('trade')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md whitespace-nowrap cursor-pointer ${
                  subTab === 'trade' ? 'bg-[#d9a441] text-[#141618]' : 'text-[#c9c3b6] hover:text-white'
                }`}
              >
                {panel === 'kiryana' ? 'Daily Kiryana' : 'Daily Groceries'}
              </button>
              <button
                onClick={() => setSubTab('extra')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md whitespace-nowrap cursor-pointer ${
                  subTab === 'extra' ? 'bg-[#d9a441] text-[#141618]' : 'text-[#c9c3b6] hover:text-white'
                }`}
              >
                {panel === 'kiryana' ? 'Fresh Snacks' : 'City Snacks'}
              </button>
              <button
                onClick={() => setSubTab('sell')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md whitespace-nowrap cursor-pointer ${
                  subTab === 'sell' ? 'bg-[#2a6b49] text-[#f2fff7]' : 'text-[#c9c3b6] hover:text-white'
                }`}
              >
                Sell Bag{totalBagItems > 0 ? ` (${totalBagItems})` : ''}
              </button>
            </div>
            {subTab === 'sell' && totalBagItems > 0 && (
              <button
                onClick={() => onSellAllGoods(panel)}
                className="px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-[#2a6b49] text-[#f2fff7] hover:bg-[#358259] whitespace-nowrap cursor-pointer"
              >
                Sell All Bag ({totalBagItems})
              </button>
            )}
          </div>
        )}

        {panel === 'bazaar' && (
          <div className="flex items-center justify-between gap-2 px-5 py-2.5 bg-[#11151b] border-b border-white/8">
            <div className="flex items-center gap-1 bg-[#1b212b] p-1 rounded-lg">
              <button
                onClick={() => setSubTab('trade')}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-md whitespace-nowrap cursor-pointer ${
                  subTab === 'trade' ? 'bg-[#d9a441] text-[#141618]' : 'text-[#c9c3b6] hover:text-white'
                }`}
              >
                Buy / Sell Goods{totalBagItems > 0 ? ` (${totalBagItems})` : ''}
              </button>
              <button
                onClick={() => setSubTab('extra')}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-md whitespace-nowrap cursor-pointer ${
                  subTab === 'extra' ? 'bg-[#d9a441] text-[#141618]' : 'text-[#c9c3b6] hover:text-white'
                }`}
              >
                Clothes
              </button>
            </div>
            {subTab === 'trade' && totalBagItems > 0 && (
              <button
                onClick={() => onSellAllGoods('bazaar')}
                className="px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-[#2a6b49] text-[#f2fff7] hover:bg-[#358259] whitespace-nowrap cursor-pointer"
              >
                Sell All Bag ({totalBagItems})
              </button>
            )}
          </div>
        )}

        <div className="p-4 overflow-y-auto menu-scroll space-y-2.5">
          {/* === REAL INTERACTIVE FARMING: PLANT SEEDS (BEEJNA) === */}
          {panel === 'farm_plot' && snap.activePlotIndex !== null && (
            <div className="space-y-2">
              {CROP_DEFS.map((crop) => {
                const tradeDef = TRADE_GOODS.find((g) => g.id === crop.id);
                const cityRate = tradeDef?.cityPrice ?? 0;
                const villageRate = tradeDef?.villagePrice ?? 0;
                const totalCity = cityRate * crop.yieldCount;
                return (
                  <div
                    key={crop.id}
                    className="flex items-center justify-between gap-3 px-4 py-3 bg-[#1c222c] border border-white/8 rounded-lg"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className="w-8 h-8 rounded border border-white/20 shrink-0"
                        style={{ backgroundColor: `#${crop.ripeColor.toString(16).padStart(6, '0')}` }}
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-[#f5f3ee]">
                            {crop.name} ({crop.localName})
                          </span>
                          <span className="text-[10px] font-semibold uppercase tracking-wide text-[#9ce0b9]">
                            {crop.kind === 'veg' ? 'Sabzi' : 'Fasal'}
                          </span>
                        </div>
                        <div className="text-xs text-[#b8b3a8] mt-0.5 tabular-nums">
                          {crop.growSeconds}s grow · Yield: +{crop.yieldCount} · Village: PKR {villageRate} · City: PKR {cityRate} each (Total {totalCity.toLocaleString()})
                        </div>
                      </div>
                    </div>
                    <button
                      onClick={() => onPlantCrop(snap.activePlotIndex!, crop.id)}
                      className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#2a6b49] text-[#f2fff7] hover:bg-[#358259] whitespace-nowrap cursor-pointer tabular-nums"
                    >
                      Beej · PKR {crop.seedCost}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {/* === BUS / VAN TRAVEL === */}
          {(panel === 'bus_village' || panel === 'bus_city') && (() => {
            const dest = panel === 'bus_village' ? 'city' : 'village';
            const destLabel = dest === 'city' ? 'City Bus Stand' : 'Village Bus Stop';
            return (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-4 px-4 py-3.5 bg-[#1c222c] border border-white/8 rounded-lg">
                  <div>
                    <div className="text-sm font-semibold text-[#f5f3ee]">Local Bus to {destLabel}</div>
                    <div className="text-xs text-[#b8b3a8] mt-0.5">Standard public coach along GT Road</div>
                  </div>
                  <button
                    onClick={() => onTravel(dest, 'bus')}
                    className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#d9a441] text-[#141618] hover:bg-[#e7b552] whitespace-nowrap cursor-pointer tabular-nums"
                  >
                    PKR {BUS_FARE}
                  </button>
                </div>
                <div className="flex items-center justify-between gap-4 px-4 py-3.5 bg-[#1c222c] border border-white/8 rounded-lg">
                  <div>
                    <div className="text-sm font-semibold text-[#f5f3ee]">Hiace Express Van to {destLabel}</div>
                    <div className="text-xs text-[#b8b3a8] mt-0.5">Faster comfortable intercity passenger van</div>
                  </div>
                  <button
                    onClick={() => onTravel(dest, 'van')}
                    className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#2a6b49] text-[#f2fff7] hover:bg-[#358259] whitespace-nowrap cursor-pointer tabular-nums"
                  >
                    PKR {VAN_FARE}
                  </button>
                </div>
              </div>
            );
          })()}

          {/* === MEDICAL CLINIC INSTANT CHECKUP === */}
          {panel === 'medical' && (
            <div className="flex items-center justify-between gap-4 px-4 py-3.5 bg-[#162926] border border-[#4fd1c5]/40 rounded-lg">
              <div>
                <div className="text-sm font-semibold text-[#f5f3ee]">Instant Clinic Checkup &amp; Tonic</div>
                <div className="text-xs text-[#b8ebe5] mt-0.5">
                  Full Energy (100%), Full Freshness (100%) &amp; +25 Mood immediately
                </div>
              </div>
              <button
                onClick={onMedicalCheckup}
                className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#4fd1c5] text-[#0b1f1e] hover:bg-[#6ae0d5] whitespace-nowrap cursor-pointer tabular-nums"
              >
                PKR {snap.zone === 'city' ? '350' : '150'}
              </button>
            </div>
          )}

          {/* === GT FUEL STATION PIT-STOP === */}
          {panel === 'fuel' && (
            <div className="flex items-center justify-between gap-4 px-4 py-3.5 bg-[#1c2630] border border-[#38bdf8]/40 rounded-lg">
              <div>
                <div className="text-sm font-semibold text-[#f5f3ee]">Petrol Top-Up &amp; Pit-Stop Refresh</div>
                <div className="text-xs text-[#b7dff7] mt-0.5">
                  Service your journey on GT Road (+35 Energy, +25 Freshness)
                </div>
              </div>
              <button
                onClick={onFuelRefresh}
                className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#38bdf8] text-[#091e2a] hover:bg-[#5ecbff] whitespace-nowrap cursor-pointer tabular-nums"
              >
                PKR 320
              </button>
            </div>
          )}

          {/* === CITY BANK & ATM === */}
          {panel === 'bank' && (() => {
            const homeDef =
              VILLAGE_HOME_LEVELS.find((h) => h.level === (snap.villageHomeLevel ?? 1)) ??
              VILLAGE_HOME_LEVELS[0];
            const rentPerDay =
              snap.rentedFlat && !snap.ownedProperties.includes('city_flat') ? 1500 : 0;
            const cityBill =
              snap.rentedFlat ||
              snap.ownedProperties.includes('city_flat') ||
              snap.ownedProperties.includes('luxury_villa')
                ? 950
                : 0;
            const dailyBizProfit = snap.ownedBusinesses.reduce((acc, id) => {
              const base = BUSINESSES.find((b) => b.id === id)?.dailyProfit ?? 0;
              const lv = snap.businessLevels[id] ?? 1;
              return acc + base * lv;
            }, 0);
            const netDaily = dailyBizProfit - (homeDef.dailyBill + cityBill + rentPerDay);
            return (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-[#1c222c] border border-white/8 rounded-lg p-3.5">
                    <div className="text-[11px] text-[#b8b3a8]">Cash on Hand</div>
                    <div className="font-display text-2xl font-bold text-[#e5b852] mt-0.5 tabular-nums">
                      PKR {snap.cash.toLocaleString()}
                    </div>
                  </div>
                  <div className="bg-[#1c222c] border border-white/8 rounded-lg p-3.5">
                    <div className="text-[11px] text-[#b8b3a8]">Bank Savings</div>
                    <div className="font-display text-2xl font-bold text-[#5bc489] mt-0.5 tabular-nums">
                      PKR {snap.bank.toLocaleString()}
                    </div>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-[#1c222c] border border-white/8 rounded-lg p-3.5 space-y-2">
                    <div className="text-xs font-semibold text-[#f5f3ee]">Deposit Cash to Bank</div>
                    <div className="flex flex-wrap gap-1.5">
                      {[1000, 5000, 25000, 100000].map((amt) => (
                        <button
                          key={amt}
                          onClick={() => onDeposit(amt)}
                          className="px-3 py-1.5 text-xs font-semibold rounded-md bg-[#254d38] text-[#eefcf4] hover:bg-[#31664a] cursor-pointer tabular-nums"
                        >
                          +{amt >= 1000 ? `${amt / 1000}k` : amt}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="bg-[#1c222c] border border-white/8 rounded-lg p-3.5 space-y-2">
                    <div className="text-xs font-semibold text-[#f5f3ee]">Withdraw ATM Cash</div>
                    <div className="flex flex-wrap gap-1.5">
                      {[1000, 5000, 25000, 100000].map((amt) => (
                        <button
                          key={amt}
                          onClick={() => onWithdraw(amt)}
                          className="px-3 py-1.5 text-xs font-semibold rounded-md bg-[#2c3442] text-[#f5f3ee] hover:bg-[#3a4556] cursor-pointer tabular-nums"
                        >
                          -{amt >= 1000 ? `${amt / 1000}k` : amt}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
                <div className="bg-[#1c222c] border border-white/8 rounded-lg p-3.5 text-xs text-[#c7c2b6] space-y-1 tabular-nums">
                  <div className="flex justify-between">
                    <span>Daily Living Bills + Rent</span>
                    <span className="text-[#e2876d]">-PKR {(homeDef.dailyBill + cityBill + rentPerDay).toLocaleString()}/day</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Daily Business Profit</span>
                    <span className="text-[#5bc489]">+PKR {dailyBizProfit.toLocaleString()}/day</span>
                  </div>
                  <div className="flex justify-between pt-1.5 border-t border-white/10 font-semibold">
                    <span className="text-[#f5f3ee]">Estimated Net Daily</span>
                    <span className={netDaily >= 0 ? 'text-[#5bc489]' : 'text-[#e2876d]'}>
                      {netDaily >= 0 ? '+' : ''}PKR {netDaily.toLocaleString()}/day
                    </span>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* === TRADING / DAILY KIRYANA / SUPERMARKET / SABZI / MANDI / BAZAAR / MEDICAL / FUEL GOODS === */}
          {tradeVendor &&
            (panel === 'mandi' ||
              panel === 'sabzi' ||
              panel === 'medical' ||
              panel === 'fuel' ||
              subTab === 'trade' ||
              subTab === 'sell') &&
            (() => {
              const isVillage = tradeVendor === 'kiryana' || tradeVendor === 'sabzi';
              const isSellOnly = (panel === 'kiryana' || panel === 'supermarket') && subTab === 'sell';
              const visibleGoods = isSellOnly
                ? TRADE_GOODS.filter((g) => (snap.inventory[g.id] ?? 0) > 0)
                : TRADE_GOODS.filter(
                    (g) =>
                      g.availableAt.includes(tradeVendor) ||
                      (panel !== 'medical' && panel !== 'fuel' && (snap.inventory[g.id] ?? 0) > 0)
                  );

              return (
                <div className="space-y-2.5">
                  {(panel === 'mandi' || panel === 'sabzi') && totalBagItems > 0 && (
                    <div className="flex items-center justify-between px-4 py-2.5 bg-[#182920] border border-[#3ea66b]/35 rounded-lg">
                      <span className="text-xs text-[#c7f2d8]">
                        You have <strong className="tabular-nums">{totalBagItems}</strong> items in your bag ready to sell or use.
                      </span>
                      <button
                        onClick={() => onSellAllGoods(tradeVendor)}
                        className="px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-[#2a6b49] text-[#f2fff7] hover:bg-[#358259] whitespace-nowrap cursor-pointer"
                      >
                        Sell All Bag
                      </button>
                    </div>
                  )}

                  {isSellOnly && visibleGoods.length === 0 && (
                    <div className="px-4 py-6 bg-[#1c222c] border border-white/8 rounded-lg text-center text-xs text-[#b8b3a8]">
                      Your bag is empty. Harvest crops from Apna Khet, milk buffaloes, collect eggs, or buy groceries first.
                    </div>
                  )}

                  {visibleGoods.map((g) => {
                    const qty = snap.inventory[g.id] ?? 0;
                    const unitPrice = isVillage ? g.villagePrice : g.cityPrice;
                    const otherPrice = isVillage ? g.cityPrice : g.villagePrice;
                    const otherLabel = isVillage ? 'City' : 'Village';
                    const margin = otherPrice - unitPrice;
                    const stockedHere = !isSellOnly && g.availableAt.includes(tradeVendor);
                    return (
                      <div
                        key={g.id}
                        className="flex items-center justify-between gap-3 px-4 py-3 bg-[#1c222c] border border-white/8 rounded-lg"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-sm font-semibold text-[#f5f3ee]">{g.name}</span>
                            {qty > 0 && (
                              <span className="text-[11px] font-semibold text-[#8be0ad] tabular-nums">
                                Bag: {qty}
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-[#b8b3a8] mt-0.5 tabular-nums">
                            Here: PKR {unitPrice.toLocaleString()}/{g.unit} · {otherLabel}: PKR {otherPrice.toLocaleString()}
                            {margin > 0 ? (
                              <span className="text-[#69d295]"> (+{margin.toLocaleString()} in {otherLabel})</span>
                            ) : margin < 0 ? (
                              <span className="text-[#f0c36d]"> (Best to sell here)</span>
                            ) : null}
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0 flex-wrap justify-end">
                          {qty > 0 && g.useEffect && (
                            <button
                              onClick={() => onUseItem(g.id)}
                              className="px-2.5 py-2 text-[11px] font-semibold rounded-lg bg-[#285a7d] text-[#eef8ff] hover:bg-[#316d96] whitespace-nowrap cursor-pointer"
                            >
                              {g.useEffect.label}
                            </button>
                          )}
                          {qty > 0 && (panel !== 'medical' && panel !== 'fuel') && (
                            <button
                              onClick={() => onSellGood(g.id, tradeVendor)}
                              className="px-3 py-2 text-xs font-semibold rounded-lg bg-[#2a6b49] text-[#f2fff7] hover:bg-[#358259] whitespace-nowrap cursor-pointer tabular-nums"
                            >
                              Sell +{unitPrice.toLocaleString()}
                            </button>
                          )}
                          {stockedHere && (
                            <button
                              onClick={() => onBuyGood(g.id, tradeVendor)}
                              className="px-3 py-2 text-xs font-semibold rounded-lg bg-[#d9a441] text-[#141618] hover:bg-[#e7b552] whitespace-nowrap cursor-pointer tabular-nums"
                            >
                              Buy {unitPrice.toLocaleString()}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              );
            })()}

          {(((panel === 'kiryana' || panel === 'supermarket') && subTab === 'extra') ||
            panel === 'dhaba' ||
            panel === 'restaurant' ||
            panel === 'bakery') &&
            FOODS.filter((f) => f.vendor === panel).map((food) => (
              <div
                key={food.id}
                className="flex items-center justify-between gap-4 px-4 py-3 bg-[#1c222c] border border-white/8 rounded-lg"
              >
                <div>
                  <div className="text-sm font-semibold text-[#f5f3ee]">{food.name}</div>
                  <div className="text-xs text-[#b8b3a8] mt-0.5 tabular-nums">
                    +{food.energy} Energy
                    {food.hunger > 0 ? ` · +${food.hunger} Khana` : ''}
                    {food.thirst ? ` · +${food.thirst} Pani` : ''}
                  </div>
                </div>
                <button
                  onClick={() => onBuyFood(food.id)}
                  className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#d9a441] text-[#141618] hover:bg-[#e7b552] whitespace-nowrap cursor-pointer tabular-nums"
                >
                  {food.price === 0 ? (food.isDrink ? 'Drink Free' : 'Eat Free') : `PKR ${food.price.toLocaleString()}`}
                </button>
              </div>
            ))}

          {(panel === 'darzi' || panel === 'boutique' || (panel === 'bazaar' && subTab === 'extra') || panel === 'wardrobe') &&
            OUTFITS.filter((o) => {
              if (panel === 'darzi') return o.zone === 'village';
              if (panel === 'boutique' || panel === 'bazaar') return o.zone === 'city';
              return true; // Home wardrobe shows all outfits (owned first)
            })
              .sort((a, b) => {
                if (panel !== 'wardrobe') return a.price - b.price;
                const ao = snap.ownedOutfits.includes(a.id) ? 0 : 1;
                const bo = snap.ownedOutfits.includes(b.id) ? 0 : 1;
                return ao - bo || a.price - b.price;
              })
              .map((o) => {
                const owned = snap.ownedOutfits.includes(o.id);
                const active = snap.currentOutfit === o.id;
                return (
                  <div
                    key={o.id}
                    className="flex items-center justify-between gap-4 px-4 py-3 bg-[#1c222c] border border-white/8 rounded-lg"
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className="w-8 h-8 rounded border border-white/20 shrink-0"
                        style={{
                          background: `linear-gradient(135deg, #${o.shirtColor.toString(16).padStart(6, '0')} 58%, #${o.accentColor.toString(16).padStart(6, '0')} 58%)`,
                        }}
                      />
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-[#f5f3ee]">{o.name}</span>
                          {panel === 'wardrobe' && (
                            <span className="text-[10px] text-[#b8b3a8]">
                              {o.zone === 'village' ? 'Village' : 'City'}
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-[#b8b3a8]">{o.description}</div>
                      </div>
                    </div>
                    <button
                      onClick={() => onBuyOutfit(o.id)}
                      disabled={active}
                      className={`px-4 py-2 text-xs font-semibold rounded-lg whitespace-nowrap tabular-nums ${
                        active
                          ? 'bg-white/10 text-[#9b968c]'
                          : owned
                            ? 'bg-[#2a6b49] text-[#f2fff7] hover:bg-[#358259] cursor-pointer'
                            : 'bg-[#d9a441] text-[#141618] hover:bg-[#e7b552] cursor-pointer'
                      }`}
                    >
                      {active ? 'Wearing' : owned ? 'Wear' : `PKR ${o.price.toLocaleString()}`}
                    </button>
                  </div>
                );
              })}

          {panel === 'workshop' && (() => {
            const workshopVehicles: VehicleType[] = ['bicycle', 'motorcycle', 'rickshaw', 'car'];
            return (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-4 px-4 py-3 bg-[#1c222c] border border-white/8 rounded-lg">
                  <div>
                    <div className="text-sm font-semibold text-[#f5f3ee]">Vehicle Service &amp; Energy Refresh</div>
                    <div className="text-xs text-[#b8b3a8] mt-0.5">
                      Tune up your latest ride, park it outside &amp; restore +35 Energy
                    </div>
                  </div>
                  <button
                    onClick={onServiceWorkshop}
                    className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#2a6b49] text-[#f2fff7] hover:bg-[#358259] whitespace-nowrap cursor-pointer tabular-nums"
                  >
                    PKR 200
                  </button>
                </div>
                {workshopVehicles.map((vt) => {
                  const v = VEHICLES.find((item) => item.id === vt)!;
                  const owned = snap.ownedVehicles.includes(vt);
                  return (
                    <div
                      key={vt}
                      className="flex items-center justify-between gap-4 px-4 py-3 bg-[#1c222c] border border-white/8 rounded-lg"
                    >
                      <div>
                        <div className="text-sm font-semibold text-[#f5f3ee]">{v.name}</div>
                        <div className="text-xs text-[#b8b3a8] mt-0.5">
                          {v.description} · Top {Math.round(v.maxSpeed * 3.6)} km/h
                        </div>
                      </div>
                      <button
                        onClick={() => onBuyVehicle(vt)}
                        className={`px-4 py-2 text-xs font-semibold rounded-lg whitespace-nowrap cursor-pointer tabular-nums ${
                          owned
                            ? 'bg-[#2a6b49] text-[#f2fff7] hover:bg-[#358259]'
                            : 'bg-[#d9a441] text-[#141618] hover:bg-[#e7b552]'
                        }`}
                      >
                        {owned ? 'Summon Outside' : `PKR ${v.price.toLocaleString()}`}
                      </button>
                    </div>
                  );
                })}
              </div>
            );
          })()}

          {panel === 'showroom' &&
            VEHICLES.map((v) => {
              const owned = snap.ownedVehicles.includes(v.id);
              return (
                <div
                  key={v.id}
                  className="flex items-center justify-between gap-4 px-4 py-3 bg-[#1c222c] border border-white/8 rounded-lg"
                >
                  <div>
                    <div className="text-sm font-semibold text-[#f5f3ee]">{v.name}</div>
                    <div className="text-xs text-[#b8b3a8] mt-0.5">
                      {v.description} · Top {Math.round(v.maxSpeed * 3.6)} km/h
                    </div>
                  </div>
                  <button
                    onClick={() => onBuyVehicle(v.id)}
                    className={`px-4 py-2 text-xs font-semibold rounded-lg whitespace-nowrap cursor-pointer tabular-nums ${
                      owned
                        ? 'bg-[#2a6b49] text-[#f2fff7] hover:bg-[#358259]'
                        : 'bg-[#d9a441] text-[#141618] hover:bg-[#e7b552]'
                    }`}
                  >
                    {owned ? 'Summon Outside' : `PKR ${v.price.toLocaleString()}`}
                  </button>
                </div>
              );
            })}

          {panel === 'property_flat' && (() => {
            const flat = PROPERTIES.find((p) => p.id === 'city_flat')!;
            const owned = snap.ownedProperties.includes('city_flat');
            return (
              <div className="space-y-3">
                <div className="px-4 py-3 bg-[#1c222c] border border-white/8 rounded-lg text-sm text-[#d9d4c9]">
                  {flat.description}
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    onClick={onRentFlat}
                    disabled={owned || snap.rentedFlat}
                    className={`px-4 py-3 rounded-lg text-xs font-semibold tabular-nums ${
                      owned || snap.rentedFlat
                        ? 'bg-white/10 text-[#9c968b]'
                        : 'bg-[#285a7d] text-white hover:bg-[#316d96] cursor-pointer'
                    }`}
                  >
                    {owned
                      ? 'Owned'
                      : snap.rentedFlat
                        ? 'Currently Renting'
                        : `Rent · PKR ${flat.rentPerDay}/day`}
                  </button>
                  <button
                    onClick={() => onBuyProperty('city_flat')}
                    disabled={owned}
                    className={`px-4 py-3 rounded-lg text-xs font-semibold tabular-nums ${
                      owned
                        ? 'bg-[#2a6b49] text-[#f2fff7]'
                        : 'bg-[#d9a441] text-[#141618] hover:bg-[#e7b552] cursor-pointer'
                    }`}
                  >
                    {owned ? 'Owned Flat' : `Buy · PKR ${flat.buyPrice.toLocaleString()}`}
                  </button>
                </div>
              </div>
            );
          })()}

          {panel === 'property_villa' && (() => {
            const villa = PROPERTIES.find((p) => p.id === 'luxury_villa')!;
            const owned = snap.ownedProperties.includes('luxury_villa');
            return (
              <div className="space-y-3">
                <div className="px-4 py-3 bg-[#1c222c] border border-white/8 rounded-lg text-sm text-[#d9d4c9]">
                  {villa.description}
                </div>
                <button
                  onClick={() => onBuyProperty('luxury_villa')}
                  disabled={owned}
                  className={`w-full px-4 py-3 rounded-lg text-xs font-semibold tabular-nums ${
                    owned
                      ? 'bg-[#2a6b49] text-[#f2fff7]'
                      : 'bg-[#d9a441] text-[#141618] hover:bg-[#e7b552] cursor-pointer'
                  }`}
                >
                  {owned ? 'Villa Owned' : `Buy Residence · PKR ${villa.buyPrice.toLocaleString()}`}
                </button>
              </div>
            );
          })()}

          {panel === 'house_upgrade' &&
            VILLAGE_HOME_LEVELS.map((hl) => {
              const currentLv = snap.villageHomeLevel ?? 1;
              const isCurrent = currentLv === hl.level;
              const isOwned = currentLv >= hl.level;
              const isNext = hl.level === currentLv + 1;
              return (
                <div
                  key={hl.level}
                  className={`flex items-center justify-between gap-4 px-4 py-3.5 border rounded-lg ${
                    isCurrent
                      ? 'bg-[#1a2921] border-[#3ea66b]/50'
                      : 'bg-[#1c222c] border-white/8'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-[#f5f3ee]">
                      Lv {hl.level}: {hl.name}
                    </div>
                    <div className="text-xs text-[#b8b3a8] mt-0.5 tabular-nums">
                      {hl.perk} · Daily Bill: PKR {hl.dailyBill}/day
                    </div>
                  </div>
                  {isCurrent ? (
                    <span className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#2a6b49] text-[#f2fff7] whitespace-nowrap">
                      Current
                    </span>
                  ) : isOwned ? (
                    <span className="px-4 py-2 text-xs font-semibold rounded-lg bg-white/10 text-[#9ce0b9] whitespace-nowrap">
                      Owned
                    </span>
                  ) : isNext ? (
                    <button
                      onClick={onUpgradeVillageHome}
                      className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#d9a441] text-[#141618] hover:bg-[#e7b552] whitespace-nowrap cursor-pointer tabular-nums"
                    >
                      Upgrade · PKR {hl.upgradeCost.toLocaleString()}
                    </button>
                  ) : (
                    <span className="px-4 py-2 text-xs font-semibold rounded-lg bg-white/8 text-[#9e998e] whitespace-nowrap tabular-nums">
                      Unlock Lv {hl.level - 1} First
                    </span>
                  )}
                </div>
              );
            })}

          {(panel === 'business_village' || panel === 'business') &&
            BUSINESSES.filter((b) => b.zone === (panel === 'business_village' ? 'village' : 'city')).map((b) => {
              const owned = snap.ownedBusinesses.includes(b.id);
              const lv = snap.businessLevels[b.id] ?? 1;
              const upgradeCost = Math.round(b.cost * 0.65 * lv);
              return (
                <div
                  key={b.id}
                  className="flex items-center justify-between gap-4 px-4 py-3 bg-[#1c222c] border border-white/8 rounded-lg"
                >
                  <div>
                    <div className="text-sm font-semibold text-[#f5f3ee]">
                      {b.name} {owned ? `· Level ${lv}/3` : ''}
                    </div>
                    <div className="text-xs text-[#b8b3a8] mt-0.5 tabular-nums">
                      {b.description} · +PKR {(b.dailyProfit * (owned ? lv : 1)).toLocaleString()}/day
                    </div>
                  </div>
                  {!owned ? (
                    <button
                      onClick={() => onBuyBusiness(b.id)}
                      className="px-4 py-2 text-xs font-semibold rounded-lg whitespace-nowrap tabular-nums bg-[#d9a441] text-[#141618] hover:bg-[#e7b552] cursor-pointer"
                    >
                      Buy PKR {b.cost.toLocaleString()}
                    </button>
                  ) : lv < 3 ? (
                    <button
                      onClick={() => onExpandBusiness(b.id)}
                      className="px-4 py-2 text-xs font-semibold rounded-lg whitespace-nowrap tabular-nums bg-[#2a6b49] text-[#f2fff7] hover:bg-[#358259] cursor-pointer"
                    >
                      Expand · PKR {upgradeCost.toLocaleString()}
                    </button>
                  ) : (
                    <span className="px-4 py-2 text-xs font-semibold rounded-lg bg-white/10 text-[#9ce0b9]">
                      Max Level
                    </span>
                  )}
                </div>
              );
            })}
        </div>
      </div>
    </div>
  );
};
