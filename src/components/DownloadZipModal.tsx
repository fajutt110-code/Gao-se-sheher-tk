import React, { useState } from 'react';
import { ArrowLeft, Check, Download, Lock, X } from 'lucide-react';

interface DownloadZipModalProps {
  onClose: () => void;
}

// SHA-256 digest of the configured download access code
const CODE_SHA256 = '4d9d9b41d04303c00196655f65855980364743aaadf925d5ecef42ad3fa5e87b';
const ZIP_URL = '/gaon-se-shehr-cloudflare.zip';
const ZIP_FILENAME = 'gaon-se-shehr-cloudflare.zip';

async function sha256Hex(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export const DownloadZipModal: React.FC<DownloadZipModalProps> = ({ onClose }) => {
  const [code, setCode] = useState('');
  const [unlocked, setUnlocked] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim()) {
      setError('Pehle code dalein.');
      return;
    }
    setChecking(true);
    setError(null);
    try {
      const hash = await sha256Hex(code.trim());
      if (hash === CODE_SHA256) {
        setUnlocked(true);
      } else {
        setError('Galat code! Dobara sahi code dalein.');
      }
    } catch {
      setError('Code verify nahi ho saka — HTTPS link par try karein.');
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center bg-[#090c10]/82 p-4">
      <div className="w-full max-w-[420px] bg-[#14181f] border border-white/15 rounded-xl overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#d9a441]/18 border border-[#d9a441]/55 text-[#ffd97d] text-xs font-semibold hover:bg-[#d9a441]/30 active:scale-[0.97] whitespace-nowrap shrink-0 cursor-pointer"
              aria-label="Back"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back
            </button>
            <Lock className="w-4 h-4 text-[#e5b852]" />
            <h2 className="font-display text-xl font-bold text-[#f5f3ee]">Download ZIP</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-lg bg-white/10 text-[#f5f3ee] hover:bg-white/20 cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-3">
          {!unlocked ? (
            <form onSubmit={handleSubmit} className="space-y-3">
              <p className="text-xs text-[#c7c2b6] leading-relaxed">
                Cloudflare-ready ZIP file download karne ke liye apna secret code dalein.
              </p>
              <input
                type="password"
                inputMode="numeric"
                autoComplete="off"
                value={code}
                onChange={(e) => {
                  setCode(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="Enter code"
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#0e1217] border border-white/20 text-sm text-[#f5f3ee] tracking-[0.2em] outline-none focus:border-[#d9a441]"
              />
              {error && <p className="text-xs font-medium text-[#f29e83]">{error}</p>}
              <button
                type="submit"
                disabled={checking}
                className="w-full py-2.5 rounded-lg bg-[#d9a441] text-[#141618] text-xs font-bold hover:bg-[#e7b552] active:scale-[0.99] cursor-pointer disabled:opacity-60"
              >
                {checking ? 'Checking...' : 'Unlock Download'}
              </button>
            </form>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-[#172b20] border border-[#3ea66b]/45 text-xs text-[#bdf0cf]">
                <Check className="w-4 h-4 shrink-0" />
                <span>Code verified! Ready-to-publish Cloudflare ZIP taiyar hai.</span>
              </div>

              <a
                href={ZIP_URL}
                download={ZIP_FILENAME}
                className="w-full py-3 rounded-lg bg-[#2a6b49] hover:bg-[#358259] text-[#f2fff7] text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                Download {ZIP_FILENAME}
              </a>

              <div className="bg-[#1b212b] border border-white/10 rounded-lg p-3 text-[11px] text-[#c7c2b6] space-y-1 leading-relaxed">
                <div className="font-semibold text-[#e5b852]">Cloudflare Pages Publish (No PC / No Build):</div>
                <div>1. Cloudflare → Workers &amp; Pages → Create → <strong>Pages</strong> (Workers nahi!)</div>
                <div>2. <strong>Use direct upload</strong> / Upload assets chunein</div>
                <div>3. Yehi <strong>.zip</strong> seedha upload karein (unzip ki zaroorat nahi) &amp; Deploy!</div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
