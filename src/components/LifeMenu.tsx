import React, { useEffect, useState } from 'react';
import { ArrowLeft, X, Save, RotateCcw, Navigation } from 'lucide-react';
import {
  BUSINESSES,
  CROP_DEFS,
  HudSnapshot,
  JOBS,
  OUTFITS,
  STAGES,
  TRADE_GOODS,
  TradeGoodId,
  VEHICLES,
  VILLAGE_HOME_LEVELS,
} from '../game/types';

export type LifeMenuTabId = 'life' | 'progress' | 'jobs' | 'bag' | 'finance' | 'assets';

interface LifeMenuProps {
  snap: HudSnapshot;
  initialTab?: LifeMenuTabId;
  onClose: () => void;
  onSave: () => void;
  onReset: () => void;
  onDeposit: (amt: number) => void;
  onWithdraw: (amt: number) => void;
  onUseItem: (id: TradeGoodId) => void;
  onTravelBus: (dest: 'city' | 'village', mode?: 'bus' | 'van') => void;
  onTrackPoint: (x: number, z: number, label: string) => void;
}

type TabId = LifeMenuTabId;

const REAL_LIFE_SPOTS = [
  { label: 'My Village House (Sleep, Meal, Wuzu)', x: -18, z: 21.8, desc: 'Free home roti, cool water fresh-up, wardrobe & sleep' },
  { label: 'Jama Masjid (Village Namaz)', x: -4.5, z: 40.6, desc: 'Peaceful prayer & dua (+Mood, +Fresh)' },
  { label: 'Apna Khet (6 Plots)', x: -48, z: 36, desc: 'Plant 7 crops & sabzi, water them, and harvest' },
  { label: 'Bhains & Murghi Khana', x: -35, z: 1.5, desc: 'Feed buffaloes for milk & hens for fresh eggs' },
  { label: 'City Bakery & Cafe (Gup-Shup)', x: -48.6, z: -186, desc: 'Samosa, roll, pastry, chai & friends hangout' },
  { label: 'City Barber & Salon', x: -48.6, z: -226, desc: 'PKR 250 fresh cut (+Full Fresh, +Mood)' },
  { label: 'City Fitness Gym', x: 52.6, z: -226, desc: 'PKR 300 workout session (+Mood, +Fresh)' },
  { label: 'City Jamia Masjid', x: -28, z: -256.2, desc: 'City prayer, dua & cool wuzu fresh-up' },
  { label: 'Clock Tower Park & Juice', x: 12.2, z: -185.2, desc: 'Sit under park tree & drink fresh mango juice' },
  { label: 'Neem Tree Chowk (Shade)', x: -10.6, z: 35.8, desc: 'Sit on charpai under shade (+Mood, +Energy)' },
  { label: 'Naher Bank Bench (Canal)', x: -9.4, z: 57.6, desc: 'Shady canal breeze (+Mood, +Energy)' },
];

const QUICK_SPOTS = [
  { label: 'Apna Khet (Plant/Water/Harvest)', x: -48, z: 36 },
  { label: 'Bhains Pen (Chara & Doodh)', x: -42, z: 2 },
  { label: 'Murghi Khana (Dana & Anday)', x: -31, z: -2.5 },
  { label: 'Kiryana Store (Village)', x: 13.8, z: 19.8 },
  { label: 'Sabzi Mandi (Village)', x: -42, z: 51 },
  { label: 'City Supermarket', x: -48.6, z: -144 },
  { label: 'City Hospital & Pharmacy', x: 52.6, z: -144 },
  { label: 'City Bakery & Chai Cafe', x: -48.6, z: -186 },
  { label: 'City Bank & ATM', x: 52.6, z: -186 },
  { label: 'City Barber & Salon', x: -48.6, z: -226 },
  { label: 'City Fitness Gym', x: 52.6, z: -226 },
  { label: 'City Jamia Masjid', x: -28, z: -256.2 },
  { label: 'City Wholesale Mandi', x: -14.5, z: -122.2 },
  { label: 'Anarkali Bazaar (Buy/Sell)', x: -26, z: -226 },
];

export const LifeMenu: React.FC<LifeMenuProps> = ({
  snap,
  initialTab = 'life',
  onClose,
  onSave,
  onReset,
  onDeposit,
  onWithdraw,
  onUseItem,
  onTravelBus,
  onTrackPoint,
}) => {
  const [tab, setTab] = useState<TabId>(initialTab);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center bg-[#090c10]/74 p-4">
      <div className="w-full max-w-[780px] h-[84vh] bg-[#14181f] border border-white/15 rounded-xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-2 px-4 py-2.5 border-b border-white/10">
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
            <h2 className="font-display text-xl font-bold text-[#f5f3ee] whitespace-nowrap">Life Guide</h2>
            <div className="flex items-center gap-1 bg-[#1e242e] p-1 rounded-lg overflow-x-auto">
              {(['life', 'progress', 'jobs', 'bag', 'finance', 'assets'] as TabId[]).map((t) => (
                <button
                  key={t}
                  onClick={() => setTab(t)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md capitalize whitespace-nowrap cursor-pointer ${
                    tab === t ? 'bg-[#d9a441] text-[#141618]' : 'text-[#c9c3b6] hover:text-white'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onSave}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#254d38] text-[#eefcf4] text-xs font-medium hover:bg-[#2f6147] cursor-pointer whitespace-nowrap"
            >
              <Save className="w-3.5 h-3.5" />
              Save
            </button>
            <button
              onClick={onClose}
              className="w-8 h-8 flex items-center justify-center rounded-lg bg-white/8 text-[#f2efe8] hover:bg-white/18 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto menu-scroll p-5 space-y-3">
          {tab === 'life' && (
            <div className="space-y-4">
              <div className="bg-[#162426] border border-[#4fd1c5]/35 rounded-lg p-3.5 text-xs text-[#d6f5f2] leading-relaxed">
                <strong>Real Human Life:</strong> Kaam aur bhagne se thakawat, bhook aur piyas lagti hai! Apne ghar ki charpai/bed par araam se soyein (Subah 06:30 taaza uthein), matka/masjid/bottle se pani piyein, aur ghar ki roti, dhaba, bakery ya bag ke items khayein.
              </div>

              <div className="grid grid-cols-5 gap-2">
                {[
                  { label: 'Energy', val: snap.energy, color: snap.energy < 20 ? '#e0523c' : '#3ea66b' },
                  { label: 'Khana', val: snap.hunger, color: snap.hunger < 20 ? '#e0523c' : '#d99b38' },
                  { label: 'Pani', val: snap.thirst, color: snap.thirst < 20 ? '#e0523c' : '#38bdf8' },
                  { label: 'Mood', val: snap.mood, color: '#4fd1c5' },
                  { label: 'Fresh', val: snap.freshness, color: '#60a5fa' },
                ].map((st) => (
                  <div key={st.label} className="bg-[#1c222c] border border-white/8 rounded-lg p-2.5">
                    <div className="text-[10px] text-[#b4afa2]">{st.label}</div>
                    <div className="font-display text-xl font-bold text-[#f5f3ee] tabular-nums">{st.val}%</div>
                    <div className="h-1.5 bg-white/12 rounded-sm overflow-hidden mt-1">
                      <div className="h-full" style={{ width: `${st.val}%`, backgroundColor: st.color }} />
                    </div>
                  </div>
                ))}
              </div>

              <div>
                <div className="text-xs font-semibold text-[#4fd1c5] mb-2">Daily Real-Life Hangouts &amp; Relaxation</div>
                <div className="grid grid-cols-2 gap-2">
                  {REAL_LIFE_SPOTS.map((spot) => (
                    <button
                      key={spot.label}
                      onClick={() => {
                        onTrackPoint(spot.x, spot.z, spot.label.split(' (')[0]);
                        onClose();
                      }}
                      className="flex items-start justify-between gap-2 px-3 py-2.5 bg-[#1c222c] border border-white/8 rounded-lg hover:border-[#4fd1c5]/55 cursor-pointer text-left"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-[#f5f3ee]">{spot.label}</div>
                        <div className="text-[10px] text-[#b8b3a8] mt-0.5">{spot.desc}</div>
                      </div>
                      <Navigation className="w-3.5 h-3.5 text-[#4fd1c5] shrink-0 mt-0.5" />
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'progress' && (
            <>
              <div className="grid grid-cols-3 gap-3 mb-2">
                <div className="bg-[#1c222c] border border-white/8 rounded-lg p-3">
                  <div className="text-[11px] text-[#b4afa2]">Current Stage</div>
                  <div className="font-display text-2xl font-bold text-[#e5b852] tabular-nums">
                    {snap.stage} / 12
                  </div>
                  <div className="text-xs text-[#e0dbd0] mt-0.5">{snap.stageTitle}</div>
                </div>
                <div className="bg-[#1c222c] border border-white/8 rounded-lg p-3">
                  <div className="text-[11px] text-[#b4afa2]">Total Earned</div>
                  <div className="font-display text-2xl font-bold text-[#5bc489] tabular-nums">
                    PKR {snap.totalEarned.toLocaleString()}
                  </div>
                </div>
                <div className="bg-[#1c222c] border border-white/8 rounded-lg p-3">
                  <div className="text-[11px] text-[#b4afa2]">Total Expenses</div>
                  <div className="font-display text-2xl font-bold text-[#e2876d] tabular-nums">
                    PKR {snap.totalExpenses.toLocaleString()}
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                {STAGES.map((st) => {
                  const done = snap.stage > st.stage || (st.stage === 12 && snap.stage === 12 && snap.ownedProperties.includes('luxury_villa') && snap.totalEarned >= 500000);
                  const current = snap.stage === st.stage && !done;
                  return (
                    <div
                      key={st.stage}
                      className={`flex items-center justify-between px-4 py-2.5 rounded-lg border ${
                        current
                          ? 'bg-[#262115] border-[#d9a441]/55'
                          : done
                            ? 'bg-[#17231c] border-[#3ea66b]/30'
                            : 'bg-[#1a1f28] border-white/6'
                      }`}
                    >
                      <div>
                        <div className="text-xs font-semibold text-[#f2efe8]">
                          Stage {st.stage}: {st.title}
                        </div>
                        <div className="text-[11px] text-[#b8b3a8]">{st.goal}</div>
                      </div>
                      <span className="text-[11px] font-medium text-[#cfc9bc]">
                        {done ? 'Done' : current ? 'Current' : 'Locked'}
                      </span>
                    </div>
                  );
                })}
              </div>

              <div className="pt-3 flex items-center justify-between border-t border-white/10">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={() => {
                      onTravelBus('village', 'bus');
                      onClose();
                    }}
                    className="px-3 py-2 text-xs font-medium rounded-lg bg-[#1e2530] border border-white/15 text-[#f2efe8] hover:bg-[#2a3342] cursor-pointer"
                  >
                    Village Bus (150)
                  </button>
                  <button
                    onClick={() => {
                      onTravelBus('city', 'bus');
                      onClose();
                    }}
                    className="px-3 py-2 text-xs font-medium rounded-lg bg-[#1e2530] border border-white/15 text-[#f2efe8] hover:bg-[#2a3342] cursor-pointer"
                  >
                    City Bus (150)
                  </button>
                  <button
                    onClick={() => {
                      onTravelBus('city', 'van');
                      onClose();
                    }}
                    className="px-3 py-2 text-xs font-medium rounded-lg bg-[#1e382b] border border-[#3ea66b]/40 text-[#e8fff1] hover:bg-[#264a38] cursor-pointer"
                  >
                    City Van (280)
                  </button>
                </div>
                <button
                  onClick={onReset}
                  className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg bg-[#3a1f1c] border border-[#a84a3c]/45 text-[#f9d1ca] hover:bg-[#4d2824] cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset Save
                </button>
              </div>
            </>
          )}

          {tab === 'jobs' && (
            <div className="space-y-2">
              <p className="text-xs text-[#b8b3a8] mb-2">
                100% optional — only work when you feel like earning extra PKR. Tap Track to draw the ground GPS line to your job.
              </p>
              {JOBS.map((j) => (
                <div
                  key={j.id}
                  className="flex items-center justify-between gap-4 px-4 py-2.5 bg-[#1c222c] border border-white/8 rounded-lg"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-[#f5f3ee]">
                      {j.title}{' '}
                      <span className="text-[11px] font-normal text-[#b8b3a8]">
                        · {j.zone === 'village' ? 'Village' : 'City'} · {j.locationLabel}
                      </span>
                    </div>
                    <div className="text-xs text-[#c7c2b6] mt-0.5">{j.hint}</div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <div className="text-right tabular-nums">
                      <div className="text-xs font-semibold text-[#e5b852]">
                        PKR {j.payPerShift.toLocaleString()}
                      </div>
                      <div className="text-[10px] text-[#a7a296]">
                        Done: {snap.jobCounts[j.id] ?? 0}
                      </div>
                    </div>
                    <button
                      onClick={() => {
                        onTrackPoint(j.pos[0], j.pos[1], j.title);
                        onClose();
                      }}
                      className="flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold rounded-md bg-[#2a3444] border border-white/12 text-[#f2efe8] hover:bg-[#d9a441] hover:text-[#141618] cursor-pointer whitespace-nowrap"
                    >
                      <Navigation className="w-3 h-3" />
                      Track
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {tab === 'bag' && (() => {
            const ownedGoods = TRADE_GOODS.filter((g) => (snap.inventory[g.id] ?? 0) > 0);
            const totalQty = ownedGoods.reduce((s, g) => s + (snap.inventory[g.id] ?? 0), 0);
            const ac = snap.animalCare;
            return (
              <div className="space-y-4">
                {/* Live Khet & Janwar Status Card */}
                <div className="bg-[#18211d] border border-[#3ea66b]/35 rounded-lg p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#8be0ad]">Live Khet &amp; Janwar Status</span>
                    <button
                      onClick={() => {
                        onTrackPoint(-48, 36, 'Apna Khet');
                        onClose();
                      }}
                      className="text-[10px] font-semibold text-[#e5b852] hover:underline cursor-pointer"
                    >
                      Guide to Khet →
                    </button>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {snap.farmPlots.map((plot, idx) => {
                      const cropDef = plot.crop ? CROP_DEFS.find((c) => c.id === plot.crop) : null;
                      const stageLabel =
                        plot.stage === 'empty'
                          ? 'Empty (Beej)'
                          : plot.stage === 'needs_water'
                            ? 'Needs Water'
                            : plot.stage === 'growing'
                              ? `${Math.round(plot.progress)}%`
                              : 'Ready! Katlo';
                      const stageClass =
                        plot.stage === 'ready'
                          ? 'bg-[#1f3b28] border-[#4eb87d]/60 text-[#aef2c8]'
                          : plot.stage === 'needs_water'
                            ? 'bg-[#1c2b38] border-[#38bdf8]/50 text-[#b7e5fc]'
                            : plot.stage === 'growing'
                              ? 'bg-[#2a2417] border-[#d9a441]/40 text-[#f3d48b]'
                              : 'bg-[#1b2029] border-white/10 text-[#b4afa2]';
                      return (
                        <div key={idx} className={`px-2.5 py-1.5 rounded border text-[10px] ${stageClass}`}>
                          <div className="font-semibold truncate">
                            P{idx + 1}: {cropDef ? cropDef.localName : 'Khali'}
                          </div>
                          <div className="tabular-nums opacity-90">{stageLabel}</div>
                        </div>
                      );
                    })}
                  </div>
                  <div className="grid grid-cols-2 gap-1.5 pt-0.5">
                    <div className={`px-2.5 py-1.5 rounded border text-[10px] flex items-center justify-between ${
                      ac.buffaloProgress >= 100
                        ? 'bg-[#1f3b28] border-[#4eb87d]/60 text-[#aef2c8]'
                        : ac.buffaloFed
                          ? 'bg-[#2a2417] border-[#d9a441]/40 text-[#f3d48b]'
                          : 'bg-[#1b2029] border-white/10 text-[#b4afa2]'
                    }`}>
                      <span className="font-semibold">Bhains (Doodh)</span>
                      <span className="tabular-nums">
                        {ac.buffaloProgress >= 100 ? 'Ready (+2)' : ac.buffaloFed ? `${Math.round(ac.buffaloProgress)}%` : 'Chara/Pani'}
                      </span>
                    </div>
                    <div className={`px-2.5 py-1.5 rounded border text-[10px] flex items-center justify-between ${
                      ac.hensProgress >= 100
                        ? 'bg-[#1f3b28] border-[#4eb87d]/60 text-[#aef2c8]'
                        : ac.hensFed
                          ? 'bg-[#2a2417] border-[#d9a441]/40 text-[#f3d48b]'
                          : 'bg-[#1b2029] border-white/10 text-[#b4afa2]'
                    }`}>
                      <span className="font-semibold">Murghian (Anday)</span>
                      <span className="tabular-nums">
                        {ac.hensProgress >= 100 ? 'Ready (+3)' : ac.hensFed ? `${Math.round(ac.hensProgress)}%` : 'Dana/Pani'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Owned Items (My Bag / Saman) with instant Use buttons */}
                <div>
                  <div className="text-xs font-semibold text-[#e5b852] mb-1">
                    My Bag / Saman ({totalQty} items)
                  </div>
                  <p className="text-[11px] text-[#b8b3a8] mb-2">
                    Doodh, anday, sabzi, fasl aur kiryana item yahan nazar aatay hain. Daily life mein use karein ya Sabzi/City Mandi mein bechein!
                  </p>
                  {ownedGoods.length === 0 ? (
                    <div className="px-4 py-4 bg-[#1c222c] border border-white/8 rounded-lg text-xs text-[#b4afa2]">
                      Bag abhi khali hai. Apna Khet se fasl katein, Bhains se doodh nikalein, Murghian se anday lein, ya Kiryana Store se khareedein.
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      {ownedGoods.map((g) => {
                        const qty = snap.inventory[g.id] ?? 0;
                        return (
                          <div
                            key={g.id}
                            className="flex items-center justify-between gap-3 px-4 py-2.5 bg-[#1b2922] border border-[#3ea66b]/35 rounded-lg"
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="text-sm font-semibold text-[#f5f3ee]">{g.name}</span>
                                <span className="text-xs font-bold text-[#8be0ad] tabular-nums">× {qty}</span>
                              </div>
                              <div className="text-[11px] text-[#c7c2b6] tabular-nums mt-0.5">
                                Village: PKR {g.villagePrice.toLocaleString()} · City Mandi: PKR {g.cityPrice.toLocaleString()}
                              </div>
                            </div>
                            {g.useEffect ? (
                              <button
                                onClick={() => onUseItem(g.id)}
                                className="px-3 py-1.5 text-xs font-semibold rounded-md bg-[#285a7d] text-[#eef8ff] hover:bg-[#316d96] cursor-pointer whitespace-nowrap"
                              >
                                {g.useEffect.label}
                              </button>
                            ) : (
                              <span className="text-[11px] font-medium text-[#d8d3c8] whitespace-nowrap">
                                {g.cityPrice > g.villagePrice ? 'Sell in City' : 'Sell in Village'}
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* All Market Rates */}
                <div>
                  <div className="text-xs font-semibold text-[#d9a441] mb-2">All Market Rates (Village vs City)</div>
                  <div className="space-y-1.5">
                    {TRADE_GOODS.map((g) => {
                      const qty = snap.inventory[g.id] ?? 0;
                      return (
                        <div
                          key={g.id}
                          className="flex items-center justify-between gap-3 px-3.5 py-2 bg-[#1c222c] border border-white/8 rounded-lg"
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-[#f5f3ee]">
                              {g.name}{' '}
                              {qty > 0 && (
                                <span className="text-[#69d295] tabular-nums">· Owned: {qty}</span>
                              )}
                            </div>
                            <div className="text-[11px] text-[#b8b3a8] tabular-nums">
                              Village: PKR {g.villagePrice.toLocaleString()} · City: PKR {g.cityPrice.toLocaleString()}
                            </div>
                          </div>
                          <span className="text-[10px] font-medium text-[#d8d3c8] whitespace-nowrap">
                            {g.cityPrice > g.villagePrice ? 'Sell in City' : 'Sell in Village'}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <div className="text-xs font-semibold text-[#d9a441] mb-2">Quick Track Locations</div>
                  <div className="grid grid-cols-2 gap-2">
                    {QUICK_SPOTS.map((spot) => (
                      <button
                        key={spot.label}
                        onClick={() => {
                          onTrackPoint(spot.x, spot.z, spot.label);
                          onClose();
                        }}
                        className="flex items-center justify-between gap-2 px-3 py-2.5 bg-[#1c222c] border border-white/10 rounded-lg text-xs text-[#f2efe8] hover:border-[#d9a441]/60 hover:bg-[#252d3a] cursor-pointer text-left"
                      >
                        <span className="truncate">{spot.label}</span>
                        <Navigation className="w-3.5 h-3.5 text-[#e5b852] shrink-0" />
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            );
          })()}

          {tab === 'finance' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-[#1c222c] border border-white/8 rounded-lg p-4">
                  <div className="text-xs text-[#b8b3a8]">Cash on Hand</div>
                  <div className="font-display text-3xl font-bold text-[#e5b852] mt-1 tabular-nums">
                    PKR {snap.cash.toLocaleString()}
                  </div>
                </div>
                <div className="bg-[#1c222c] border border-white/8 rounded-lg p-4">
                  <div className="text-xs text-[#b8b3a8]">Bank Savings</div>
                  <div className="font-display text-3xl font-bold text-[#5bc489] mt-1 tabular-nums">
                    PKR {snap.bank.toLocaleString()}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="bg-[#1c222c] border border-white/8 rounded-lg p-4 space-y-2">
                  <div className="text-xs font-semibold text-[#f5f3ee]">Save to Bank</div>
                  <div className="flex flex-wrap gap-2">
                    {[1000, 5000, 25000, 100000].map((amt) => (
                      <button
                        key={amt}
                        onClick={() => onDeposit(amt)}
                        className="px-3 py-1.5 text-xs font-medium rounded-lg bg-[#254d38] text-[#eefcf4] hover:bg-[#31664a] cursor-pointer tabular-nums"
                      >
                        +{amt >= 1000 ? `${amt / 1000}k` : amt}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="bg-[#1c222c] border border-white/8 rounded-lg p-4 space-y-2">
                  <div className="text-xs font-semibold text-[#f5f3ee]">Withdraw Cash</div>
                  <div className="flex flex-wrap gap-2">
                    {[1000, 5000, 25000, 100000].map((amt) => (
                      <button
                        key={amt}
                        onClick={() => onWithdraw(amt)}
                        className="px-3 py-1.5 text-xs font-medium rounded-lg bg-[#2c3442] text-[#f5f3ee] hover:bg-[#3a4556] cursor-pointer tabular-nums"
                      >
                        -{amt >= 1000 ? `${amt / 1000}k` : amt}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {(() => {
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
                const totalBills = homeDef.dailyBill + cityBill + rentPerDay;
                const netDaily = dailyBizProfit - totalBills;
                return (
                  <div className="bg-[#1c222c] border border-white/8 rounded-lg p-4 text-xs text-[#c7c2b6] space-y-1.5 tabular-nums">
                    <div className="text-xs font-semibold text-[#f5f3ee] mb-1">Daily Living Bills &amp; Business Income</div>
                    <div className="flex items-center justify-between">
                      <span>Village Home Bill ({homeDef.name})</span>
                      <span className="text-[#e2876d]">-PKR {homeDef.dailyBill.toLocaleString()} / day</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>City Living &amp; Utility Bill</span>
                      <span className={cityBill > 0 ? 'text-[#e2876d]' : 'text-[#8e8a80]'}>
                        {cityBill > 0 ? `-PKR ${cityBill.toLocaleString()} / day` : 'None'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>City Plaza Flat Rent</span>
                      <span className={rentPerDay > 0 ? 'text-[#e2876d]' : 'text-[#8e8a80]'}>
                        {rentPerDay > 0 ? `-PKR ${rentPerDay.toLocaleString()} / day` : 'None'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>Total Daily Business Profit</span>
                      <span className="text-[#5bc489]">+PKR {dailyBizProfit.toLocaleString()} / day</span>
                    </div>
                    <div className="flex items-center justify-between pt-1.5 border-t border-white/10 font-semibold">
                      <span className="text-[#f5f3ee]">Estimated Net Daily</span>
                      <span className={netDaily >= 0 ? 'text-[#5bc489]' : 'text-[#e2876d]'}>
                        {netDaily >= 0 ? '+' : ''}PKR {netDaily.toLocaleString()} / day
                      </span>
                    </div>
                  </div>
                );
              })()}
            </div>
          )}

          {tab === 'assets' && (
            <div className="space-y-4">
              <div>
                <div className="text-xs font-semibold text-[#d9a441] mb-2">Owned Vehicles</div>
                {snap.ownedVehicles.length === 0 ? (
                  <div className="text-xs text-[#b4afa2] bg-[#1c222c] px-4 py-3 rounded-lg">
                    No vehicles owned yet. Visit the Motor Showroom in the City.
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    {snap.ownedVehicles.map((vt) => {
                      const def = VEHICLES.find((v) => v.id === vt);
                      return (
                        <div key={vt} className="bg-[#1c222c] px-4 py-2.5 rounded-lg text-xs text-[#f2efe8]">
                          {def?.name ?? vt}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div>
                <div className="text-xs font-semibold text-[#d9a441] mb-2">Properties</div>
                <div className="grid grid-cols-2 gap-2">
                  {snap.ownedProperties.map((p) => {
                    const homeDef =
                      VILLAGE_HOME_LEVELS.find((h) => h.level === (snap.villageHomeLevel ?? 1)) ??
                      VILLAGE_HOME_LEVELS[0];
                    return (
                      <div key={p} className="bg-[#1c222c] px-4 py-2.5 rounded-lg text-xs text-[#f2efe8]">
                        {p === 'village_house'
                          ? `${homeDef.name} (Lv ${homeDef.level}/3)`
                          : p === 'city_flat'
                            ? 'City Plaza Flat (Owned)'
                            : 'Greenview Modern Villa'}
                      </div>
                    );
                  })}
                  {snap.rentedFlat && !snap.ownedProperties.includes('city_flat') && (
                    <div className="bg-[#1c222c] px-4 py-2.5 rounded-lg text-xs text-[#9ed0f5]">
                      City Plaza Flat (Rented · PKR 1,500/day)
                    </div>
                  )}
                </div>
              </div>

              <div>
                <div className="text-xs font-semibold text-[#d9a441] mb-2">Owned Businesses</div>
                {snap.ownedBusinesses.length === 0 ? (
                  <div className="text-xs text-[#b4afa2] bg-[#1c222c] px-4 py-3 rounded-lg">
                    No businesses owned yet. Start small at the Village Businesses board or City Business Center.
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    {snap.ownedBusinesses.map((bid) => {
                      const def = BUSINESSES.find((b) => b.id === bid);
                      const lv = snap.businessLevels[bid] ?? 1;
                      const profit = (def?.dailyProfit ?? 0) * lv;
                      return (
                        <div key={bid} className="bg-[#1c222c] px-4 py-2.5 rounded-lg text-xs text-[#f2efe8]">
                          <div className="font-semibold">{def?.name ?? bid}</div>
                          <div className="text-[11px] text-[#9ce0b9] tabular-nums mt-0.5">
                            {def?.zone === 'village' ? 'Village' : 'City'} · Lv {lv}/3 · +PKR {profit.toLocaleString()}/day
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div>
                <div className="text-xs font-semibold text-[#d9a441] mb-2">Wardrobe</div>
                <div className="grid grid-cols-2 gap-2">
                  {snap.ownedOutfits.map((oid) => (
                    <div key={oid} className="bg-[#1c222c] px-4 py-2.5 rounded-lg text-xs text-[#f2efe8]">
                      {OUTFITS.find((o) => o.id === oid)?.name ?? oid}
                      {snap.currentOutfit === oid ? ' · Active' : ''}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
