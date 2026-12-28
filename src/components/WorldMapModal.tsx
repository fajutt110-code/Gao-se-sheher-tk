import React, { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, MapPin, Navigation, X } from 'lucide-react';
import { HudSnapshot } from '../game/types';

interface WorldMapModalProps {
  snap: HudSnapshot;
  onClose: () => void;
  onMarkLocation: (x: number, z: number, label: string) => void;
  onClearMark: () => void;
}

type MapTab = 'village' | 'city';
type FilterId = 'all' | 'shop' | 'job' | 'home' | 'bus';

interface MapPlace {
  id: string;
  label: string;
  map: MapTab;
  kind: 'shop' | 'job' | 'home' | 'bus';
  x: number;
  z: number;
  sublabel: string;
}

const WORLD_PLACES: MapPlace[] = [
  // === VILLAGE (GAON) ===
  { id: 'home_village', label: 'My Village House', map: 'village', kind: 'home', x: -18, z: 18, sublabel: 'Sleep, wardrobe & courtyard' },
  { id: 'upgrade_home', label: 'Upgrade Home', map: 'village', kind: 'home', x: -13.8, z: 24.4, sublabel: 'Kacha → Paka Brick → Haveli' },
  { id: 'village_biz', label: 'Village Businesses', map: 'village', kind: 'shop', x: 9.6, z: 21.4, sublabel: 'Chai stall, kiryana & dairy farm' },
  { id: 'kiryana', label: 'Kiryana Store', map: 'village', kind: 'shop', x: 13.8, z: 19.8, sublabel: 'Daily groceries, atta, oil, milk & eggs' },
  { id: 'dhaba', label: 'Chai Dhaba', map: 'village', kind: 'shop', x: 14.5, z: 35.6, sublabel: 'Doodh patti & paratha' },
  { id: 'workshop', label: 'Ustad Workshop', map: 'village', kind: 'shop', x: 40, z: 33.4, sublabel: 'Cycle, bike, rickshaw, car & service' },
  { id: 'darzi', label: 'Darzi Outfit Shop', map: 'village', kind: 'shop', x: 28, z: 54, sublabel: 'Affordable village shalwar, kurta & suits' },
  { id: 'medical', label: 'Medical Store & Clinic', map: 'village', kind: 'shop', x: 12, z: 54, sublabel: 'Tonic, soap & instant checkup' },
  { id: 'sabzi', label: 'Sabzi Mandi', map: 'village', kind: 'shop', x: -42, z: 51, sublabel: 'Fresh crops & vegetables buy/sell' },
  { id: 'masjid', label: 'Jama Masjid', map: 'village', kind: 'home', x: -4.5, z: 42.2, sublabel: 'Village central mosque' },
  { id: 'chowk', label: 'Neem Tree Chowk', map: 'village', kind: 'home', x: -10.6, z: 35.8, sublabel: 'Sit on charpai under shade (+Mood)' },
  { id: 'naher', label: 'Naher Bank Bench', map: 'village', kind: 'home', x: -9.4, z: 57.6, sublabel: 'Shady canal bank seating & breeze' },
  { id: 'farm', label: 'Apna Khet (Fields)', map: 'village', kind: 'home', x: -48, z: 36, sublabel: 'Plant, water & harvest 7 crops/sabzi' },
  { id: 'dairy', label: 'Bhains Pen (Milk)', map: 'village', kind: 'home', x: -42, z: 2, sublabel: 'Feed chara & pani, milk buffalo' },
  { id: 'coop', label: 'Murghi Khana (Eggs)', map: 'village', kind: 'home', x: -31, z: -2.5, sublabel: 'Feed dana & pani, collect desi eggs' },
  { id: 'site', label: 'Mistri Brick Site', map: 'village', kind: 'job', x: 34.5, z: 24.4, sublabel: 'PKR 1,400 · Village masonry work' },
  { id: 'v_elec', label: 'Bijli / Solar Mistri', map: 'village', kind: 'job', x: -8.2, z: 23.6, sublabel: 'PKR 1,650 · Tube-well & solar' },
  { id: 'v_mech', label: 'Workshop Mechanic', map: 'village', kind: 'job', x: 36.2, z: 34.4, sublabel: 'PKR 1,500 · Bikes & rickshaws' },
  { id: 'v_taxi', label: 'Village Taxi / Sawari', map: 'village', kind: 'job', x: 5.8, z: 4.2, sublabel: 'PKR 2,800 · Gaon ↔ Shehr trips' },
  { id: 'bus_v', label: 'Village End Bus Stop', map: 'village', kind: 'bus', x: 8.5, z: 0.2, sublabel: 'Exit to GT Road & City' },

  // === CITY (SHEHR) ===
  { id: 'bus_c', label: 'City Bus / Van Stand', map: 'city', kind: 'bus', x: 9.0, z: -121.0, sublabel: 'Return to Village' },
  { id: 'fuel', label: 'GT Fuel & Mart', map: 'city', kind: 'shop', x: -18, z: -116, sublabel: 'Fuel PKR 320 & chilled drinks' },
  { id: 'mandi', label: 'City Wholesale Mandi', map: 'city', kind: 'shop', x: -14.5, z: -122.2, sublabel: 'Sell crops, milk & eggs for profit' },
  { id: 'supermarket', label: 'City Supermarket', map: 'city', kind: 'shop', x: -48.6, z: -144, sublabel: 'Groceries, milk, eggs & snacks' },
  { id: 'hospital', label: 'City Hospital & Clinic', map: 'city', kind: 'shop', x: 52.6, z: -144, sublabel: 'Checkup PKR 350 · Pharmacy Job 7.2k' },
  { id: 'bakery', label: 'City Bakery & Cafe', map: 'city', kind: 'shop', x: -48.6, z: -186, sublabel: 'Samosa, roll, pastry & chai hangout' },
  { id: 'bank', label: 'City Bank & ATM', map: 'city', kind: 'shop', x: 52.6, z: -186, sublabel: 'Savings · Bank Officer Job 9.8k' },
  { id: 'salon', label: 'Barber & Salon', map: 'city', kind: 'home', x: -48.6, z: -226, sublabel: 'PKR 250 · Fresh cut & mood boost' },
  { id: 'gym', label: 'City Fitness Gym', map: 'city', kind: 'home', x: 52.6, z: -226, sublabel: 'PKR 300 · Trainer Job 6.8k' },
  { id: 'masjid_city', label: 'City Jamia Masjid', map: 'city', kind: 'home', x: -28, z: -256.2, sublabel: 'Namaz, dua & wuzu fresh-up' },
  { id: 'hotel', label: 'Biryani House Hotel', map: 'city', kind: 'shop', x: 24, z: -148, sublabel: 'Meals & job PKR 5,200' },
  { id: 'garage', label: 'City Auto Garage', map: 'city', kind: 'shop', x: 24.6, z: -162, sublabel: 'Tune-up & summon vehicle' },
  { id: 'flat', label: 'City Plaza Flat', map: 'city', kind: 'home', x: -24, z: -152.5, sublabel: 'Rent 1.5k/day · Buy 320k' },
  { id: 'clock', label: 'Clock Tower & Juice', map: 'city', kind: 'home', x: 14, z: -190, sublabel: 'Relax & juice PKR 180' },
  { id: 'factory', label: 'Textile Mill Factory', map: 'city', kind: 'job', x: 26.6, z: -189.0, sublabel: 'PKR 5,500 · Factory shift' },
  { id: 'office', label: 'Business Center', map: 'city', kind: 'job', x: -23.8, z: -188.0, sublabel: 'Office PKR 8.5k & 6 businesses' },
  { id: 'bazaar', label: 'Anarkali Bazaar & Boutique', map: 'city', kind: 'shop', x: -26, z: -222.0, sublabel: 'City fashion outfits, suits & wholesale trade' },
  { id: 'motors', label: 'Motor Showroom', map: 'city', kind: 'shop', x: 27.5, z: -218.2, sublabel: 'Buy bike, rickshaw, car, taxi' },
  { id: 'taxi_c', label: 'City Taxi (Shehr ↔ Gaon)', map: 'city', kind: 'job', x: 6.6, z: -130.0, sublabel: 'PKR 16,500 · Round-trip sawari' },
  { id: 'villa', label: 'Greenview Villa', map: 'city', kind: 'home', x: -4.2, z: -235.2, sublabel: 'Stage 12 home + fountain & kitchen' },
];

const MAP_BOUNDS: Record<MapTab, { minX: number; maxX: number; minZ: number; maxZ: number }> = {
  village: { minX: -90, maxX: 90, minZ: -26, maxZ: 74 },
  city: { minX: -76, maxX: 76, minZ: -272, maxZ: -108 },
};

const KIND_COLOR: Record<MapPlace['kind'], string> = {
  shop: '#2ecc71',
  job: '#f2b705',
  home: '#e6e1d6',
  bus: '#38bdf8',
};

export const WorldMapModal: React.FC<WorldMapModalProps> = ({
  snap,
  onClose,
  onMarkLocation,
  onClearMark,
}) => {
  const playerMap: MapTab = snap.playerZ < -105 ? 'city' : 'village';
  const [activeMap, setActiveMap] = useState<MapTab>(playerMap);
  const [filter, setFilter] = useState<FilterId>('all');

  const bounds = MAP_BOUNDS[activeMap];
  const worldW = bounds.maxX - bounds.minX;
  const worldH = bounds.maxZ - bounds.minZ;
  const toPctX = (x: number) => ((x - bounds.minX) / worldW) * 100;
  const toPctZ = (z: number) => ((z - bounds.minZ) / worldH) * 100;

  const activeTarget = useMemo(() => {
    const t = snap.markers.find((m) => m.kind === 'target') ?? null;
    if (!t) return null;
    const inView = t.x >= bounds.minX && t.x <= bounds.maxX && t.z >= bounds.minZ && t.z <= bounds.maxZ;
    return inView ? t : null;
  }, [snap.markers, bounds]);

  const playerInView =
    snap.playerX >= bounds.minX &&
    snap.playerX <= bounds.maxX &&
    snap.playerZ >= bounds.minZ &&
    snap.playerZ <= bounds.maxZ;

  const mapPlaces = useMemo(() => WORLD_PLACES.filter((p) => p.map === activeMap), [activeMap]);

  const filteredPlaces = useMemo(() => {
    const base = filter === 'all' ? mapPlaces : mapPlaces.filter((p) => p.kind === filter);
    return [...base].sort((a, b) => {
      const da = Math.hypot(a.x - snap.playerX, a.z - snap.playerZ);
      const db = Math.hypot(b.x - snap.playerX, b.z - snap.playerZ);
      return da - db;
    });
  }, [filter, mapPlaces, snap.playerX, snap.playerZ]);

  const handleMapClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const rx = (e.clientX - rect.left) / rect.width;
    const rz = (e.clientY - rect.top) / rect.height;
    const wx = bounds.minX + rx * worldW;
    const wz = bounds.minZ + rz * worldH;

    let nearest: MapPlace | null = null;
    let bestD = 9;
    for (const p of mapPlaces) {
      const d = Math.hypot(p.x - wx, p.z - wz);
      if (d < bestD) {
        bestD = d;
        nearest = p;
      }
    }
    if (nearest) {
      onMarkLocation(nearest.x, nearest.z, nearest.label);
    } else {
      const label = activeMap === 'village' ? 'Village Pin' : 'City Pin';
      onMarkLocation(Math.round(wx), Math.round(wz), label);
    }
  };

  return (
    <div className="absolute inset-0 z-45 flex items-center justify-center bg-[#090c10]/85 p-3">
      <div className="w-full max-w-[960px] h-[92%] bg-[#12161c] border border-white/15 rounded-xl flex flex-col overflow-hidden">
        {/* Header with SEPARATE Village / City Map Switcher */}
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
            <h2 className="font-display text-xl font-bold text-[#f5f3ee] whitespace-nowrap">GPS Maps</h2>
            <div className="flex items-center gap-1 bg-[#1b212b] p-1 rounded-lg">
              <button
                onClick={() => setActiveMap('village')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md whitespace-nowrap cursor-pointer ${
                  activeMap === 'village' ? 'bg-[#2ecc71] text-[#0d1f15]' : 'text-[#c9c3b6] hover:text-white'
                }`}
              >
                Village Map (Gaon)
              </button>
              <button
                onClick={() => setActiveMap('city')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md whitespace-nowrap cursor-pointer ${
                  activeMap === 'city' ? 'bg-[#38bdf8] text-[#0b1922]' : 'text-[#c9c3b6] hover:text-white'
                }`}
              >
                City Map (Shehr)
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {snap.trackedLabel && (
              <button
                onClick={onClearMark}
                className="px-2.5 py-1.5 text-[11px] font-medium rounded-md bg-white/10 text-[#e8e3d8] hover:bg-white/20 cursor-pointer whitespace-nowrap"
              >
                Clear Pin
              </button>
            )}
            <button
              onClick={onClose}
              className="w-8 h-8 flex items-center justify-center rounded-lg bg-white/10 text-[#f5f3ee] hover:bg-white/20 cursor-pointer"
              aria-label="Close Map"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 flex flex-row">
          {/* Interactive Detailed Map Area */}
          <div className="flex-1 p-3 flex flex-col gap-2 bg-[#0d1116] min-w-0">
            <div
              onClick={handleMapClick}
              className={`relative flex-1 w-full rounded-lg overflow-hidden border border-white/15 cursor-crosshair select-none ${
                activeMap === 'village' ? 'bg-[#3e572f]' : 'bg-[#2c3138]'
              }`}
            >
              {/* ============ VILLAGE DETAILED MAP ============ */}
              {activeMap === 'village' && (
                <>
                  {/* Wheat Farm */}
                  <div
                    className="absolute bg-[#8f7932] border border-[#b49b46]/50"
                    style={{ left: `${toPctX(-64)}%`, top: `${toPctZ(23)}%`, width: `${(32 / worldW) * 100}%`, height: `${(26 / worldH) * 100}%` }}
                  />
                  {/* Sarson Mustard Field */}
                  <div
                    className="absolute bg-[#b79a24] border border-[#d4b83b]/40"
                    style={{ left: `${toPctX(45)}%`, top: `${toPctZ(-26)}%`, width: `${(34 / worldW) * 100}%`, height: `${(24 / worldH) * 100}%` }}
                  />
                  {/* Mango Orchard */}
                  <div
                    className="absolute bg-[#2d4a22] border border-[#4f7a3e]/40"
                    style={{ left: `${toPctX(49)}%`, top: `${toPctZ(31)}%`, width: `${(30 / worldW) * 100}%`, height: `${(22 / worldH) * 100}%` }}
                  />
                  {/* Dairy Pen */}
                  <div
                    className="absolute bg-[#665438] border border-[#947b54]/50"
                    style={{ left: `${toPctX(-52)}%`, top: `${toPctZ(-5)}%`, width: `${(16 / worldW) * 100}%`, height: `${(14 / worldH) * 100}%` }}
                  />
                  {/* Village Canal (Naher) */}
                  <div
                    className="absolute bg-[#267c96] border-y border-[#8f6a45]"
                    style={{ left: 0, top: `${toPctZ(59.8)}%`, width: '100%', height: `${(9.5 / worldH) * 100}%` }}
                  />

                  {/* Multi-Street Village Dirt Lanes */}
                  {[28, 52, -2].map((lz) => (
                    <div
                      key={`vlz-${lz}`}
                      className="absolute bg-[#876d49]"
                      style={{ left: 0, top: `${toPctZ(lz - 3.2)}%`, width: '100%', height: `${(6.4 / worldH) * 100}%` }}
                    />
                  ))}
                  {[-30, 28, -66, 60].map((lx) => (
                    <div
                      key={`vlx-${lx}`}
                      className="absolute bg-[#876d49]"
                      style={{ left: `${toPctX(lx - 3)}%`, top: `${toPctZ(-12)}%`, width: `${(6 / worldW) * 100}%`, height: `${(76 / worldH) * 100}%` }}
                    />
                  ))}

                  {/* GT Road Exit North toward City */}
                  <div
                    className="absolute bg-[#1b1f24]"
                    style={{ left: `${toPctX(-5.8)}%`, top: 0, width: `${(11.6 / worldW) * 100}%`, height: `${(96 / worldH) * 100}%` }}
                  />
                  <div
                    className="absolute top-2 left-1/2 -translate-x-1/2 px-2 py-0.5 bg-[#164d30] border border-[#ffd97d]/60 rounded text-[9px] font-bold text-[#ffd97d] pointer-events-none whitespace-nowrap"
                  >
                    ↑ EXIT TO GT ROAD &amp; CITY
                  </div>

                  {/* Village Chowk */}
                  <div
                    className="absolute rounded-full bg-[#9e543a] border border-[#d6b384]"
                    style={{ left: `${toPctX(-6.5)}%`, top: `${toPctZ(23.5)}%`, width: `${(9 / worldW) * 100}%`, height: `${(9 / worldH) * 100}%` }}
                  />

                  {/* Representative villager house blocks */}
                  {[[-31, 16], [-16, 42], [-32, 42], [28, 12], [-22, -2], [-46, 18], [-46, -12], [18, 48], [40, 48], [54, 16], [54, 28], [-54, 52], [-76, 32], [72, 22]].map(([hx, hz], idx) => (
                    <div
                      key={`vh-${idx}`}
                      className="absolute bg-[#6e523a]/85 border border-[#c7a983]/35"
                      style={{ left: `${toPctX(hx - 3.5)}%`, top: `${toPctZ(hz - 2.8)}%`, width: `${(7 / worldW) * 100}%`, height: `${(5.6 / worldH) * 100}%` }}
                    />
                  ))}

                  {/* Map Area Captions */}
                  <div className="absolute text-[9px] font-semibold text-white/60 pointer-events-none" style={{ left: `${toPctX(-62)}%`, top: `${toPctZ(24)}%` }}>WHEAT</div>
                  <div className="absolute text-[9px] font-semibold text-white/70 pointer-events-none" style={{ left: `${toPctX(52)}%`, top: `${toPctZ(-18)}%` }}>SARSON</div>
                  <div className="absolute text-[9px] font-semibold text-white/65 pointer-events-none" style={{ left: `${toPctX(52)}%`, top: `${toPctZ(38)}%` }}>ORCHARD</div>
                  <div className="absolute text-[9px] font-semibold text-[#c5effa] pointer-events-none" style={{ left: `${toPctX(-60)}%`, top: `${toPctZ(61.5)}%` }}>NAHER (CANAL)</div>
                </>
              )}

              {/* ============ CITY DETAILED MAP ============ */}
              {activeMap === 'city' && (
                <>
                  {/* Main North-South Boulevard + West & East Avenues */}
                  {[0, -42, 46].map((ax) => (
                    <div
                      key={`cax-${ax}`}
                      className="absolute bg-[#1a1e24]"
                      style={{ left: `${toPctX(ax - 5)}%`, top: 0, width: `${(10 / worldW) * 100}%`, height: '100%' }}
                    />
                  ))}
                  {/* City Cross Streets */}
                  {[-134, -172, -208, -248].map((cz) => (
                    <div
                      key={`caz-${cz}`}
                      className="absolute bg-[#1a1e24]"
                      style={{ left: 0, top: `${toPctZ(cz - 5)}%`, width: '100%', height: `${(10 / worldH) * 100}%` }}
                    />
                  ))}

                  {/* Central Clock Tower Park */}
                  <div
                    className="absolute bg-[#386631] border border-[#619c56]/55"
                    style={{ left: `${toPctX(7)}%`, top: `${toPctZ(-198)}%`, width: `${(14 / worldW) * 100}%`, height: `${(16 / worldH) * 100}%` }}
                  />

                  {/* City Skyline Blocks */}
                  {[[-58, -144], [62, -144], [-58, -186], [62, -186], [-58, -226], [62, -226], [-28, -264], [28, -264]].map(([bx, bz], idx) => (
                    <div
                      key={`cb-${idx}`}
                      className="absolute bg-[#3f4a57] border border-white/15"
                      style={{ left: `${toPctX(bx - 7)}%`, top: `${toPctZ(bz - 7)}%`, width: `${(14 / worldW) * 100}%`, height: `${(14 / worldH) * 100}%` }}
                    />
                  ))}

                  <div className="absolute bottom-2 left-1/2 -translate-x-1/2 px-2 py-0.5 bg-[#13283d] border border-[#f5cb5c]/60 rounded text-[9px] font-bold text-[#f5cb5c] pointer-events-none whitespace-nowrap">
                    ↓ GT ROAD TO VILLAGE (GAON)
                  </div>
                </>
              )}

              {/* Landmark Pins */}
              {mapPlaces.map((p) => {
                const visible = filter === 'all' || p.kind === filter;
                const isTracked = snap.trackedLabel === p.label;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={(ev) => {
                      ev.stopPropagation();
                      onMarkLocation(p.x, p.z, p.label);
                    }}
                    title={`${p.label} — ${p.sublabel}`}
                    style={{ left: `${toPctX(p.x)}%`, top: `${toPctZ(p.z)}%`, opacity: visible ? 1 : 0.2 }}
                    className="absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer z-10"
                  >
                    <span
                      className="block rounded-full border border-[#0b0e12]"
                      style={{
                        width: isTracked ? 13 : 10,
                        height: isTracked ? 13 : 10,
                        backgroundColor: isTracked ? '#ffd24d' : KIND_COLOR[p.kind],
                        boxShadow: isTracked ? '0 0 0 3px rgba(255,210,77,0.45)' : 'none',
                      }}
                    />
                    <span className="absolute left-1/2 -translate-x-1/2 top-3 px-1.5 py-0.5 text-[9px] font-semibold bg-[#0c1015]/92 text-[#f5f3ee] rounded whitespace-nowrap pointer-events-none">
                      {p.label.replace('Village End ', '').replace('My Village ', '').replace('City ', '')}
                    </span>
                  </button>
                );
              })}

              {/* Owned vehicles in current map */}
              {snap.markers
                .filter((m) => m.kind === 'vehicle' && m.x >= bounds.minX && m.x <= bounds.maxX && m.z >= bounds.minZ && m.z <= bounds.maxZ)
                .map((v, i) => (
                  <div
                    key={`veh-${i}`}
                    style={{ left: `${toPctX(v.x)}%`, top: `${toPctZ(v.z)}%` }}
                    className="absolute -translate-x-1/2 -translate-y-1/2 w-3 h-3 rounded-sm bg-[#ff7b54] border border-white pointer-events-none z-10"
                    title={v.label}
                  />
                ))}

              {/* Active GPS target pin */}
              {activeTarget && (
                <div
                  style={{ left: `${toPctX(activeTarget.x)}%`, top: `${toPctZ(activeTarget.z)}%` }}
                  className="absolute -translate-x-1/2 -translate-y-full pointer-events-none z-20"
                >
                  <MapPin className="w-6 h-6 text-[#ffd24d] fill-[#ffd24d]/30" />
                </div>
              )}

              {/* Live Player Directional Arrow */}
              {playerInView && (
                <div
                  style={{
                    left: `${toPctX(snap.playerX)}%`,
                    top: `${toPctZ(snap.playerZ)}%`,
                    transform: `translate(-50%, -50%) rotate(${-snap.playerYaw + Math.PI}rad)`,
                  }}
                  className="absolute w-0 h-0 border-l-[6px] border-l-transparent border-r-[6px] border-r-transparent border-b-[13px] border-b-[#f5f3ee] pointer-events-none z-30"
                />
              )}
            </div>

            {/* Bottom quick travel guide strip */}
            <div className="flex items-center justify-between text-[11px] text-[#c7c2b6] px-1">
              <span>Tap anywhere on the {activeMap === 'village' ? 'Village' : 'City'} map to draw the glowing ground GPS line</span>
              {activeMap === 'village' ? (
                <button
                  onClick={() => {
                    onMarkLocation(8.5, 0.2, 'Village End Bus Stop');
                    onClose();
                  }}
                  className="flex items-center gap-1 text-[#ffd97d] font-semibold hover:underline cursor-pointer whitespace-nowrap"
                >
                  Mark Bus to City <ArrowRight className="w-3.5 h-3.5" />
                </button>
              ) : (
                <button
                  onClick={() => {
                    onMarkLocation(9.0, -121.0, 'City Bus / Van Stand');
                    onClose();
                  }}
                  className="flex items-center gap-1 text-[#38bdf8] font-semibold hover:underline cursor-pointer whitespace-nowrap"
                >
                  Mark Bus to Village <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Right Places Directory for Active Map */}
          <div className="w-[260px] sm:w-[295px] border-l border-white/10 flex flex-col bg-[#14181f]">
            <div className="flex flex-wrap gap-1 p-2.5 border-b border-white/10">
              {([
                ['all', 'All'],
                ['shop', 'Shops'],
                ['job', 'Jobs'],
                ['home', 'Places'],
                ['bus', 'Bus'],
              ] as [FilterId, string][]).map(([id, label]) => (
                <button
                  key={id}
                  onClick={() => setFilter(id)}
                  className={`px-2.5 py-1 text-[11px] font-semibold rounded cursor-pointer ${
                    filter === id ? 'bg-[#d9a441] text-[#141618]' : 'bg-[#1f2530] text-[#c9c3b6] hover:text-white'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto menu-scroll p-2 space-y-1.5">
              {filteredPlaces.map((p) => {
                const dist = Math.round(Math.hypot(p.x - snap.playerX, p.z - snap.playerZ));
                const isMarked = snap.trackedLabel === p.label;
                return (
                  <button
                    key={p.id}
                    onClick={() => {
                      onMarkLocation(p.x, p.z, p.label);
                      onClose();
                    }}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg border text-left cursor-pointer ${
                      isMarked
                        ? 'bg-[#262115] border-[#d9a441]/60'
                        : 'bg-[#1b2029] border-white/8 hover:border-white/25'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: KIND_COLOR[p.kind] }} />
                        <span className="text-xs font-semibold text-[#f5f3ee] truncate">{p.label}</span>
                      </div>
                      <div className="text-[10px] text-[#b4afa2] truncate mt-0.5">{p.sublabel}</div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0 text-[10px] font-semibold text-[#e5b852] tabular-nums">
                      <span>{dist}m</span>
                      <Navigation className="w-3 h-3" />
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="px-3 py-2 border-t border-white/10 flex items-center justify-between text-[10px] text-[#b8b3a8]">
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-[#2ecc71]" />Shop</span>
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-[#f2b705]" />Job</span>
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-[#e6e1d6]" />Place</span>
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-[#38bdf8]" />Bus</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
