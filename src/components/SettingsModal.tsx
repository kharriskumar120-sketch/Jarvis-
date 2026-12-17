import React, { useCallback, useEffect, useState } from 'react';
import {
  X,
  Globe,
  Sparkles,
  Mic,
  Volume2,
  Palette,
  Moon,
  Sun,
  RotateCcw,
  Check,
  User,
  Terminal,
  Monitor,
  Tv,
  RefreshCw,
  CheckCircle2,
  Power,
} from 'lucide-react';
import type { AiLanguageMode, Translations, UiLanguage } from '../i18n';
import {
  THEME_PRESETS,
  THEME_PRESET_LIST,
  isLightColor,
  type RadiusStyle,
  type ThemeConfig,
  type ThemePresetId,
} from '../themes';
import {
  discoverTvDevices,
  getDisplayDiscoveryCapabilities,
} from '../services/tvMirroringBridge';
import type { MirroringSession, TvDevice } from '../types';

export type SettingsTabId = 'general' | 'themes' | 'multi_windows';

export interface SettingsPanelProps {
  initialTab?: SettingsTabId;
  onClose?: () => void;
  embedded?: boolean;
  t: Translations['settings'];
  tTheme: Translations['theme'];
  uiLanguage: UiLanguage;
  onUiLanguageChange: (lang: UiLanguage) => void;
  aiLanguageMode: AiLanguageMode;
  onAiLanguageModeChange: (mode: AiLanguageMode) => void;
  jarvisEnabled: boolean;
  onJarvisEnabledChange: (enabled: boolean) => void;
  jarvisAction: 'chat' | 'live';
  onJarvisActionChange: (action: 'chat' | 'live') => void;
  autoSpeakVoiceReplies: boolean;
  onAutoSpeakChange: (enabled: boolean) => void;
  creatorName: string;
  onCreatorNameChange: (name: string) => void;
  termuxMode: boolean;
  onTermuxModeChange: (enabled: boolean) => void;
  termuxCustomPrompt: string;
  onTermuxCustomPromptChange: (prompt: string) => void;
  themeConfig: ThemeConfig;
  onThemeChange: (next: ThemeConfig) => void;
  mirroringSession: MirroringSession;
  onStartMirroring: (device: TvDevice) => Promise<void>;
  onStopMirroring: () => Promise<void>;
}

const ACCENT_SWATCHES = [
  '#8AB4F8',
  '#0B57D0',
  '#38BDF8',
  '#34D399',
  '#A78BFA',
  '#FB7185',
  '#F59E0B',
  '#2DD4BF',
];

function adjustSurface2(baseHex: string, mode: 'dark' | 'light'): string {
  const clean = baseHex.replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) {
    return mode === 'dark' ? '#282A2C' : '#E5EAF1';
  }
  const num = parseInt(clean, 16);
  const delta = mode === 'dark' ? 14 : -14;
  const clamp = (n: number) => Math.max(0, Math.min(255, n));
  const r = clamp(((num >> 16) & 255) + delta);
  const g = clamp(((num >> 8) & 255) + delta);
  const b = clamp((num & 255) + delta);
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1).toUpperCase()}`;
}

export const SettingsPanel: React.FC<SettingsPanelProps> = ({
  initialTab = 'general',
  onClose,
  embedded = false,
  t,
  tTheme,
  uiLanguage,
  onUiLanguageChange,
  aiLanguageMode,
  onAiLanguageModeChange,
  jarvisEnabled,
  onJarvisEnabledChange,
  jarvisAction,
  onJarvisActionChange,
  autoSpeakVoiceReplies,
  onAutoSpeakChange,
  creatorName,
  onCreatorNameChange,
  termuxMode,
  onTermuxModeChange,
  termuxCustomPrompt,
  onTermuxCustomPromptChange,
  themeConfig,
  onThemeChange,
  mirroringSession,
  onStartMirroring,
  onStopMirroring,
}) => {
  const [activeTab, setActiveTab] = useState<SettingsTabId>(initialTab);
  const [tvDevices, setTvDevices] = useState<TvDevice[]>([]);
  const [discoverySource, setDiscoverySource] = useState<
    'android_mediarouter' | 'web_presentation' | 'preview_fallback'
  >('preview_fallback');
  const [isScanningTvs, setIsScanningTvs] = useState(false);
  const [connectingTvId, setConnectingTvId] = useState<string | null>(null);

  const capabilities = getDisplayDiscoveryCapabilities();

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  const handleScanTvs = useCallback(async () => {
    setIsScanningTvs(true);
    try {
      const result = await discoverTvDevices();
      setTvDevices(result.devices);
      setDiscoverySource(result.source);
    } finally {
      setIsScanningTvs(false);
    }
  }, []);

  useEffect(() => {
    if (activeTab === 'multi_windows' && tvDevices.length === 0) {
      void handleScanTvs();
    }
  }, [activeTab, tvDevices.length, handleScanTvs]);

  const handleSelectTv = async (device: TvDevice) => {
    setConnectingTvId(device.id);
    try {
      await onStartMirroring(device);
    } finally {
      setConnectingTvId(null);
    }
  };

  const applyPreset = (id: ThemePresetId) => {
    onThemeChange({ ...THEME_PRESETS[id] });
  };

  const updateCustomColor = (
    field: 'bgApp' | 'bgSidebar' | 'bgSurface' | 'accent',
    hex: string
  ) => {
    const next: ThemeConfig = {
      ...themeConfig,
      id: 'custom',
      [field]: hex,
    };
    if (field === 'bgApp') {
      const light = isLightColor(hex);
      next.mode = light ? 'light' : 'dark';
      next.textPrimary = light ? '#1F1F1F' : '#E3E3E3';
      next.textSecondary = light ? '#444746' : '#C4C7C5';
      next.borderSubtle = light ? '#DDE3EA' : '#333537';
    }
    if (field === 'bgSurface') {
      next.bgSurface2 = adjustSurface2(hex, next.mode);
      next.bgUserBubble = adjustSurface2(hex, next.mode);
    }
    if (field === 'accent') {
      next.heroGrad1 = hex;
    }
    onThemeChange(next);
  };

  const switchBaseMode = (mode: 'dark' | 'light') => {
    if (mode === 'dark') {
      onThemeChange({
        ...THEME_PRESETS['gemini-dark'],
        accent:
          themeConfig.id === 'custom'
            ? themeConfig.accent
            : THEME_PRESETS['gemini-dark'].accent,
        radiusStyle: themeConfig.radiusStyle,
        id: themeConfig.id === 'custom' ? 'custom' : 'gemini-dark',
      });
    } else {
      onThemeChange({
        ...THEME_PRESETS['gemini-light'],
        accent:
          themeConfig.id === 'custom'
            ? themeConfig.accent
            : THEME_PRESETS['gemini-light'].accent,
        radiusStyle: themeConfig.radiusStyle,
        id: themeConfig.id === 'custom' ? 'custom' : 'gemini-light',
      });
    }
  };

  const setRadiusStyle = (radiusStyle: RadiusStyle) => {
    onThemeChange({
      ...themeConfig,
      radiusStyle,
    });
  };

  return (
    <div className="h-full flex flex-col overflow-hidden bg-[var(--bg-app)] text-[var(--text-primary)]">
      {/* Header */}
      <div className="px-5 py-3.5 border-b border-[var(--border-subtle)] flex items-start justify-between gap-4 bg-[var(--bg-sidebar)] shrink-0">
        <div>
          <h2 className="text-sm sm:text-base font-semibold text-[var(--text-primary)]">
            {t.title}
          </h2>
          <p className="mt-0.5 text-xs text-[var(--text-secondary)] leading-relaxed">
            {t.subtitle}
          </p>
        </div>
        {!embedded && onClose && (
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-2)] cursor-pointer"
            aria-label={t.close}
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Section Tabs */}
      <div className="px-5 pt-2.5 pb-2 border-b border-[var(--border-subtle)] bg-[var(--bg-sidebar)] flex items-center gap-2 overflow-x-auto no-scrollbar shrink-0">
        <button
          type="button"
          onClick={() => setActiveTab('general')}
          className={`px-3.5 py-1.5 rounded-full text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
            activeTab === 'general'
              ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
              : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface-2)]'
          }`}
        >
          <Globe className="w-3.5 h-3.5" />
          <span>{t.tabGeneral}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('themes')}
          className={`px-3.5 py-1.5 rounded-full text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
            activeTab === 'themes'
              ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
              : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface-2)]'
          }`}
        >
          <Palette className="w-3.5 h-3.5" />
          <span>{t.tabThemes}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('multi_windows')}
          className={`px-3.5 py-1.5 rounded-full text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
            activeTab === 'multi_windows'
              ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
              : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface-2)]'
          }`}
        >
          <Monitor className="w-3.5 h-3.5" />
          <span>{t.tabMultiWindows}</span>
        </button>
      </div>

      {/* Body */}
      <div className="flex-1 min-h-0 p-5 sm:p-6 space-y-6 overflow-y-auto bg-[var(--bg-app)]">
        {activeTab === 'general' && (
          <>
            {/* 1. App Interface Language */}
            <section className="space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)]">
                <Globe className="w-4 h-4 text-[var(--accent)]" />
                <span>{t.uiLanguageLabel}</span>
              </div>
              <p className="text-xs text-[var(--text-secondary)]">
                {t.uiLanguageDesc}
              </p>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => onUiLanguageChange('en')}
                  className={`px-3 py-2.5 rounded-xl border text-xs font-medium text-center transition-colors cursor-pointer ${
                    uiLanguage === 'en'
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-surface-2)]'
                  }`}
                >
                  {t.englishOption}
                </button>
                <button
                  type="button"
                  onClick={() => onUiLanguageChange('tanglish')}
                  className={`px-3 py-2.5 rounded-xl border text-xs font-medium text-center transition-colors cursor-pointer ${
                    uiLanguage === 'tanglish'
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-surface-2)]'
                  }`}
                >
                  {t.tanglishOption}
                </button>
                <button
                  type="button"
                  onClick={() => onUiLanguageChange('ta')}
                  className={`px-3 py-2.5 rounded-xl border text-xs font-medium text-center transition-colors cursor-pointer ${
                    uiLanguage === 'ta'
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-surface-2)]'
                  }`}
                >
                  {t.tamilOption}
                </button>
              </div>
            </section>

            {/* 2. AI Assistant Reply Language */}
            <section className="space-y-2.5 pt-4 border-t border-[var(--border-subtle)]">
              <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)]">
                <Sparkles className="w-4 h-4 text-[var(--accent)]" />
                <span>{t.aiResponseLangLabel}</span>
              </div>
              <p className="text-xs text-[var(--text-secondary)]">
                {t.aiResponseLangDesc}
              </p>
              <div className="space-y-2">
                {(
                  [
                    { id: 'tanglish_only', label: t.modeTanglishOnly },
                    { id: 'tamil_only', label: t.modeTamilOnly },
                    { id: 'bilingual', label: t.modeBilingual },
                    { id: 'english_only', label: t.modeEnglishOnly },
                  ] as const
                ).map((opt) => (
                  <label
                    key={opt.id}
                    className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl border text-xs cursor-pointer transition-colors ${
                      aiLanguageMode === opt.id
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text-primary)] font-medium'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-surface-2)]'
                    }`}
                  >
                    <input
                      type="radio"
                      name="aiLanguageMode"
                      checked={aiLanguageMode === opt.id}
                      onChange={() => onAiLanguageModeChange(opt.id)}
                      style={{ accentColor: 'var(--accent)' }}
                    />
                    <span>{opt.label}</span>
                  </label>
                ))}
              </div>
            </section>

            {/* 3. Jarvis Hands-Free Voice Wake */}
            <section className="space-y-3 pt-4 border-t border-[var(--border-subtle)]">
              <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)]">
                <Mic className="w-4 h-4 text-[var(--accent)]" />
                <span>{t.jarvisSectionTitle}</span>
              </div>
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                {t.jarvisDesc}
              </p>

              <label className="flex items-center justify-between gap-3 px-3.5 py-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] cursor-pointer">
                <span className="text-xs font-medium text-[var(--text-primary)]">
                  {t.jarvisEnableLabel}
                </span>
                <input
                  type="checkbox"
                  checked={jarvisEnabled}
                  onChange={(e) => onJarvisEnabledChange(e.target.checked)}
                  className="w-4 h-4 cursor-pointer"
                  style={{ accentColor: 'var(--accent)' }}
                />
              </label>

              <div className="space-y-1.5">
                <div className="text-xs font-medium text-[var(--text-secondary)]">
                  {t.jarvisActionLabel}
                </div>
                <div className="grid grid-cols-1 gap-2">
                  <label
                    className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl border text-xs cursor-pointer ${
                      jarvisAction === 'chat'
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text-primary)] font-medium'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-surface-2)]'
                    }`}
                  >
                    <input
                      type="radio"
                      name="jarvisAction"
                      checked={jarvisAction === 'chat'}
                      onChange={() => onJarvisActionChange('chat')}
                      style={{ accentColor: 'var(--accent)' }}
                    />
                    <span>{t.jarvisActionChat}</span>
                  </label>
                  <label
                    className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl border text-xs cursor-pointer ${
                      jarvisAction === 'live'
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text-primary)] font-medium'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-surface-2)]'
                    }`}
                  >
                    <input
                      type="radio"
                      name="jarvisAction"
                      checked={jarvisAction === 'live'}
                      onChange={() => onJarvisActionChange('live')}
                      style={{ accentColor: 'var(--accent)' }}
                    />
                    <span>{t.jarvisActionLive}</span>
                  </label>
                </div>
              </div>

              <label className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] cursor-pointer">
                <span className="inline-flex items-center gap-2 text-xs text-[var(--text-secondary)]">
                  <Volume2 className="w-3.5 h-3.5" />
                  <span>{t.autoSpeakLabel}</span>
                </span>
                <input
                  type="checkbox"
                  checked={autoSpeakVoiceReplies}
                  onChange={(e) => onAutoSpeakChange(e.target.checked)}
                  className="w-4 h-4 cursor-pointer"
                  style={{ accentColor: 'var(--accent)' }}
                />
              </label>
            </section>

            {/* 4. Creator / Owner Name */}
            <section className="space-y-2 pt-4 border-t border-[var(--border-subtle)]">
              <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)]">
                <User className="w-4 h-4 text-[var(--accent)]" />
                <span>{t.creatorNameLabel}</span>
              </div>
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                {t.creatorNameDesc}
              </p>
              <input
                type="text"
                value={creatorName}
                onChange={(e) => onCreatorNameChange(e.target.value)}
                placeholder={t.creatorNamePlaceholder}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/70 focus:outline-none focus:border-[var(--accent)]"
              />
            </section>

            {/* 5. Termux & Android CLI Architect */}
            <section className="space-y-3 pt-4 border-t border-[var(--border-subtle)]">
              <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)]">
                <Terminal className="w-4 h-4 text-[var(--accent)]" />
                <span>{t.termuxSectionTitle}</span>
              </div>
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                {t.termuxSectionDesc}
              </p>

              <label className="flex items-center justify-between gap-3 px-3.5 py-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] cursor-pointer">
                <span className="text-xs font-medium text-[var(--text-primary)]">
                  {t.termuxEnableLabel}
                </span>
                <input
                  type="checkbox"
                  checked={termuxMode}
                  onChange={(e) => onTermuxModeChange(e.target.checked)}
                  className="w-4 h-4 cursor-pointer"
                  style={{ accentColor: 'var(--accent)' }}
                />
              </label>

              {termuxMode && (
                <div className="space-y-1.5">
                  <div className="text-xs font-medium text-[var(--text-secondary)]">
                    {t.termuxCustomPromptLabel}
                  </div>
                  <textarea
                    rows={3}
                    value={termuxCustomPrompt}
                    onChange={(e) => onTermuxCustomPromptChange(e.target.value)}
                    placeholder={t.termuxCustomPromptPlaceholder}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/70 focus:outline-none focus:border-[var(--accent)] resize-y"
                  />
                </div>
              )}
            </section>
          </>
        )}

        {activeTab === 'themes' && (
          <div className="space-y-6">
            <div>
              <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                {tTheme.sectionTitle}
              </h3>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                {tTheme.sectionDesc}
              </p>
            </div>

            {/* Quick Black / White Base Mode Switcher */}
            <div className="space-y-2">
              <div className="text-xs font-medium text-[var(--text-secondary)]">
                {tTheme.baseModeLabel}
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => switchBaseMode('dark')}
                  className={`px-4 py-2.5 rounded-2xl border text-xs font-medium flex items-center justify-center gap-2 cursor-pointer transition-colors ${
                    themeConfig.mode === 'dark'
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-surface-2)]'
                  }`}
                >
                  <Moon className="w-4 h-4" />
                  <span>{tTheme.modeDark}</span>
                </button>
                <button
                  type="button"
                  onClick={() => switchBaseMode('light')}
                  className={`px-4 py-2.5 rounded-2xl border text-xs font-medium flex items-center justify-center gap-2 cursor-pointer transition-colors ${
                    themeConfig.mode === 'light'
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-surface-2)]'
                  }`}
                >
                  <Sun className="w-4 h-4" />
                  <span>{tTheme.modeLight}</span>
                </button>
              </div>
            </div>

            {/* Theme Presets Grid */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs font-medium text-[var(--text-secondary)]">
                <span>{tTheme.presetsLabel}</span>
                {themeConfig.id === 'custom' && (
                  <span className="text-[var(--accent)] font-semibold">
                    {tTheme.customBadge}
                  </span>
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {THEME_PRESET_LIST.map((preset) => {
                  const selected = themeConfig.id === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => applyPreset(preset.id as ThemePresetId)}
                      className={`p-3 rounded-2xl border text-left flex items-center justify-between gap-3 cursor-pointer transition-all ${
                        selected
                          ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-2)]'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="flex items-center -space-x-1.5 shrink-0">
                          <span
                            className="w-5 h-5 rounded-full border border-white/25 shadow-xs"
                            style={{ backgroundColor: preset.bgApp }}
                          />
                          <span
                            className="w-5 h-5 rounded-full border border-white/25 shadow-xs"
                            style={{ backgroundColor: preset.bgSurface }}
                          />
                          <span
                            className="w-5 h-5 rounded-full border border-white/25 shadow-xs"
                            style={{ backgroundColor: preset.accent }}
                          />
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-[var(--text-primary)] truncate">
                            {uiLanguage === 'ta' ? preset.nameTa : preset.name}
                          </div>
                          <div className="text-[11px] text-[var(--text-secondary)] font-mono-tabular">
                            {preset.bgApp}
                          </div>
                        </div>
                      </div>
                      {selected && (
                        <Check className="w-4 h-4 text-[var(--accent)] shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Live Editable Color Pickers */}
            <div className="p-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {(
                  [
                    { key: 'bgApp', label: tTheme.canvasColor },
                    { key: 'bgSidebar', label: tTheme.sidebarColor },
                    { key: 'bgSurface', label: tTheme.surfaceColor },
                    { key: 'accent', label: tTheme.accentColor },
                  ] as const
                ).map((item) => (
                  <label
                    key={item.key}
                    className="flex items-center justify-between gap-3 px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)] cursor-pointer"
                  >
                    <div>
                      <div className="text-xs font-medium text-[var(--text-primary)]">
                        {item.label}
                      </div>
                      <div className="text-[11px] font-mono-tabular text-[var(--text-secondary)]">
                        {themeConfig[item.key].toUpperCase()}
                      </div>
                    </div>
                    <input
                      type="color"
                      value={themeConfig[item.key]}
                      onChange={(e) =>
                        updateCustomColor(item.key, e.target.value)
                      }
                      className="w-8 h-8 rounded-lg border-0 bg-transparent cursor-pointer shrink-0"
                    />
                  </label>
                ))}
              </div>

              {/* Quick Accent Swatches */}
              <div className="flex flex-wrap items-center gap-2">
                {ACCENT_SWATCHES.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => updateCustomColor('accent', hex)}
                    aria-label={`Accent ${hex}`}
                    className={`w-6 h-6 rounded-full cursor-pointer transition-transform ${
                      themeConfig.accent.toLowerCase() === hex.toLowerCase()
                        ? 'scale-110 ring-2 ring-[var(--text-primary)] ring-offset-2 ring-offset-[var(--bg-surface)]'
                        : 'hover:scale-105'
                    }`}
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>

              {/* Corner Roundness */}
              <div className="pt-2 border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs font-medium text-[var(--text-secondary)]">
                  {tTheme.cornerStyleLabel}
                </span>
                <div className="flex items-center gap-1 p-1 rounded-full bg-[var(--bg-app)] border border-[var(--border-subtle)]">
                  {(
                    [
                      { id: 'gemini', label: tTheme.cornerGemini },
                      { id: 'balanced', label: tTheme.cornerBalanced },
                      { id: 'sharp', label: tTheme.cornerSharp },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setRadiusStyle(opt.id)}
                      className={`px-3 py-1 rounded-full text-xs font-medium cursor-pointer transition-colors ${
                        themeConfig.radiusStyle === opt.id
                          ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                          : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() =>
                    applyPreset(
                      themeConfig.mode === 'light'
                        ? 'gemini-light'
                        : 'gemini-dark'
                    )
                  }
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{tTheme.resetPreset}</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'multi_windows' && (
          <div className="space-y-5">
            {/* Multi-Windows Header + Rescan */}
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1 max-w-lg">
                <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
                  <Monitor className="w-4 h-4 text-[var(--accent)]" />
                  <span>{t.multiWindowsTitle}</span>
                </div>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  {t.multiWindowsDesc}
                </p>
              </div>

              <button
                type="button"
                disabled={isScanningTvs}
                onClick={() => void handleScanTvs()}
                className="px-3.5 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-2)] text-xs font-medium text-[var(--text-primary)] inline-flex items-center gap-1.5 cursor-pointer transition-colors disabled:opacity-60"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 text-[var(--accent)] ${
                    isScanningTvs ? 'animate-spin' : ''
                  }`}
                />
                <span>{isScanningTvs ? t.scanningTvs : t.scanTvs}</span>
              </button>
            </div>

            {/* Screen Mirroring Only Active Card (strictly status + TV name + Disconnect) */}
            {mirroringSession.active && mirroringSession.device && (
              <div className="p-4 rounded-2xl border border-[var(--accent)]/60 bg-[var(--accent-soft)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-11 h-11 rounded-2xl bg-[var(--accent)] text-[var(--accent-fg)] flex items-center justify-center shrink-0">
                    <Tv className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-semibold text-[var(--text-primary)]">
                        {t.mirroringOnlyTitle}
                      </span>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[var(--bg-app)]/80 border border-[var(--accent)]/40 text-[11px] font-medium text-[var(--accent)]">
                        <CheckCircle2 className="w-3 h-3" />
                        <span>{t.mirroringOnlyStatus}</span>
                      </span>
                    </div>
                    <div className="mt-1 text-xs text-[var(--text-primary)] font-medium truncate">
                      {t.connectedToLabel}: {mirroringSession.device.name}
                    </div>
                    <div className="text-[11px] text-[var(--text-secondary)] truncate">
                      {mirroringSession.device.model} ·{' '}
                      <span className="font-mono-tabular">
                        {mirroringSession.device.resolution}
                      </span>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => void onStopMirroring()}
                  className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors shrink-0"
                >
                  <Power className="w-3.5 h-3.5" />
                  <span>{t.disconnectMirroring}</span>
                </button>
              </div>
            )}

            {/* Discovery Capability Badges */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="px-3.5 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] flex items-center justify-between gap-2 text-xs">
                <span className="text-[var(--text-secondary)] truncate">
                  {t.nativeBridgeReady}
                </span>
                <span className="font-mono-tabular font-medium text-[var(--accent)] shrink-0">
                  {capabilities.nativeAndroidAvailable
                    ? 'MediaRouter Active'
                    : 'APK Bridge Ready'}
                </span>
              </div>
              <div className="px-3.5 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] flex items-center justify-between gap-2 text-xs">
                <span className="text-[var(--text-secondary)] truncate">
                  {t.webPresentationReady}
                </span>
                <span className="font-mono-tabular font-medium text-[var(--text-primary)] shrink-0">
                  {capabilities.webPresentationSupported
                    ? 'Supported'
                    : 'Preview Fallback'}
                </span>
              </div>
            </div>

            {/* Available Smart TVs List */}
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[var(--text-primary)]">
                  {t.availableTvsLabel}
                </span>
                <span className="text-[11px] text-[var(--text-secondary)]">
                  {discoverySource === 'preview_fallback'
                    ? t.previewListHint
                    : t.startMirroringHint}
                </span>
              </div>

              <div className="space-y-2">
                {tvDevices.map((device) => {
                  const isConnected =
                    mirroringSession.active &&
                    mirroringSession.device?.id === device.id;
                  const isBusy = connectingTvId === device.id;

                  return (
                    <button
                      key={device.id}
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleSelectTv(device)}
                      className={`w-full p-3.5 rounded-2xl border text-left flex items-center justify-between gap-3 cursor-pointer transition-colors ${
                        isConnected
                          ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-2)] hover:border-[var(--accent)]/50'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${
                            isConnected
                              ? 'bg-[var(--accent)] border-[var(--accent)] text-[var(--accent-fg)]'
                              : 'bg-[var(--bg-app)] border-[var(--border-subtle)] text-[var(--accent)]'
                          }`}
                        >
                          <Tv className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-[var(--text-primary)] truncate">
                            {device.name}
                          </div>
                          <div className="text-[11px] text-[var(--text-secondary)] truncate">
                            {device.model}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2.5 shrink-0">
                        <span className="hidden sm:inline text-[11px] font-mono-tabular text-[var(--text-secondary)]">
                          {device.resolution}
                        </span>
                        <span
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border ${
                            isConnected
                              ? 'bg-[var(--accent)] border-[var(--accent)] text-[var(--accent-fg)]'
                              : 'bg-[var(--bg-app)] border-[var(--border-subtle)] text-[var(--text-primary)]'
                          }`}
                        >
                          {isBusy
                            ? '...'
                            : isConnected
                              ? t.mirroringOnlyStatus
                              : t.mirroringOnlyTitle}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Footer (only in standalone modal mode) */}
      {!embedded && onClose && (
        <div className="px-6 py-3.5 border-t border-[var(--border-subtle)] bg-[var(--bg-sidebar)] flex justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-full bg-[var(--accent)] text-[var(--accent-fg)] text-xs font-medium cursor-pointer hover:opacity-90"
          >
            {t.close}
          </button>
        </div>
      )}
    </div>
  );
};

interface ModalProps extends SettingsPanelProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SettingsModal: React.FC<ModalProps> = ({
  isOpen,
  onClose,
  ...rest
}) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={rest.t.title}
    >
      <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-3xl max-w-2xl w-full shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <SettingsPanel {...rest} embedded={false} onClose={onClose} />
      </div>
    </div>
  );
};
