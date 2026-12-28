import React, { useState } from 'react';
import { ArrowLeft, Download, Smartphone, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#141618] bg-[#3ea66b] hover:bg-[#4ec07f] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
      >
        <Download className="w-4 h-4" />
        Install App
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#bdf0cf] bg-[#172b20]/90 border border-[#3ea66b]/50 rounded-lg hover:bg-[#203c2d] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Smartphone className="w-4 h-4" />
          Install iOS
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#090c10]/85 p-4 pointer-events-auto">
            <div className="w-full max-w-[380px] rounded-xl bg-[#14181f] border border-white/15 overflow-hidden">
              <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowIOSGuide(false)}
                    className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#d9a441]/18 border border-[#d9a441]/55 text-[#ffd97d] text-xs font-semibold hover:bg-[#d9a441]/30 cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    Back
                  </button>
                  <h3 className="font-display text-lg font-bold text-[#f5f3ee]">
                    Install Offline App
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="w-8 h-8 flex items-center justify-center rounded-lg bg-white/10 text-[#f5f3ee] hover:bg-white/20 cursor-pointer"
                  aria-label="Close"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-4 text-xs text-[#d6d0c4] space-y-2 leading-relaxed">
                <p>1. Safari toolbar mein <strong>Share</strong> button dabayein.</p>
                <p>2. Neeche scroll kar ke <strong>Add to Home Screen</strong> chunein.</p>
                <p>3. Is ke baad data off kar ke bhi game poori tarah offline chalegi!</p>
              </div>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div className="pointer-events-none fixed bottom-2 left-1/2 -translate-x-1/2 z-40 flex items-center gap-1.5 rounded-full bg-[#172b20]/92 border border-[#3ea66b]/55 px-3 py-1 text-[10px] font-semibold text-[#bdf0cf] shadow-md whitespace-nowrap">
      <WifiOff className="w-3 h-3 shrink-0" />
      <span>Offline Mode · Bina Internet Chal Raha Hai</span>
    </div>
  );
};
