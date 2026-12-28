import { useEffect, useRef, useState } from 'react';
import { DownloadZipModal } from './components/DownloadZipModal';
import { Hud } from './components/Hud';
import { LifeMenu, LifeMenuTabId } from './components/LifeMenu';
import { OfflineIndicator } from './components/PWAInstallButton';
import { ShopPanel } from './components/ShopPanel';
import { WorldMapModal } from './components/WorldMapModal';
import { GameEngine } from './game/engine';
import { HudSnapshot } from './game/types';

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const [snap, setSnap] = useState<HudSnapshot | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuInitialTab, setMenuInitialTab] = useState<LifeMenuTabId>('life');
  const [mapOpen, setMapOpen] = useState(false);
  const [downloadOpen, setDownloadOpen] = useState(false);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;
    const engine = new GameEngine(el, (nextSnap) => {
      setSnap(nextSnap);
    });
    engineRef.current = engine;

    // Keep exact viewport dimensions & auto-rotated landscape lock synced on all mobile browsers
    const syncViewportLayout = () => {
      const vv = window.visualViewport;
      const vw = Math.round(vv ? vv.width : window.innerWidth);
      const vh = Math.round(vv ? vv.height : window.innerHeight);
      const root = document.documentElement;
      root.style.setProperty('--vp-w', `${vw}px`);
      root.style.setProperty('--vp-h', `${vh}px`);
      // Rotate sideways whenever viewport is taller than wide (even if phone auto-rotate is OFF)
      root.dataset.rotated = vh > vw ? '1' : '0';
      if (vv) {
        window.scrollTo(0, 0);
      }
    };
    syncViewportLayout();

    const onOrientationOrResize = () => {
      syncViewportLayout();
      window.setTimeout(syncViewportLayout, 80);
      window.setTimeout(syncViewportLayout, 260);
    };

    const onFullscreenChange = () => {
      onOrientationOrResize();
      // If fullscreen just became active, try locking hardware screen orientation to landscape
      if (document.fullscreenElement) {
        const orient = screen.orientation as unknown as { lock?: (mode: string) => Promise<void> };
        if (orient && typeof orient.lock === 'function') {
          orient.lock('landscape').catch(() => {});
        }
      }
    };

    // Silently request landscape fullscreen on the first touch/click without any popup
    const onFirstGesture = () => {
      engine.requestLandscapeFullscreen();
    };

    window.addEventListener('resize', onOrientationOrResize);
    window.addEventListener('orientationchange', onOrientationOrResize);
    window.visualViewport?.addEventListener('resize', onOrientationOrResize);
    document.addEventListener('fullscreenchange', onFullscreenChange);
    document.addEventListener('webkitfullscreenchange', onFullscreenChange);
    window.addEventListener('pointerdown', onFirstGesture, { passive: true, once: true });

    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Tab') {
        e.preventDefault();
        setMapOpen(false);
        setMenuInitialTab('life');
        setMenuOpen((v) => !v);
      } else if (e.code === 'KeyB') {
        e.preventDefault();
        setMapOpen(false);
        setMenuInitialTab('bag');
        setMenuOpen(true);
      } else if (e.code === 'KeyM') {
        e.preventDefault();
        setMenuOpen(false);
        setMapOpen((v) => !v);
      } else if (e.code === 'Escape') {
        setMapOpen(false);
        setMenuOpen(false);
        setDownloadOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);

    return () => {
      window.removeEventListener('resize', onOrientationOrResize);
      window.removeEventListener('orientationchange', onOrientationOrResize);
      window.visualViewport?.removeEventListener('resize', onOrientationOrResize);
      document.removeEventListener('fullscreenchange', onFullscreenChange);
      document.removeEventListener('webkitfullscreenchange', onFullscreenChange);
      window.removeEventListener('pointerdown', onFirstGesture);
      window.removeEventListener('keydown', onKey);
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  return (
    <div className="game-viewport-shell">
      {/* Strictly locked 16:9 landscape stage (silently rotates 90deg in portrait, zero notifications) */}
      <div className="game-stage-16x9">
        {/* Isolated WebGL canvas host */}
        <div ref={mountRef} className="absolute inset-0 w-full h-full" />

        {/* Crisp Landscape Mobile HUD */}
        {snap && (
          <Hud
            snap={snap}
            onStart={(newGame) => engineRef.current?.startGame(newGame)}
            onJoystick={(x, y) => engineRef.current?.setJoystick(x, y)}
            onOrbit={(dx, dy) => engineRef.current?.orbitCamera(dx, dy)}
            onRunToggle={(r) => engineRef.current?.setMobileRun(r)}
            onJump={() => engineRef.current?.jump()}
            onInteract={() => engineRef.current?.interact()}
            onVehicleToggle={() => engineRef.current?.toggleVehicle()}
            onDriveInput={(g, s) => engineRef.current?.setMobileDrive(g, s)}
            onHonk={() => engineRef.current?.honk()}
            onCycleCamera={() => engineRef.current?.cycleCamera()}
            onToggleMute={() => engineRef.current?.toggleMute()}
            onToggleWeather={() => engineRef.current?.toggleWeather()}
            onFullscreen={() => engineRef.current?.requestLandscapeFullscreen()}
            onOpenMenu={() => {
              setMapOpen(false);
              setDownloadOpen(false);
              setMenuInitialTab('life');
              setMenuOpen((v) => !v);
            }}
            onOpenBag={() => {
              setMapOpen(false);
              setDownloadOpen(false);
              setMenuInitialTab('bag');
              setMenuOpen(true);
            }}
            onOpenMap={() => {
              setMenuOpen(false);
              setDownloadOpen(false);
              setMapOpen((v) => !v);
            }}
            onOpenDownload={() => {
              setMenuOpen(false);
              setMapOpen(false);
              setDownloadOpen(true);
            }}
            onCancelJob={() => engineRef.current?.cancelJob()}
            onClearTracked={() => engineRef.current?.clearTrackedGoal()}
          />
        )}

        {/* In-World Shop / Farming / Clinic / Fuel / Showroom / Workshop / Property / Business / Travel Panels */}
        {snap && snap.openPanel && (
          <ShopPanel
            snap={snap}
            onClose={() => engineRef.current?.closePanel()}
            onBuyFood={(id) => engineRef.current?.buyFood(id)}
            onBuyOutfit={(id) => engineRef.current?.buyOrEquipOutfit(id)}
            onBuyVehicle={(type) => engineRef.current?.buyVehicle(type)}
            onBuyGood={(goodId, vendor) => engineRef.current?.buyGood(goodId, vendor)}
            onSellGood={(goodId, vendor) => engineRef.current?.sellGood(goodId, vendor)}
            onSellAllGoods={(vendor) => engineRef.current?.sellAllGoods(vendor)}
            onUseItem={(goodId) => engineRef.current?.useItem(goodId)}
            onPlantCrop={(plotIndex, cropId) => engineRef.current?.plantCrop(plotIndex, cropId)}
            onFuelRefresh={() => engineRef.current?.fuelStationRefresh()}
            onMedicalCheckup={() => engineRef.current?.medicalCheckup()}
            onDeposit={(amt) => engineRef.current?.depositBank(amt)}
            onWithdraw={(amt) => engineRef.current?.withdrawBank(amt)}
            onRentFlat={() => engineRef.current?.rentCityFlat()}
            onUpgradeVillageHome={() => engineRef.current?.upgradeVillageHome()}
            onBuyProperty={(id) => engineRef.current?.buyProperty(id)}
            onBuyBusiness={(id) => engineRef.current?.buyBusiness(id)}
            onExpandBusiness={(id) => engineRef.current?.expandBusiness(id)}
            onServiceWorkshop={() => engineRef.current?.serviceAtWorkshop()}
            onTravel={(dest, mode) => engineRef.current?.travelByBus(dest, mode)}
          />
        )}

        {/* Full-Screen Interactive GPS World Map */}
        {snap && mapOpen && !snap.openPanel && (
          <WorldMapModal
            snap={snap}
            onClose={() => setMapOpen(false)}
            onMarkLocation={(x, z, label) => engineRef.current?.trackPoint(x, z, label)}
            onClearMark={() => engineRef.current?.clearTrackedGoal()}
          />
        )}

        {/* Life Guide Menu */}
        {snap && menuOpen && !mapOpen && !snap.openPanel && (
          <LifeMenu
            snap={snap}
            initialTab={menuInitialTab}
            onClose={() => setMenuOpen(false)}
            onSave={() => engineRef.current?.manualSave()}
            onReset={() => {
              setMenuOpen(false);
              engineRef.current?.startGame(true);
            }}
            onDeposit={(amt) => engineRef.current?.depositBank(amt)}
            onWithdraw={(amt) => engineRef.current?.withdrawBank(amt)}
            onUseItem={(goodId) => engineRef.current?.useItem(goodId)}
            onTravelBus={(dest, mode) => engineRef.current?.travelByBus(dest, mode)}
            onTrackPoint={(x, z, label) => engineRef.current?.trackPoint(x, z, label)}
          />
        )}

        {/* Code-Locked Cloudflare Pages ZIP Download Modal */}
        {downloadOpen && (
          <DownloadZipModal onClose={() => setDownloadOpen(false)} />
        )}

        {/* Subtle non-blocking Offline Mode badge when device has no internet */}
        <OfflineIndicator />
      </div>
    </div>
  );
}
