import React, { useEffect, useState } from 'react';
import {
  LayoutGrid,
  Columns2,
  Tv,
  Wifi,
  WifiOff,
  Battery,
  Sun,
  Moon,
  Settings,
} from 'lucide-react';
import { JarvisSparkleIcon } from './JarvisSparkleIcon';
import type { DexAppId, DexWindowState, MirroringSession } from '../types';
import type { Translations, UiLanguage } from '../i18n';

interface Props {
  windows: DexWindowState[];
  focusedWindowId: string | null;
  launcherOpen: boolean;
  onToggleLauncher: () => void;
  onFocusOrToggleWindow: (id: string) => void;
  onLaunchApp: (appId: DexAppId) => void;
  onTileWindows: () => void;
  onOpenTvMirroringSettings: () => void;
  getAppIcon: (appId: DexAppId) => React.ReactNode;
  uiLanguage: UiLanguage;
  onUiLanguageChange: (lang: UiLanguage) => void;
  isDark: boolean;
  onToggleDarkLight: () => void;
  mirroringSession: MirroringSession;
  tDex: Translations['dex'];
}

export const DexTaskbar: React.FC<Props> = ({
  windows,
  focusedWindowId,
  launcherOpen,
  onToggleLauncher,
  onFocusOrToggleWindow,
  onLaunchApp,
  onTileWindows,
  onOpenTvMirroringSettings,
  getAppIcon,
  uiLanguage,
  onUiLanguageChange,
  isDark,
  onToggleDarkLight,
  mirroringSession,
  tDex,
}) => {
  const [now, setNow] = useState(() => new Date());
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [batteryPct, setBatteryPct] = useState<number | null>(null);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 15000);
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);

    const nav = navigator as Navigator & {
      getBattery?: () => Promise<{ level: number }>;
    };
    if (nav.getBattery) {
      nav
        .getBattery()
        .then((bat) => {
          if (typeof bat?.level === 'number') {
            setBatteryPct(Math.round(bat.level * 100));
          }
        })
        .catch(() => {
          // ignore unsupported battery status
        });
    }

    return () => {
      window.clearInterval(timer);
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const formattedTime = now.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });
  const formattedDate = now.toLocaleDateString([], {
    month: 'short',
    day: 'numeric',
  });

  const hasChatWindow = windows.some((w) => w.appId === 'chat');

  return (
    <footer className="min-h-12 px-2.5 sm:px-3.5 py-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))] bg-[var(--bg-sidebar)]/95 backdrop-blur-xl border-t border-[var(--border-subtle)] flex items-center justify-between gap-2 shrink-0 z-40 select-none">
      {/* Left: App Launcher + Pinned Jarvis Shortcut */}
      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={onToggleLauncher}
          title={tDex.launcherLabel}
          aria-label={tDex.launcherLabel}
          className={`h-9 px-2.5 rounded-xl inline-flex items-center gap-1.5 text-xs font-medium cursor-pointer transition-colors border whitespace-nowrap ${
            launcherOpen
              ? 'bg-[var(--accent)] border-[var(--accent)] text-[var(--accent-fg)]'
              : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-primary)] hover:bg-[var(--bg-surface-2)]'
          }`}
        >
          <LayoutGrid className="w-4 h-4 shrink-0" />
          <span className="hidden sm:inline">{tDex.launcherLabel}</span>
        </button>

        <button
          type="button"
          onClick={() => onLaunchApp('chat')}
          title="Jarvis"
          aria-label="Open Jarvis Assistant"
          className={`${
            hasChatWindow ? 'hidden sm:inline-flex' : 'inline-flex'
          } h-9 w-9 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--accent)] items-center justify-center cursor-pointer transition-colors shrink-0`}
        >
          <JarvisSparkleIcon className="w-6 h-6" />
        </button>
      </div>

      {/* Center: Open DeX Multi-Window Taskbar Tabs */}
      <div className="flex-1 flex items-center gap-1.5 overflow-x-auto no-scrollbar min-w-0 px-0.5">
        {windows.map((w) => {
          const isActive = w.id === focusedWindowId && !w.minimized;
          return (
            <button
              key={w.id}
              type="button"
              onClick={() => onFocusOrToggleWindow(w.id)}
              title={w.title}
              className={`h-9 px-2.5 sm:px-3 rounded-xl border text-xs font-medium inline-flex items-center gap-2 min-w-fit max-w-[175px] shrink-0 cursor-pointer transition-colors ${
                isActive
                  ? 'bg-[var(--accent-soft)] border-[var(--accent)]/60 text-[var(--text-primary)]'
                  : w.minimized
                    ? 'bg-transparent border-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-surface-2)] opacity-75'
                    : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <span className="shrink-0 flex items-center justify-center">
                {getAppIcon(w.appId)}
              </span>
              <span className="whitespace-nowrap truncate">{w.title}</span>
            </button>
          );
        })}

        {windows.length >= 2 && (
          <button
            type="button"
            onClick={onTileWindows}
            title={tDex.tileWindows}
            aria-label={tDex.tileWindows}
            className="hidden md:inline-flex h-9 px-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-2)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] items-center gap-1 text-xs font-medium shrink-0 cursor-pointer transition-colors"
          >
            <Columns2 className="w-3.5 h-3.5" />
            <span>{tDex.tileWindows}</span>
          </button>
        )}
      </div>

      {/* Right System Tray: TV Mirroring, Language, Theme, Network/Battery & Clock */}
      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={onOpenTvMirroringSettings}
          title={tDex.tvMirroringShortcut}
          className={`h-9 px-2.5 rounded-xl border text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
            mirroringSession.active
              ? 'bg-[var(--accent)] border-[var(--accent)] text-[var(--accent-fg)]'
              : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-2)]'
          }`}
        >
          <Tv className="w-3.5 h-3.5 shrink-0" />
          <span className="hidden lg:inline">
            {mirroringSession.active && mirroringSession.device
              ? mirroringSession.device.name
              : tDex.tvMirroringShortcut}
          </span>
        </button>

        <div className="hidden md:flex items-center gap-0.5 p-0.5 bg-[var(--bg-surface)] rounded-xl border border-[var(--border-subtle)]">
          {(['en', 'tanglish', 'ta'] as const).map((lang) => (
            <button
              key={lang}
              type="button"
              onClick={() => onUiLanguageChange(lang)}
              className={`px-2 py-1 text-[11px] font-medium rounded-lg cursor-pointer transition-colors ${
                uiLanguage === lang
                  ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {lang === 'en' ? 'EN' : lang === 'tanglish' ? 'Tanglish' : 'தமிழ்'}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={onToggleDarkLight}
          title={isDark ? 'White Theme' : 'Black Theme'}
          aria-label="Toggle Black or White theme"
          className="h-9 w-9 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-2)] text-[var(--text-primary)] inline-flex items-center justify-center cursor-pointer transition-colors"
        >
          {isDark ? (
            <Sun className="w-4 h-4 text-amber-400" />
          ) : (
            <Moon className="w-4 h-4 text-[var(--accent)]" />
          )}
        </button>

        <button
          type="button"
          onClick={() => onLaunchApp('settings')}
          title={tDex.settingsWindowTitle}
          aria-label={tDex.settingsWindowTitle}
          className="h-9 w-9 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-2)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] inline-flex items-center justify-center cursor-pointer transition-colors"
        >
          <Settings className="w-4 h-4" />
        </button>

        {/* System Status + Live Tabular Clock */}
        <div className="h-9 px-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] flex items-center gap-2 text-xs text-[var(--text-primary)]">
          <span
            title={isOnline ? tDex.onlineLabel : tDex.offlineLabel}
            className="hidden sm:inline-flex items-center text-[var(--text-secondary)]"
          >
            {isOnline ? (
              <Wifi className="w-3.5 h-3.5 text-[var(--accent)]" />
            ) : (
              <WifiOff className="w-3.5 h-3.5 text-rose-400" />
            )}
          </span>
          {batteryPct !== null && (
            <span className="hidden sm:inline-flex items-center gap-0.5 text-[11px] font-mono-tabular text-[var(--text-secondary)]">
              <Battery className="w-3.5 h-3.5" />
              <span>{batteryPct}%</span>
            </span>
          )}
          <div className="text-right leading-tight font-mono-tabular">
            <div className="text-[11px] font-semibold">{formattedTime}</div>
            <div className="hidden sm:block text-[10px] text-[var(--text-secondary)]">
              {formattedDate}
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};
