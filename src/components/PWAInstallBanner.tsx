import React, { useState } from 'react';
import { Download, WifiOff, Share, X, Check } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const OfflineIndicator: React.FC = () => {
  const { isOnline } = usePWAInstall();
  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-16 sm:bottom-4 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 px-3.5 py-2 rounded-xl bg-amber-500 text-slate-950 text-xs font-bold shadow-lg"
    >
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>Offline Mode — Cached schedules &amp; trade journal synced locally</span>
    </div>
  );
};

export const PWAInstallButton: React.FC<{ variant?: 'compact' | 'card' }> = ({
  variant = 'compact',
}) => {
  const { canInstall, isNativePromptAvailable, isInstalled, isIOS, promptInstall } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    if (variant === 'card') {
      return (
        <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-emerald-400 text-xs font-semibold">
          <Check className="w-3.5 h-3.5" />
          <span>App Installed</span>
        </div>
      );
    }
    return null;
  }

  if (!canInstall && variant === 'compact') return null;

  const handleInstallClick = async () => {
    if (isNativePromptAvailable) {
      await promptInstall();
    } else if (isIOS) {
      setShowIOSGuide(true);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleInstallClick}
        className={
          variant === 'compact'
            ? 'inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[#7C4DFF]/15 hover:bg-[#7C4DFF]/25 border border-[#7C4DFF]/35 text-xs font-semibold text-[#D8B4FE] hover:text-white transition cursor-pointer whitespace-nowrap'
            : 'inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#7C4DFF] hover:bg-[#6c3ce8] text-white text-xs font-semibold transition cursor-pointer'
        }
        title="Install The Intel Terminal as a standalone app"
      >
        <Download className="w-3.5 h-3.5 shrink-0" />
        <span>Install App</span>
      </button>

      {showIOSGuide && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setShowIOSGuide(false)}
        >
          <div
            className="bg-[#121622] border border-white/15 rounded-2xl max-w-sm w-full p-5 space-y-3 text-left shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-white">Install on iOS / Safari</span>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="p-1 rounded-lg bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <ol className="space-y-2 text-xs text-slate-300 leading-relaxed list-decimal list-inside">
              <li>
                Tap the <Share className="inline w-3.5 h-3.5 text-sky-400 mx-0.5" /> <strong className="text-white">Share</strong> button in Safari&apos;s toolbar.
              </li>
              <li>
                Scroll down and select <strong className="text-white">Add to Home Screen</strong>.
              </li>
              <li>
                Tap <strong className="text-white">Add</strong> to launch The Intel offline in full-screen standalone mode.
              </li>
            </ol>
          </div>
        </div>
      )}
    </>
  );
};
