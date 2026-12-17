import React, { useMemo, useState } from 'react';
import {
  Search,
  Tv,
  Plus,
  LayoutGrid,
} from 'lucide-react';
import type { DexAppId } from '../types';
import type { Translations } from '../i18n';

export interface DexAppDescriptor {
  id: DexAppId;
  label: string;
  description: string;
  icon: React.ReactNode;
}

interface Props {
  isOpen: boolean;
  onClose: () => void;
  apps: DexAppDescriptor[];
  onLaunchApp: (appId: DexAppId) => void;
  onOpenMultiWindowsSettings: () => void;
  onNewChat: () => void;
  tDex: Translations['dex'];
}

export const DexLauncher: React.FC<Props> = ({
  isOpen,
  onClose,
  apps,
  onLaunchApp,
  onOpenMultiWindowsSettings,
  onNewChat,
  tDex,
}) => {
  const [query, setQuery] = useState('');

  const filteredApps = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return apps;
    return apps.filter(
      (a) =>
        a.label.toLowerCase().includes(q) ||
        a.description.toLowerCase().includes(q)
    );
  }, [apps, query]);

  if (!isOpen) return null;

  return (
    <>
      <div
        className="fixed inset-0 z-40"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-label={tDex.launcherLabel}
        className="fixed bottom-14 left-3 right-3 sm:right-auto sm:w-[420px] z-50 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-sidebar)]/95 backdrop-blur-xl shadow-2xl p-4 space-y-4 text-[var(--text-primary)] animate-dex-pop"
      >
        {/* Search Bar */}
        <div className="flex items-center gap-2 px-3.5 py-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-app)] focus-within:border-[var(--accent)]">
          <Search className="w-4 h-4 text-[var(--text-secondary)] shrink-0" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={tDex.searchAppsPlaceholder}
            autoFocus
            className="flex-1 bg-transparent text-xs text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/70 focus:outline-none"
          />
        </div>

        {/* App Grid */}
        <div className="grid grid-cols-3 gap-2.5">
          {filteredApps.map((app) => (
            <button
              key={app.id}
              type="button"
              onClick={() => {
                onLaunchApp(app.id);
                onClose();
              }}
              className="group p-3 rounded-2xl border border-transparent hover:border-[var(--border-subtle)] hover:bg-[var(--bg-surface-2)] flex flex-col items-center text-center gap-2 transition-colors cursor-pointer"
            >
              <div className="w-11 h-11 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex items-center justify-center group-hover:border-[var(--accent)]/60 transition-colors">
                {app.icon}
              </div>
              <span className="text-xs font-medium text-[var(--text-primary)] truncate w-full">
                {app.label}
              </span>
            </button>
          ))}
        </div>

        {/* Quick DeX Actions */}
        <div className="pt-2 border-t border-[var(--border-subtle)] flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              onNewChat();
              onClose();
            }}
            className="flex-1 px-3 py-2 rounded-xl bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-2)] border border-[var(--border-subtle)] text-xs font-medium inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 text-[var(--accent)]" />
            <span>Jarvis Chat</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onOpenMultiWindowsSettings();
              onClose();
            }}
            className="flex-1 px-3 py-2 rounded-xl bg-[var(--accent-soft)] hover:opacity-90 border border-[var(--accent)]/40 text-xs font-medium text-[var(--accent)] inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Tv className="w-3.5 h-3.5" />
            <span>{tDex.tvMirroringShortcut}</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close launcher"
            className="p-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-2)] text-[var(--text-secondary)] cursor-pointer"
          >
            <LayoutGrid className="w-4 h-4" />
          </button>
        </div>
      </div>
    </>
  );
};
