import React, { useEffect, useRef, useState } from 'react';
import {
  Briefcase,
  Camera,
  Car,
  CloudRain,
  Hand,
  Map as MapIcon,
  Maximize,
  Volume2,
  VolumeX,
  ArrowUp,
  Zap,
  ChevronLeft,
  ChevronRight,
  Bell,
  Download,
  Droplets,
  Moon,
  Smile,
  Sparkles,
  Sun,
  Utensils,
} from 'lucide-react';
import { HudSnapshot, TRADE_GOODS } from '../game/types';
import { PWAInstallButton } from './PWAInstallButton';

interface HudProps {
  snap: HudSnapshot;
  onStart: (newGame: boolean) => void;
  onJoystick: (x: number, y: number) => void;
  onOrbit: (dx: number, dy: number) => void;
  onRunToggle: (run: boolean) => void;
  onJump: () => void;
  onInteract: () => void;
  onVehicleToggle: () => void;
  onDriveInput: (gas: number, steer: number) => void;
  onHonk: () => void;
  onCycleCamera: () => void;
  onToggleMute: () => void;
  onToggleWeather: () => void;
  onFullscreen: () => void;
  onOpenMenu: () => void;
  onOpenBag: () => void;
  onOpenMap: () => void;
  onOpenDownload: () => void;
  onCancelJob: () => void;
  onClearTracked: () => void;
}

function formatTime(h: number): string {
  const hr = Math.floor(h) % 24;
  const min = Math.floor((h % 1) * 60);
  return `${String(hr).padStart(2, '0')}:${String(min).padStart(2, '0')}`;
}

export const Hud: React.FC<HudProps> = ({
  snap,
  onStart,
  onJoystick,
  onOrbit,
  onRunToggle,
  onJump,
  onInteract,
  onVehicleToggle,
  onDriveInput,
  onHonk,
  onCycleCamera,
  onToggleMute,
  onToggleWeather,
  onFullscreen,
  onOpenMenu,
  onOpenBag,
  onOpenMap,
  onOpenDownload,
  onCancelJob,
  onClearTracked,
}) => {
  const [joyKnob, setJoyKnob] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  const joyCenterRef = useRef<{ x: number; y: number; id: number } | null>(null);
  const camDragRef = useRef<{ x: number; y: number; id: number } | null>(null);
  const driveRef = useRef<{ gas: number; steer: number }>({ gas: 0, steer: 0 });

  const setGas = (gas: number) => {
    driveRef.current.gas = gas;
    onDriveInput(driveRef.current.gas, driveRef.current.steer);
  };

  const setSteer = (steer: number) => {
    driveRef.current.steer = steer;
    onDriveInput(driveRef.current.gas, driveRef.current.steer);
  };

  // Reset held touch controls whenever entering/exiting vehicle or opening a shop panel
  useEffect(() => {
    joyCenterRef.current = null;
    camDragRef.current = null;
    setJoyKnob({ x: 0, y: 0 });
    onJoystick(0, 0);
    driveRef.current = { gas: 0, steer: 0 };
    onDriveInput(0, 0);
  }, [snap.inVehicle, snap.openPanel]);

  // Helper: map client pointer deltas into rotated landscape stage space when phone is held upright
  const isRotatedPortrait = () => {
    const flag = document.documentElement.dataset.rotated;
    if (flag === '1') return true;
    if (flag === '0') return false;
    return window.innerHeight > window.innerWidth;
  };

  const toStageDelta = (rawDx: number, rawDy: number): [number, number] => {
    if (isRotatedPortrait()) {
      // Stage is rotated +90deg clockwise: screen +Y => stage +X, screen -X => stage +Y
      return [rawDy, -rawDx];
    }
    return [rawDx, rawDy];
  };

  // Virtual Joystick handlers (left side)
  const onJoyDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    const rect = e.currentTarget.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    joyCenterRef.current = { x: cx, y: cy, id: e.pointerId };
    handleJoyMove(e.clientX, e.clientY);
  };

  const handleJoyMove = (clientX: number, clientY: number) => {
    if (!joyCenterRef.current) return;
    const maxR = 42;
    const [rawX, rawY] = toStageDelta(
      clientX - joyCenterRef.current.x,
      clientY - joyCenterRef.current.y
    );
    let dx = rawX;
    let dy = rawY;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    setJoyKnob({ x: dx, y: dy });
    onJoystick(dx / maxR, dy / maxR);
  };

  const onJoyMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!joyCenterRef.current || e.pointerId !== joyCenterRef.current.id) return;
    e.stopPropagation();
    handleJoyMove(e.clientX, e.clientY);
  };

  const onJoyUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!joyCenterRef.current || e.pointerId !== joyCenterRef.current.id) return;
    joyCenterRef.current = null;
    setJoyKnob({ x: 0, y: 0 });
    onJoystick(0, 0);
  };

  // Right-side camera touch drag area (horizontal yaw ONLY — never jumps up/down)
  const onCamDown = (e: React.PointerEvent<HTMLDivElement>) => {
    camDragRef.current = { x: e.clientX, y: e.clientY, id: e.pointerId };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onCamMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!camDragRef.current || e.pointerId !== camDragRef.current.id) return;
    const rawDx = e.clientX - camDragRef.current.x;
    const rawDy = e.clientY - camDragRef.current.y;
    camDragRef.current.x = e.clientX;
    camDragRef.current.y = e.clientY;
    const [dx] = toStageDelta(rawDx, rawDy);
    onOrbit(dx, 0);
  };

  const onCamUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (camDragRef.current && e.pointerId === camDragRef.current.id) {
      camDragRef.current = null;
    }
  };

  // ============== TITLE OVERLAY (No rotate-phone prompts, clean live 3D background) ==============
  if (!snap.started) {
    return (
      <div className="absolute inset-0 z-30 flex flex-col justify-between p-6 sm:p-10 pointer-events-none bg-gradient-to-t from-[#0d1014]/85 via-[#0d1014]/25 to-[#0d1014]/45">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs tracking-[0.18em] text-[#e5be6c] font-medium mb-1">
              3D Landscape Life Simulator
            </p>
            <h1 className="font-display text-5xl sm:text-6xl font-bold tracking-tight text-[#f7f4ee] leading-none">
              Gaon Se Shehr
            </h1>
            <p className="mt-2 text-sm text-[#d9d4c9] max-w-md leading-relaxed">
              Start with humble village life in Punjab. Work real jobs, enter buildings, travel the GT Road to the city, drive vehicles, and build lasting success.
            </p>
          </div>
          <div className="flex items-center gap-2 pointer-events-auto">
            <PWAInstallButton />
            <button
              onClick={onOpenDownload}
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#e5b852] bg-[#14181e]/85 border border-[#d9a441]/45 rounded-lg hover:bg-[#1e242c] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              ZIP
            </button>
            <button
              onClick={onFullscreen}
              className="flex items-center gap-2 px-3 py-2 text-xs font-medium text-[#f5f3ee] bg-[#14181e]/85 border border-white/15 rounded-lg hover:bg-[#1e242c] transition-colors whitespace-nowrap shrink-0"
            >
              <Maximize className="w-4 h-4" />
              Fullscreen
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex items-center gap-3 pointer-events-auto">
            <button
              onClick={() => onStart(false)}
              className="px-8 py-3.5 text-sm font-semibold tracking-wide text-[#141618] bg-[#d9a441] rounded-lg hover:bg-[#e7b552] active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer"
            >
              {snap.hasSave ? 'Continue Journey' : 'Start Playing'}
            </button>
            {snap.hasSave && (
              <button
                onClick={() => onStart(true)}
                className="px-5 py-3.5 text-sm font-medium text-[#f2efe8] bg-[#14181e]/85 border border-white/20 rounded-lg hover:bg-[#222832] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                New Game
              </button>
            )}
          </div>

          <div className="text-xs text-[#d6d0c4]/85 flex items-center gap-2.5 tabular-nums">
            <span>Touch Joystick + Drag Camera</span>
            <span aria-hidden="true">·</span>
            <span>WASD + Mouse</span>
            <span aria-hidden="true">·</span>
            <span>E Interact</span>
            <span aria-hidden="true">·</span>
            <span>F Vehicle</span>
          </div>
        </div>
      </div>
    );
  }

  const zoneLabel =
    snap.insideBuilding ??
    (snap.zone === 'village' ? 'Village' : snap.zone === 'highway' ? 'GT Road' : 'City');

  // Mini-map projection centered on player
  const mapRange = 68;
  const mapSize = 84;

  return (
    <div className="absolute inset-0 z-20 pointer-events-none">
      {/* Right-side invisible touch drag area for smooth third-person camera rotation */}
      <div
        className="absolute top-0 right-0 w-[56%] h-full pointer-events-auto touch-none select-none"
        onPointerDown={onCamDown}
        onPointerMove={onCamMove}
        onPointerUp={onCamUp}
        onPointerCancel={onCamUp}
        onPointerLeave={onCamUp}
      />

      {/* Subtle fatigue / dehydration / hunger edge vignette when very tired */}
      {snap.fatigueLevel > 0.15 && snap.sleepFade < 0.1 && (
        <div
          className="absolute inset-0 pointer-events-none transition-opacity duration-300"
          style={{
            opacity: Math.min(0.65, snap.fatigueLevel * 0.68),
            background:
              'radial-gradient(ellipse at center, rgba(0,0,0,0) 48%, rgba(28,12,8,0.68) 100%)',
          }}
        />
      )}

      {/* Smooth Sleep / Wake eyelids overlay (Sona & Jagna) */}
      {snap.sleepFade > 0.01 && (
        <div
          className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-[#06090f] pointer-events-auto"
          style={{ opacity: snap.sleepFade }}
        >
          {snap.sleepText && snap.sleepText.includes('Bakhair') ? (
            <Sun className="w-10 h-10 text-[#f3ce74] mb-3" />
          ) : (
            <Moon className="w-10 h-10 text-[#9ec5f8] mb-3" />
          )}
          <div className="font-display text-3xl font-bold text-[#f5f3ee] tracking-wide">
            {snap.sleepText ?? 'So rahe hain...'}
          </div>
          <div className="text-xs text-[#b8c1cf] mt-1.5 tabular-nums">
            Day {snap.day} · {formatTime(snap.timeOfDay)}
          </div>
        </div>
      )}

      {/* TOP BAR — ultra-compact so gameplay stays full-screen */}
      <div className="absolute top-2 left-2 right-2 flex items-start justify-between gap-2">
        {/* Top-left Compact Real-Life Stats Cluster + Slim Bag Strip */}
        <div className="flex flex-col gap-1 w-[228px] sm:w-[258px] shrink-0">
          <div
            className={`bg-[#11151b]/82 border rounded-md px-2 py-1 flex flex-col gap-1 ${
              snap.fatigueLevel > 0.55 ? 'border-[#e06d4f]/75' : 'border-white/12'
            }`}
          >
            <div className="flex items-baseline justify-between gap-1.5 leading-none">
              <span className="font-display text-sm sm:text-base font-bold text-[#e5b852] leading-none tabular-nums whitespace-nowrap">
                PKR {snap.cash.toLocaleString()}
              </span>
              <span className="text-[9px] text-[#c7c2b6] truncate">
                {zoneLabel} · S{snap.stage}
              </span>
              <span className="text-[9px] font-medium text-[#d8d3c8] tabular-nums whitespace-nowrap">
                D{snap.day} {formatTime(snap.timeOfDay)}
              </span>
            </div>

            {/* Single compact 5-bar row: Neend/Energy, Khana, Pani, Mood, Fresh */}
            <div className="grid grid-cols-5 gap-1.5">
              {[
                {
                  key: 'en',
                  label: 'En',
                  value: snap.energy,
                  color: snap.energy < 18 ? '#e0523c' : snap.energy < 32 ? '#e5a33a' : '#3ea66b',
                  icon: snap.energy < 28 ? <Moon className="w-2.5 h-2.5 text-[#ff8a6b]" /> : <Zap className="w-2.5 h-2.5 text-[#4fd18b]" />,
                },
                {
                  key: 'fd',
                  label: 'Food',
                  value: snap.hunger,
                  color: snap.hunger < 18 ? '#e0523c' : snap.hunger < 30 ? '#e58e2f' : '#d99b38',
                  icon: <Utensils className="w-2.5 h-2.5 text-[#e5a33a]" />,
                },
                {
                  key: 'wt',
                  label: 'Pani',
                  value: snap.thirst,
                  color: snap.thirst < 18 ? '#e0523c' : snap.thirst < 30 ? '#f09436' : '#38bdf8',
                  icon: <Droplets className="w-2.5 h-2.5 text-[#38bdf8]" />,
                },
                {
                  key: 'md',
                  label: 'Mood',
                  value: snap.mood,
                  color: snap.mood < 25 ? '#d97a4a' : '#4fd1c5',
                  icon: <Smile className="w-2.5 h-2.5 text-[#4fd1c5]" />,
                },
                {
                  key: 'fr',
                  label: 'Frsh',
                  value: snap.freshness,
                  color: snap.freshness < 25 ? '#d97a4a' : '#60a5fa',
                  icon: <Sparkles className="w-2.5 h-2.5 text-[#60a5fa]" />,
                },
              ].map((stat) => (
                <div key={stat.key} className="flex flex-col gap-0.5 min-w-0">
                  <div className="flex items-center justify-between text-[8px] leading-none text-[#cfc9bc]">
                    <span className="flex items-center gap-0.5 shrink-0">{stat.icon}</span>
                    <span
                      className={`tabular-nums font-semibold ${
                        stat.value < 20 ? 'text-[#ff7860]' : 'text-[#e2ddd2]'
                      }`}
                    >
                      {stat.value}
                    </span>
                  </div>
                  <div className="h-1 bg-white/14 rounded-full overflow-hidden">
                    <div
                      className="h-full transition-all duration-150"
                      style={{ width: `${stat.value}%`, backgroundColor: stat.color }}
                    />
                  </div>
                </div>
              ))}
            </div>

            {(snap.actionAnim === 'eat' ||
              snap.actionAnim === 'drink' ||
              snap.thirst < 22 ||
              snap.hunger < 22 ||
              snap.energy < 22) && (
              <div className="flex items-center gap-2 text-[9px] leading-none pt-0.5">
                {snap.actionAnim === 'drink' && <span className="font-semibold text-[#8be0ad]">Pi raha hai...</span>}
                {snap.actionAnim === 'eat' && <span className="font-semibold text-[#8be0ad]">Kha raha hai...</span>}
                {snap.actionAnim === 'none' && snap.thirst < 22 && <span className="font-semibold text-[#ff8a6b]">Piyas lagi!</span>}
                {snap.actionAnim === 'none' && snap.hunger < 22 && <span className="font-semibold text-[#ffaa5e]">Bhook lagi!</span>}
                {snap.actionAnim === 'none' && snap.energy < 22 && <span className="font-semibold text-[#ff8a6b]">Neend aa rahi!</span>}
              </div>
            )}
          </div>

          {(() => {
            const owned = TRADE_GOODS.filter((g) => (snap.inventory[g.id] ?? 0) > 0);
            const shown = owned.slice(0, 4);
            const extra = owned.length - shown.length;
            return (
              <button
                type="button"
                onClick={onOpenBag}
                title="Tap to open Bag, use items & check Khet/Janwar"
                className="pointer-events-auto bg-[#11151b]/78 border border-white/12 hover:border-[#e5b852]/55 rounded-md px-2 py-0.5 text-left cursor-pointer"
              >
                <div className="text-[9px] text-[#e0dbd0] leading-tight tabular-nums truncate">
                  <span className="font-semibold text-[#8be0ad] mr-1">Bag:</span>
                  {owned.length === 0 ? (
                    <span className="text-[#9e998e]">Empty · Khet/Shop</span>
                  ) : (
                    <>
                      {shown.map((g, i) => (
                        <span key={g.id}>
                          {i > 0 && <span className="text-white/30 mx-1">·</span>}
                          <span>{g.shortLabel} </span>
                          <span className="font-semibold text-[#f3ce74]">{snap.inventory[g.id]}</span>
                        </span>
                      ))}
                      {extra > 0 && <span className="text-[#9ce0b9] ml-1">+{extra}</span>}
                    </>
                  )}
                </div>
              </button>
            );
          })()}
        </div>

        {/* Top-center Active Job / Tracked Goal / Toast */}
        <div className="flex flex-col items-center gap-1 max-w-[300px]">
          {snap.activeJob && (
            <div className="pointer-events-auto bg-[#12161c]/84 border border-[#d9a441]/55 rounded-md px-2.5 py-1 flex items-center gap-2">
              <div className="leading-tight">
                <div className="text-[10px] font-semibold text-[#f3ce74] tabular-nums">
                  {snap.activeJob.title} · {snap.activeJob.step}/{snap.activeJob.totalSteps}
                  {snap.targetDistanceM !== null ? ` · ${snap.targetDistanceM}m` : ''}
                </div>
                <div className="text-[9px] text-[#e0dbd0]">{snap.activeJob.targetLabel}</div>
              </div>
              <button
                onClick={onCancelJob}
                className="text-[9px] px-1.5 py-0.5 rounded bg-white/10 text-[#e8e3d8] hover:bg-white/20 whitespace-nowrap cursor-pointer"
              >
                End
              </button>
            </div>
          )}

          {!snap.activeJob && snap.trackedLabel && (
            <div className="pointer-events-auto bg-[#12161c]/84 border border-[#2ecc71]/45 rounded-md px-2.5 py-1 flex items-center gap-2">
              <div className="text-[10px] text-[#f2efe8] tabular-nums leading-none">
                <span className="text-[#e5b852] font-semibold">Go:</span> {snap.trackedLabel}
                {snap.targetDistanceM !== null ? ` · ${snap.targetDistanceM}m` : ''}
              </div>
              <button
                onClick={onClearTracked}
                aria-label="Clear waypoint"
                className="w-4 h-4 flex items-center justify-center rounded bg-white/10 text-[#d8d3c8] hover:bg-white/22 text-[10px] leading-none cursor-pointer"
              >
                ×
              </button>
            </div>
          )}

          {snap.toast && (
            <div
              className={`rounded-md px-2.5 py-1 text-[10px] font-medium border leading-tight ${
                snap.toast.tone === 'gain'
                  ? 'bg-[#13291e]/92 border-[#3ea66b]/55 text-[#bdf0cf]'
                  : snap.toast.tone === 'warn'
                    ? 'bg-[#2b1a14]/92 border-[#d96c4a]/55 text-[#fbd2c2]'
                    : 'bg-[#12161c]/90 border-white/15 text-[#f2efe8]'
              }`}
            >
              {snap.toast.text}
            </div>
          )}
        </div>

        {/* Top-right Compact Functional Icon Buttons */}
        <div className="flex items-center gap-1 pointer-events-auto">
          <button
            onClick={onOpenMenu}
            title="Life Menu (Jobs, Bag, Assets, Progress)"
            className="flex items-center gap-1 h-8 px-2 bg-[#11151b]/82 border border-white/14 rounded-md text-[10px] font-semibold text-[#f5f3ee] hover:bg-[#1e2530] cursor-pointer whitespace-nowrap tabular-nums"
          >
            <Briefcase className="w-3.5 h-3.5 text-[#e5b852]" />
            Menu
            {(() => {
              const count = Object.values(snap.inventory).reduce((s, n) => s + (n ?? 0), 0);
              return count > 0 ? <span className="text-[#8be0ad]">({count})</span> : null;
            })()}
          </button>
          <button
            onClick={onOpenMap}
            title="Open World GPS Map (M)"
            className="flex items-center gap-1 h-8 px-2 bg-[#11151b]/82 border border-white/14 rounded-md text-[10px] font-semibold text-[#e8e3d8] hover:bg-[#1e2530] cursor-pointer whitespace-nowrap"
          >
            <MapIcon className="w-3.5 h-3.5 text-[#2ecc71]" />
            Map
          </button>
          <button
            onClick={onCycleCamera}
            title="Camera Distance (C)"
            className="w-8 h-8 flex items-center justify-center bg-[#11151b]/82 border border-white/14 rounded-md text-[#e8e3d8] hover:bg-[#1e2530] cursor-pointer"
          >
            <Camera className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={onToggleWeather}
            title="Change Weather"
            className="w-8 h-8 flex items-center justify-center bg-[#11151b]/82 border border-white/14 rounded-md text-[#e8e3d8] hover:bg-[#1e2530] cursor-pointer"
          >
            <CloudRain className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={onToggleMute}
            title="Toggle Audio"
            className="w-8 h-8 flex items-center justify-center bg-[#11151b]/82 border border-white/14 rounded-md text-[#e8e3d8] hover:bg-[#1e2530] cursor-pointer"
          >
            {snap.muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
          </button>
          <button
            onClick={onOpenDownload}
            title="Download Cloudflare ZIP"
            className="w-8 h-8 flex items-center justify-center bg-[#11151b]/82 border border-[#d9a441]/45 rounded-md text-[#e5b852] hover:bg-[#1e2530] cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={onFullscreen}
            title="Fullscreen Landscape"
            className="w-8 h-8 flex items-center justify-center bg-[#11151b]/82 border border-white/14 rounded-md text-[#e8e3d8] hover:bg-[#1e2530] cursor-pointer"
          >
            <Maximize className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Compact Interactive Mini-Map (tap to open full-screen GPS Map!) */}
      <button
        type="button"
        onClick={onOpenMap}
        title="Tap to open full World GPS Map"
        className="pointer-events-auto absolute top-11 right-2 bg-[#10141a]/84 border border-white/18 rounded-md overflow-hidden cursor-pointer hover:border-[#d9a441]/70 text-left"
        style={{ width: mapSize, height: mapSize }}
      >
        {/* GT Road line */}
        <div
          className="absolute bg-white/20"
          style={{
            left: mapSize / 2 + ((0 - snap.playerX) / mapRange) * (mapSize / 2) - 2,
            top: 0,
            width: 4,
            height: mapSize,
          }}
        />
        {snap.markers.map((m, idx) => {
          const dx = (m.x - snap.playerX) / mapRange;
          const dz = (m.z - snap.playerZ) / mapRange;
          const px = mapSize / 2 + dx * (mapSize / 2);
          const py = mapSize / 2 + dz * (mapSize / 2);
          if (px < 3 || px > mapSize - 3 || py < 3 || py > mapSize - 3) return null;
          const color =
            m.kind === 'target'
              ? '#ffd24d'
              : m.kind === 'job'
                ? '#f2b705'
                : m.kind === 'shop'
                  ? '#2ecc71'
                  : m.kind === 'home'
                    ? '#e6e1d6'
                    : m.kind === 'bus'
                      ? '#38bdf8'
                      : '#ff7b54';
          const size = m.kind === 'target' ? 9 : 5;
          return (
            <div
              key={`${m.label}-${idx}`}
              className="absolute rounded-full -translate-x-1/2 -translate-y-1/2"
              style={{ left: px, top: py, width: size, height: size, backgroundColor: color }}
            />
          );
        })}
        {/* Player directional arrow */}
        <div
          className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-0 h-0 border-l-[5px] border-l-transparent border-r-[5px] border-r-transparent border-b-[10px] border-b-[#f5f3ee]"
          style={{ transform: `translate(-50%, -50%) rotate(${-snap.playerYaw + Math.PI}rad)` }}
        />
        <div className="absolute bottom-1 left-1.5 text-[9px] text-[#c4bfb3] font-semibold">N</div>
        <div className="absolute bottom-1 right-1.5 text-[8px] text-[#e5b852] font-semibold">GPS</div>
      </button>

      {/* CENTER-BOTTOM CONTEXTUAL INTERACT PROMPT (also visible while driving for Taxi / Delivery pickups!) */}
      {snap.interactPrompt && (!snap.inVehicle || snap.interactPrompt.kind === 'job') && (
        <div
          className={`absolute left-1/2 -translate-x-1/2 pointer-events-auto ${
            snap.inVehicle ? 'bottom-16' : 'bottom-5'
          }`}
        >
          <button
            onClick={onInteract}
            className={`bg-[#12161c]/92 border rounded-lg px-5 py-2.5 flex items-center gap-2.5 hover:bg-[#1e242e] active:scale-[0.98] transition-transform cursor-pointer ${
              snap.interactPrompt.kind === 'life' || snap.interactPrompt.kind === 'talk'
                ? 'border-[#4fd1c5]/75'
                : 'border-[#d9a441]/70'
            }`}
          >
            <Hand
              className={`w-4 h-4 ${
                snap.interactPrompt.kind === 'life' || snap.interactPrompt.kind === 'talk'
                  ? 'text-[#4fd1c5]'
                  : 'text-[#e5b852]'
              }`}
            />
            <div className="text-left">
              <div className="text-xs font-semibold text-[#f7f4ee] leading-tight">
                {snap.interactPrompt.label}
              </div>
              {snap.interactPrompt.sublabel && (
                <div className="text-[10px] text-[#cfc9bc] leading-tight">
                  {snap.interactPrompt.sublabel}
                </div>
              )}
            </div>
          </button>
        </div>
      )}

      {/* SPEEDOMETER WHEN DRIVING */}
      {snap.inVehicle && (
        <div className="absolute bottom-5 left-1/2 -translate-x-1/2 bg-[#11151b]/88 border border-white/15 rounded-lg px-4 py-1.5 flex items-baseline gap-2">
          <span className="font-display text-3xl font-bold text-[#f5f3ee] leading-none tabular-nums">
            {snap.vehicleSpeedKmh}
          </span>
          <span className="text-[11px] text-[#c9c3b6]">km/h</span>
        </div>
      )}

      {/* ============== BOTTOM-LEFT CONTROLS ============== */}
      {!snap.inVehicle ? (
        /* Virtual Thumb Joystick */
        <div
          onPointerDown={onJoyDown}
          onPointerMove={onJoyMove}
          onPointerUp={onJoyUp}
          onPointerCancel={onJoyUp}
          className="absolute bottom-5 left-5 w-[118px] h-[118px] rounded-full bg-[#11151b]/55 border-2 border-white/25 pointer-events-auto flex items-center justify-center touch-none"
        >
          <div
            className="w-12 h-12 rounded-full bg-[#e5b852]/85 border border-white/50 shadow-md pointer-events-none"
            style={{ transform: `translate(${joyKnob.x}px, ${joyKnob.y}px)` }}
          />
        </div>
      ) : (
        /* Steering Buttons when driving */
        <div className="absolute bottom-5 left-5 flex items-center gap-3 pointer-events-auto">
          <button
            onPointerDown={() => setSteer(1)}
            onPointerUp={() => setSteer(0)}
            onPointerLeave={() => setSteer(0)}
            onPointerCancel={() => setSteer(0)}
            className="w-16 h-16 rounded-full bg-[#11151b]/75 border border-white/25 flex items-center justify-center text-[#f5f3ee] active:bg-[#d9a441]/60 touch-none"
            aria-label="Steer Left"
          >
            <ChevronLeft className="w-7 h-7" />
          </button>
          <button
            onPointerDown={() => setSteer(-1)}
            onPointerUp={() => setSteer(0)}
            onPointerLeave={() => setSteer(0)}
            onPointerCancel={() => setSteer(0)}
            className="w-16 h-16 rounded-full bg-[#11151b]/75 border border-white/25 flex items-center justify-center text-[#f5f3ee] active:bg-[#d9a441]/60 touch-none"
            aria-label="Steer Right"
          >
            <ChevronRight className="w-7 h-7" />
          </button>
        </div>
      )}

      {/* ============== BOTTOM-RIGHT ACTION CLUSTER ============== */}
      {!snap.inVehicle ? (
        <div className="absolute bottom-5 right-5 flex flex-col items-end gap-2.5 pointer-events-auto">
          {snap.vehiclePrompt && (
            <button
              onClick={onVehicleToggle}
              className="px-3.5 py-2 rounded-lg bg-[#1d5e3a]/92 border border-[#4eb87d]/60 text-xs font-semibold text-[#f2fff7] flex items-center gap-1.5 cursor-pointer"
            >
              <Car className="w-4 h-4" />
              {snap.vehiclePrompt}
            </button>
          )}
          <div className="flex items-end gap-2.5">
            <button
              onClick={() => onRunToggle(!snap.isRunning)}
              className={`w-13 h-13 rounded-full border flex flex-col items-center justify-center text-[10px] font-semibold cursor-pointer ${
                snap.energy < 14 || snap.thirst < 8
                  ? 'bg-[#2a1a18]/78 border-[#c95c48]/45 text-[#d4a096] opacity-70'
                  : snap.isRunning
                    ? 'bg-[#d9a441]/90 border-white/60 text-[#141618]'
                    : 'bg-[#11151b]/72 border-white/25 text-[#f2efe8]'
              }`}
              aria-label="Toggle Run"
            >
              <Zap className="w-4 h-4 mb-0.5" />
              {snap.energy < 14 || snap.thirst < 8 ? 'Tired' : 'Run'}
            </button>
            <button
              onClick={onInteract}
              className="w-16 h-16 rounded-full bg-[#d9a441]/88 border-2 border-white/50 text-[#141618] flex flex-col items-center justify-center text-[10px] font-bold active:scale-95 cursor-pointer"
              aria-label="Interact"
            >
              <Hand className="w-5 h-5 mb-0.5" />
              Use
            </button>
            <button
              onClick={onJump}
              className="w-14 h-14 rounded-full bg-[#11151b]/72 border border-white/25 text-[#f5f3ee] flex flex-col items-center justify-center text-[10px] font-semibold active:scale-95 cursor-pointer"
              aria-label="Jump"
            >
              <ArrowUp className="w-5 h-5" />
              Jump
            </button>
          </div>
        </div>
      ) : (
        <div className="absolute bottom-5 right-5 flex flex-col items-end gap-2.5 pointer-events-auto">
          <div className="flex items-center gap-2">
            <button
              onClick={onHonk}
              className="w-12 h-12 rounded-full bg-[#11151b]/75 border border-white/25 text-[#f5f3ee] flex items-center justify-center cursor-pointer"
              aria-label="Horn"
            >
              <Bell className="w-4 h-4" />
            </button>
            <button
              onClick={onVehicleToggle}
              className="px-4 h-12 rounded-lg bg-[#8c2d25]/92 border border-white/25 text-xs font-semibold text-[#fff5f2] cursor-pointer"
            >
              Exit
            </button>
          </div>
          <div className="flex items-end gap-2.5">
            <button
              onPointerDown={() => setGas(-1)}
              onPointerUp={() => setGas(0)}
              onPointerLeave={() => setGas(0)}
              onPointerCancel={() => setGas(0)}
              className="w-15 h-15 rounded-full bg-[#5a2220]/82 border border-white/25 text-[#fff2ef] text-xs font-bold active:bg-[#8c2d25] touch-none"
            >
              Brake
            </button>
            <button
              onPointerDown={() => setGas(1)}
              onPointerUp={() => setGas(0)}
              onPointerLeave={() => setGas(0)}
              onPointerCancel={() => setGas(0)}
              className="w-18 h-18 rounded-full bg-[#1f6b43]/88 border-2 border-white/45 text-[#f2fff7] text-xs font-bold active:bg-[#2a8a57] touch-none"
            >
              Gas
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
