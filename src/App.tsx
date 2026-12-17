import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  MessageSquare,
  MapPin,
  Radio,
  Briefcase,
  Sparkles,
  Plus,
  Trash2,
  Settings,
  Palette,
  Monitor,
  Tv,
  Power,
  PanelLeft,
} from 'lucide-react';
import { BilingualChat } from './components/BilingualChat';
import { MapsExplorer } from './components/MapsExplorer';
import { LiveStudio } from './components/LiveStudio';
import { WorkspaceHub } from './components/WorkspaceHub';
import { SmartMatch } from './components/SmartMatch';
import { SettingsPanel, type SettingsTabId } from './components/SettingsModal';
import { JarvisSparkleIcon } from './components/JarvisSparkleIcon';
import { DexWindow } from './components/DexWindow';
import { DexLauncher, type DexAppDescriptor } from './components/DexLauncher';
import { DexTaskbar } from './components/DexTaskbar';
import {
  startTvScreenMirroring,
  stopTvScreenMirroring,
} from './services/tvMirroringBridge';
import {
  initAuth,
  googleSignIn,
  logout,
} from './services/firebaseAuth';
import {
  TRANSLATIONS,
  type AiLanguageMode,
  type UiLanguage,
} from './i18n';
import { useJarvisVoice } from './hooks/useJarvisVoice';
import {
  THEME_PRESETS,
  applyThemeToDocument,
  type ThemeConfig,
} from './themes';
import type {
  ChatAttachment,
  ChatGroundingMode,
  ChatMessage,
  ChatThread,
  DexAppId,
  DexWindowState,
  MirroringSession,
  TvDevice,
  UserLocation,
  WorkspaceSummaryItem,
} from './types';

const STORAGE_KEY = 'kural_chat_threads_v1';
const PREFS_KEY = 'kural_preferences_v1';

interface AppPreferences {
  uiLanguage: UiLanguage;
  aiLanguageMode: AiLanguageMode;
  jarvisEnabled: boolean;
  jarvisAction: 'chat' | 'live';
  autoSpeakVoiceReplies: boolean;
  creatorName: string;
  termuxMode: boolean;
  termuxCustomPrompt: string;
  themeConfig: ThemeConfig;
}

function loadPreferences(): AppPreferences {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      const savedTheme = parsed.themeConfig;
      const validTheme: ThemeConfig =
        savedTheme &&
        typeof savedTheme === 'object' &&
        typeof savedTheme.bgApp === 'string' &&
        typeof savedTheme.accent === 'string'
          ? {
              ...THEME_PRESETS['gemini-dark'],
              ...savedTheme,
            }
          : THEME_PRESETS['gemini-dark'];
      return {
        uiLanguage:
          parsed.uiLanguage === 'ta' || parsed.uiLanguage === 'tanglish'
            ? parsed.uiLanguage
            : 'en',
        aiLanguageMode:
          parsed.aiLanguageMode === 'tamil_only' ||
          parsed.aiLanguageMode === 'tanglish_only' ||
          parsed.aiLanguageMode === 'english_only'
            ? parsed.aiLanguageMode
            : 'bilingual',
        jarvisEnabled: Boolean(parsed.jarvisEnabled),
        jarvisAction: parsed.jarvisAction === 'live' ? 'live' : 'chat',
        autoSpeakVoiceReplies:
          typeof parsed.autoSpeakVoiceReplies === 'boolean'
            ? parsed.autoSpeakVoiceReplies
            : true,
        creatorName:
          typeof parsed.creatorName === 'string' &&
          parsed.creatorName.trim() &&
          parsed.creatorName.trim().toLowerCase() !== 'havan harris'
            ? parsed.creatorName.trim()
            : 'Harris kumar.k',
        termuxMode:
          typeof parsed.termuxMode === 'boolean' ? parsed.termuxMode : true,
        termuxCustomPrompt:
          typeof parsed.termuxCustomPrompt === 'string'
            ? parsed.termuxCustomPrompt
            : '',
        themeConfig: validTheme,
      };
    }
  } catch {
    // ignore storage errors
  }
  return {
    uiLanguage: 'en',
    aiLanguageMode: 'bilingual',
    jarvisEnabled: false,
    jarvisAction: 'chat',
    autoSpeakVoiceReplies: true,
    creatorName: 'Harris kumar.k',
    termuxMode: true,
    termuxCustomPrompt: '',
    themeConfig: THEME_PRESETS['gemini-dark'],
  };
}

function loadThreads(): ChatThread[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // ignore corrupted localStorage
  }
  return [
    {
      id: `thread-${Date.now()}`,
      title: 'New Conversation',
      updatedAt: Date.now(),
      messages: [],
    },
  ];
}

function buildInitialChatWindow(): DexWindowState {
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
  const vh = typeof window !== 'undefined' ? window.innerHeight - 48 : 720;
  const isMobile = vw < 768;
  const width = Math.min(1040, Math.max(360, vw - 140));
  const height = Math.min(720, Math.max(360, vh - 36));
  const x = Math.max(16, Math.round((vw - width) / 2) + 32);
  const y = Math.max(14, Math.round((vh - height) / 2));

  return {
    id: 'win-chat',
    appId: 'chat',
    title: 'Jarvis',
    x: isMobile ? 0 : x,
    y: isMobile ? 0 : y,
    width,
    height,
    zIndex: 10,
    minimized: false,
    maximized: isMobile,
  };
}

export default function App() {
  const [prefs, setPrefs] = useState<AppPreferences>(loadPreferences);
  const [settingsTab, setSettingsTab] = useState<SettingsTabId>('general');
  const [launcherOpen, setLauncherOpen] = useState(false);
  const [chatSidebarOpen, setChatSidebarOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );

  // Samsung DeX Multi-Window Desktop State
  const workspaceRef = useRef<HTMLDivElement | null>(null);
  const [workspaceBounds, setWorkspaceBounds] = useState<{
    width: number;
    height: number;
  }>(() => ({
    width: typeof window !== 'undefined' ? window.innerWidth : 1280,
    height: typeof window !== 'undefined' ? window.innerHeight - 48 : 720,
  }));
  const [windows, setWindows] = useState<DexWindowState[]>(() => [
    buildInitialChatWindow(),
  ]);
  const [focusedWindowId, setFocusedWindowId] = useState<string | null>('win-chat');
  const [topZIndex, setTopZIndex] = useState(11);

  // TV Screen Mirroring (UI-Only) State
  const [mirroringSession, setMirroringSession] = useState<MirroringSession>({
    active: false,
    device: null,
    startedAt: null,
    transport: 'ui_mirror_only',
  });

  // Chat & Core Feature State
  const [threads, setThreads] = useState<ChatThread[]>(loadThreads);
  const [activeThreadId, setActiveThreadId] = useState<string>(
    () => loadThreads()[0].id
  );
  const [chatMode, setChatMode] = useState<ChatGroundingMode>('auto');
  const [isSending, setIsSending] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [userLocation, setUserLocation] = useState<UserLocation | null>(null);
  const [mapQuery, setMapQuery] = useState('');

  const [autoPlayMessageId, setAutoPlayMessageId] = useState<string | null>(
    null
  );
  const [stopAudioNonce, setStopAudioNonce] = useState(0);
  const [chatAudioBusy, setChatAudioBusy] = useState(false);
  const [jarvisTriggerNonce, setJarvisTriggerNonce] = useState(0);
  const [liveAutoStartNonce, setLiveAutoStartNonce] = useState(0);
  const [jarvisLiveTriggered, setJarvisLiveTriggered] = useState(false);

  // Case A Demo Key quota banner state
  const [gmpQuotaExceeded, setGmpQuotaExceeded] = useState(false);

  // Google Workspace Auth state
  const [user, setUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [workspaceContext, setWorkspaceContext] = useState<
    WorkspaceSummaryItem[]
  >([]);

  const t = TRANSLATIONS[prefs.uiLanguage];

  // Mobile soft-keyboard & visualViewport tracking so bottom controls never collide while typing
  const [isMobileKeyboardOpen, setIsMobileKeyboardOpen] = useState(false);
  const [viewportHeightPx, setViewportHeightPx] = useState<number | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    let blurTimer: number | null = null;
    const baselineHeightRef = { current: window.innerHeight };

    const checkViewport = () => {
      const isNarrow = window.innerWidth < 768;
      if (!isNarrow) {
        setIsMobileKeyboardOpen(false);
        setViewportHeightPx(null);
        return;
      }
      const vv = window.visualViewport;
      if (vv) {
        setViewportHeightPx(Math.round(vv.height));
        const heightDrop = baselineHeightRef.current - vv.height;
        if (heightDrop > 130) {
          setIsMobileKeyboardOpen(true);
          return;
        }
      }
      const active = document.activeElement;
      const isEditableFocused =
        active &&
        (active.tagName === 'TEXTAREA' || active.tagName === 'INPUT');
      setIsMobileKeyboardOpen(Boolean(isEditableFocused));
    };

    const handleFocusIn = (e: FocusEvent) => {
      if (window.innerWidth >= 768) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'TEXTAREA' || target.tagName === 'INPUT')
      ) {
        if (blurTimer) {
          window.clearTimeout(blurTimer);
          blurTimer = null;
        }
        setIsMobileKeyboardOpen(true);
        setLauncherOpen(false);
      }
    };

    const handleFocusOut = () => {
      if (blurTimer) window.clearTimeout(blurTimer);
      blurTimer = window.setTimeout(() => {
        checkViewport();
      }, 140);
    };

    const handleResize = () => {
      if (window.innerHeight > baselineHeightRef.current) {
        baselineHeightRef.current = window.innerHeight;
      }
      checkViewport();
    };

    const vv = window.visualViewport;
    vv?.addEventListener('resize', checkViewport);
    window.addEventListener('resize', handleResize);
    document.addEventListener('focusin', handleFocusIn);
    document.addEventListener('focusout', handleFocusOut);

    return () => {
      if (blurTimer) window.clearTimeout(blurTimer);
      vv?.removeEventListener('resize', checkViewport);
      window.removeEventListener('resize', handleResize);
      document.removeEventListener('focusin', handleFocusIn);
      document.removeEventListener('focusout', handleFocusOut);
    };
  }, []);

  // Keep workspace dimensions synchronized for window bounds
  useEffect(() => {
    const el = workspaceRef.current;
    if (!el) return;
    const update = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setWorkspaceBounds({ width: rect.width, height: rect.height });
      }
    };
    update();
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(update);
      ro.observe(el);
      return () => ro.disconnect();
    }
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);

  useEffect(() => {
    applyThemeToDocument(prefs.themeConfig);
  }, [prefs.themeConfig]);

  useEffect(() => {
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
    } catch {
      // ignore storage errors
    }
  }, [prefs]);

  useEffect(() => {
    document.documentElement.lang = prefs.uiLanguage === 'ta' ? 'ta' : 'en';
  }, [prefs.uiLanguage]);

  useEffect(() => {
    const handleQuota = () => setGmpQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', handleQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', handleQuota);
  }, []);

  useEffect(() => {
    const unsub = initAuth(
      (authedUser, token) => {
        setUser(authedUser);
        setAccessToken(token);
      },
      () => {
        setUser(null);
        setAccessToken(null);
      }
    );
    return () => unsub();
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(threads.slice(0, 20)));
    } catch {
      // ignore storage quota
    }
  }, [threads]);

  const activeThread =
    threads.find((th) => th.id === activeThreadId) || threads[0];

  const activeThreadRef = useRef(activeThread);
  const chatModeRef = useRef(chatMode);
  const prefsRef = useRef(prefs);
  const userLocationRef = useRef(userLocation);
  const workspaceContextRef = useRef(workspaceContext);
  const topZRef = useRef(topZIndex);
  const workspaceBoundsRef = useRef(workspaceBounds);

  useEffect(() => {
    activeThreadRef.current = activeThread;
    chatModeRef.current = chatMode;
    prefsRef.current = prefs;
    userLocationRef.current = userLocation;
    workspaceContextRef.current = workspaceContext;
    topZRef.current = topZIndex;
    workspaceBoundsRef.current = workspaceBounds;
  });

  const getAppTitle = useCallback(
    (appId: DexAppId): string => {
      if (appId === 'chat') return t.appName;
      if (appId === 'settings') return t.dex.settingsWindowTitle;
      return t.nav[appId];
    },
    [t]
  );

  // Sync window titles smoothly if user switches UI language
  useEffect(() => {
    setWindows((prev) =>
      prev.map((w) => ({
        ...w,
        title: getAppTitle(w.appId),
      }))
    );
  }, [getAppTitle]);

  const getAppIcon = useCallback((appId: DexAppId, sizeClass = 'w-4 h-4') => {
    switch (appId) {
      case 'chat':
        return <JarvisSparkleIcon className={sizeClass} />;
      case 'maps':
        return <MapPin className={`${sizeClass} text-emerald-400`} />;
      case 'live':
        return <Radio className={`${sizeClass} text-sky-400`} />;
      case 'workspace':
        return <Briefcase className={`${sizeClass} text-amber-400`} />;
      case 'match':
        return <Sparkles className={`${sizeClass} text-violet-400`} />;
      case 'settings':
        return <Settings className={`${sizeClass} text-[var(--accent)]`} />;
    }
  }, []);

  const focusWindow = useCallback((id: string) => {
    const nextZ = topZRef.current + 1;
    setTopZIndex(nextZ);
    setFocusedWindowId(id);
    setWindows((prev) =>
      prev.map((w) =>
        w.id === id ? { ...w, minimized: false, zIndex: nextZ } : w
      )
    );
  }, []);

  const launchOrFocusApp = useCallback(
    (appId: DexAppId, optionalSettingsTab?: SettingsTabId) => {
      if (appId === 'settings' && optionalSettingsTab) {
        setSettingsTab(optionalSettingsTab);
      }
      const nextZ = topZRef.current + 1;
      setTopZIndex(nextZ);
      const winId = `win-${appId}`;
      setFocusedWindowId(winId);

      setWindows((prev) => {
        const existing = prev.find((w) => w.id === winId);
        if (existing) {
          return prev.map((w) =>
            w.id === winId ? { ...w, minimized: false, zIndex: nextZ } : w
          );
        }

        const bounds = workspaceBoundsRef.current;
        const vw = Math.max(360, bounds.width || 1200);
        const vh = Math.max(320, bounds.height || 680);
        const isMobile = vw < 768;

        const baseSize =
          appId === 'settings'
            ? { w: 780, h: 610 }
            : appId === 'maps' || appId === 'workspace'
              ? { w: 940, h: 650 }
              : appId === 'live' || appId === 'match'
                ? { w: 840, h: 610 }
                : { w: 980, h: 670 };

        const width = Math.min(baseSize.w, Math.max(340, vw - 40));
        const height = Math.min(baseSize.h, Math.max(280, vh - 32));
        const stagger = (prev.length % 5) * 28;
        const x = Math.max(
          16,
          Math.min(vw - width - 16, Math.round((vw - width) / 2) + stagger)
        );
        const y = Math.max(
          14,
          Math.min(vh - height - 14, Math.round((vh - height) / 2) + stagger - 16)
        );

        const newWindow: DexWindowState = {
          id: winId,
          appId,
          title: getAppTitle(appId),
          x: isMobile ? 0 : x,
          y: isMobile ? 0 : y,
          width,
          height,
          zIndex: nextZ,
          minimized: false,
          maximized: isMobile,
        };
        return [...prev, newWindow];
      });
    },
    [getAppTitle]
  );

  const minimizeWindow = useCallback((id: string) => {
    setWindows((prev) => {
      const updated = prev.map((w) =>
        w.id === id ? { ...w, minimized: true } : w
      );
      const topRemaining = updated
        .filter((w) => !w.minimized)
        .sort((a, b) => b.zIndex - a.zIndex)[0];
      setFocusedWindowId(topRemaining ? topRemaining.id : null);
      return updated;
    });
  }, []);

  const toggleMaximizeWindow = useCallback((id: string) => {
    const nextZ = topZRef.current + 1;
    setTopZIndex(nextZ);
    setFocusedWindowId(id);
    setWindows((prev) =>
      prev.map((w) =>
        w.id === id
          ? { ...w, maximized: !w.maximized, minimized: false, zIndex: nextZ }
          : w
      )
    );
  }, []);

  const closeWindow = useCallback((id: string) => {
    setWindows((prev) => {
      const remaining = prev.filter((w) => w.id !== id);
      const topRemaining = remaining
        .filter((w) => !w.minimized)
        .sort((a, b) => b.zIndex - a.zIndex)[0];
      setFocusedWindowId(topRemaining ? topRemaining.id : null);
      return remaining;
    });
  }, []);

  const updateWindowGeometry = useCallback(
    (
      id: string,
      patch: Partial<Pick<DexWindowState, 'x' | 'y' | 'width' | 'height'>>
    ) => {
      setWindows((prev) =>
        prev.map((w) => (w.id === id ? { ...w, ...patch } : w))
      );
    },
    []
  );

  const focusOrToggleFromTaskbar = useCallback(
    (id: string) => {
      const target = windows.find((w) => w.id === id);
      if (!target) return;
      if (target.id === focusedWindowId && !target.minimized) {
        minimizeWindow(id);
      } else {
        focusWindow(id);
      }
    },
    [windows, focusedWindowId, minimizeWindow, focusWindow]
  );

  const tileVisibleWindows = useCallback(() => {
    const bounds = workspaceBoundsRef.current;
    const vw = Math.max(640, bounds.width || 1200);
    const vh = Math.max(400, bounds.height || 680);
    const gap = 12;

    setWindows((prev) => {
      const active = prev.filter((w) => !w.minimized);
      const count = active.length;
      if (count === 0) return prev;
      const cols = count === 1 ? 1 : 2;
      const rows = Math.ceil(count / cols);
      const cellW = Math.floor((vw - gap * (cols + 1)) / cols);
      const cellH = Math.floor((vh - gap * (rows + 1)) / rows);

      let idx = 0;
      return prev.map((w) => {
        if (w.minimized) return w;
        const col = idx % cols;
        const row = Math.floor(idx / cols);
        idx += 1;
        return {
          ...w,
          maximized: false,
          x: gap + col * (cellW + gap),
          y: gap + row * (cellH + gap),
          width: cellW,
          height: cellH,
        };
      });
    });
  }, []);

  const handleStartMirroring = useCallback(async (device: TvDevice) => {
    const session = await startTvScreenMirroring(device);
    setMirroringSession(session);
  }, []);

  const handleStopMirroring = useCallback(async () => {
    const stopped = await stopTvScreenMirroring(mirroringSession.device);
    setMirroringSession(stopped);
  }, [mirroringSession.device]);

  const handleUiLanguageChange = (lang: UiLanguage) => {
    setPrefs((prev) => ({
      ...prev,
      uiLanguage: lang,
      aiLanguageMode:
        lang === 'ta'
          ? 'tamil_only'
          : lang === 'tanglish'
            ? 'tanglish_only'
            : 'bilingual',
    }));
  };

  const handleQuickDarkLightToggle = () => {
    setPrefs((prev) => ({
      ...prev,
      themeConfig:
        prev.themeConfig.mode === 'dark'
          ? {
              ...THEME_PRESETS['gemini-light'],
              radiusStyle: prev.themeConfig.radiusStyle,
            }
          : {
              ...THEME_PRESETS['gemini-dark'],
              radiusStyle: prev.themeConfig.radiusStyle,
            },
    }));
  };

  const handleRequestLocation = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserLocation({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        });
      },
      () => {
        // Ignore if user denies permission
      },
      { enableHighAccuracy: false, timeout: 8000 }
    );
  };

  const handleNewChat = useCallback(() => {
    const newThread: ChatThread = {
      id: `thread-${Date.now()}`,
      title: t.sidebar.newConversationTitle,
      updatedAt: Date.now(),
      messages: [],
    };
    setThreads((prev) => [newThread, ...prev]);
    setActiveThreadId(newThread.id);
    launchOrFocusApp('chat');
  }, [t.sidebar.newConversationTitle, launchOrFocusApp]);

  const handleDeleteThread = (id: string) => {
    setThreads((prev) => {
      const remaining = prev.filter((th) => th.id !== id);
      if (remaining.length === 0) {
        const fresh: ChatThread = {
          id: `thread-${Date.now()}`,
          title: t.sidebar.newConversationTitle,
          updatedAt: Date.now(),
          messages: [],
        };
        setActiveThreadId(fresh.id);
        return [fresh];
      }
      if (activeThreadId === id) {
        setActiveThreadId(remaining[0].id);
      }
      return remaining;
    });
  };

  const handleSendMessage = useCallback(
    async (
      text: string,
      attachment?: ChatAttachment | null,
      viaVoice = false
    ) => {
      setChatError(null);
      const thread = activeThreadRef.current;
      const currentPrefs = prefsRef.current;
      const wsCtx = workspaceContextRef.current;

      const userMsg: ChatMessage = {
        id: `u-${Date.now()}`,
        role: 'user',
        text,
        timestamp: Date.now(),
        attachment: attachment
          ? { name: attachment.name, mimeType: attachment.mimeType }
          : undefined,
      };

      const updatedMessages = [...thread.messages, userMsg];
      const nextTitle =
        thread.messages.length === 0
          ? text.slice(0, 42) + (text.length > 42 ? '…' : '')
          : thread.title;

      setThreads((prev) =>
        prev.map((th) =>
          th.id === thread.id
            ? {
                ...th,
                title: nextTitle,
                updatedAt: Date.now(),
                messages: updatedMessages,
              }
            : th
        )
      );

      setIsSending(true);
      try {
        const wsContextString =
          wsCtx.length > 0
            ? wsCtx.map((w) => `[${w.source}] ${w.title}: ${w.detail}`).join('\n')
            : undefined;

        const payload = JSON.stringify({
          messages: updatedMessages.map((m) => ({
            role: m.role,
            text: m.text,
          })),
          mode: chatModeRef.current,
          aiLanguageMode: currentPrefs.aiLanguageMode,
          creatorName: currentPrefs.creatorName,
          termuxMode: currentPrefs.termuxMode,
          customInstruction: currentPrefs.termuxCustomPrompt,
          userLocation: userLocationRef.current,
          workspaceContext: wsContextString,
          attachment: attachment || null,
        });

        let res = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: payload,
        });
        if (res.status === 503 || res.status === 429) {
          await new Promise((r) => setTimeout(r, 1200));
          res = await fetch('/api/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: payload,
          });
        }
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || 'Assistant failed to respond.');
        }

        const modelMsgId = `m-${Date.now()}`;
        const modelMsg: ChatMessage = {
          id: modelMsgId,
          role: 'model',
          text: data.text || 'I could not generate a response.',
          timestamp: Date.now(),
          modelUsed: data.modelUsed,
          groundingMode: data.groundingMode,
          webSources: data.webSources,
          mapSources: data.mapSources,
        };

        setThreads((prev) =>
          prev.map((th) =>
            th.id === thread.id
              ? {
                  ...th,
                  updatedAt: Date.now(),
                  messages: [...updatedMessages, modelMsg],
                }
              : th
          )
        );

        if (viaVoice && currentPrefs.autoSpeakVoiceReplies) {
          setAutoPlayMessageId(modelMsgId);
        }
      } catch (err) {
        setChatError(
          err instanceof Error ? err.message : 'Unable to contact assistant.'
        );
      } finally {
        setIsSending(false);
      }
    },
    []
  );

  const liveWindowVisible = windows.some(
    (w) => w.appId === 'live' && !w.minimized
  );

  // Jarvis wake-word voice recognition ("Jarvis" / "ஜார்விஸ்" / "ஜாவிஸ்")
  const jarvis = useJarvisVoice({
    enabled: prefs.jarvisEnabled,
    paused: chatAudioBusy || liveWindowVisible,
    triggerNonce: jarvisTriggerNonce,
    uiLanguage: prefs.uiLanguage,
    onWakeDetected: () => {
      setStopAudioNonce((n) => n + 1);
      setAutoPlayMessageId(null);
    },
    onCommand: (commandText) => {
      setStopAudioNonce((n) => n + 1);
      if (prefsRef.current.jarvisAction === 'live') {
        setJarvisLiveTriggered(true);
        launchOrFocusApp('live');
        setLiveAutoStartNonce((n) => n + 1);
      } else {
        launchOrFocusApp('chat');
        void handleSendMessage(commandText, null, true);
      }
    },
    onWakeOnly: () => {
      setStopAudioNonce((n) => n + 1);
      if (prefsRef.current.jarvisAction === 'live') {
        setJarvisLiveTriggered(true);
        launchOrFocusApp('live');
        setLiveAutoStartNonce((n) => n + 1);
      }
    },
  });

  const handleSignIn = async (includeChatScopes = true) => {
    setIsLoggingIn(true);
    setAuthError(null);
    try {
      const res = await googleSignIn(includeChatScopes);
      if (res) {
        setUser(res.user);
        setAccessToken(res.accessToken);
      }
    } catch (err) {
      setAuthError(
        err instanceof Error
          ? err.message
          : 'Google Sign-In failed. Try unchecking Google Chat scopes if using a personal Gmail account.'
      );
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleSignOut = async () => {
    await logout();
    setUser(null);
    setAccessToken(null);
  };

  const dexApps: DexAppDescriptor[] = useMemo(
    () => [
      {
        id: 'chat',
        label: t.appName,
        description: t.breadcrumbs.chat,
        icon: <JarvisSparkleIcon className="w-6 h-6" />,
      },
      {
        id: 'maps',
        label: t.nav.maps,
        description: t.breadcrumbs.maps,
        icon: <MapPin className="w-5 h-5 text-emerald-400" />,
      },
      {
        id: 'live',
        label: t.nav.live,
        description: t.breadcrumbs.live,
        icon: <Radio className="w-5 h-5 text-sky-400" />,
      },
      {
        id: 'workspace',
        label: t.nav.workspace,
        description: t.breadcrumbs.workspace,
        icon: <Briefcase className="w-5 h-5 text-amber-400" />,
      },
      {
        id: 'match',
        label: t.nav.match,
        description: t.breadcrumbs.match,
        icon: <Sparkles className="w-5 h-5 text-violet-400" />,
      },
      {
        id: 'settings',
        label: t.dex.settingsWindowTitle,
        description: t.settings.subtitle,
        icon: <Settings className="w-5 h-5 text-[var(--accent)]" />,
      },
    ],
    [t]
  );

  const isDark = prefs.themeConfig.mode === 'dark';

  const renderWindowContent = (win: DexWindowState) => {
    switch (win.appId) {
      case 'chat':
        return (
          <div className="h-full flex min-h-0 overflow-hidden bg-[var(--bg-app)]">
            {/* Internal Collapsible Conversations & Account Rail */}
            {chatSidebarOpen && (
              <aside className="w-[236px] shrink-0 border-r border-[var(--border-subtle)] bg-[var(--bg-sidebar)] flex flex-col min-h-0">
                <div className="p-2.5 border-b border-[var(--border-subtle)] flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={handleNewChat}
                    className="flex-1 px-3 py-2 rounded-xl bg-[var(--bg-surface-2)] hover:border-[var(--accent)] border border-[var(--border-subtle)] text-[var(--text-primary)] text-xs font-medium flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
                    <span className="truncate">
                      {t.sidebar.newConversationTitle}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setChatSidebarOpen(false)}
                    title={t.sidebar.toggleSidebar}
                    className="p-2 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-2)] cursor-pointer"
                  >
                    <PanelLeft className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto px-2.5 py-2.5 space-y-1.5">
                  <div className="px-1.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                    {t.sidebar.conversations}
                  </div>
                  {threads.map((th) => {
                    const selected = th.id === activeThread.id;
                    return (
                      <div
                        key={th.id}
                        className={`group flex items-center justify-between gap-1.5 px-2.5 py-1.5 rounded-xl text-xs transition-colors ${
                          selected
                            ? 'bg-[var(--accent-soft)] text-[var(--text-primary)] font-medium'
                            : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface-2)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => setActiveThreadId(th.id)}
                          className="flex-1 text-left truncate cursor-pointer"
                        >
                          {th.title === 'New Conversation'
                            ? t.sidebar.newConversationTitle
                            : th.title}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteThread(th.id)}
                          className="opacity-0 group-hover:opacity-100 text-[var(--text-secondary)] hover:text-rose-400 cursor-pointer"
                          aria-label="Delete conversation"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    );
                  })}
                </div>

                <div className="p-2.5 border-t border-[var(--border-subtle)] space-y-1.5">
                  {user && accessToken ? (
                    <div className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl bg-[var(--bg-surface-2)]">
                      <div className="min-w-0">
                        <div className="text-[11px] font-semibold text-[var(--text-primary)] truncate">
                          {user.displayName || t.sidebar.workspaceConnected}
                        </div>
                        <div className="text-[10px] text-[var(--text-secondary)] truncate">
                          {user.email}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleSignOut()}
                        className="text-[11px] text-[var(--accent)] hover:underline shrink-0 cursor-pointer"
                      >
                        {t.sidebar.signOut}
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={isLoggingIn}
                      onClick={() => void handleSignIn(true)}
                      className="gsi-material-button"
                    >
                      <div className="gsi-material-button-state" />
                      <div className="gsi-material-button-content-wrapper">
                        <div className="gsi-material-button-icon">
                          <svg
                            version="1.1"
                            xmlns="http://www.w3.org/2000/svg"
                            viewBox="0 0 48 48"
                            style={{ display: 'block' }}
                          >
                            <path
                              fill="#EA4335"
                              d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                            />
                            <path
                              fill="#4285F4"
                              d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                            />
                            <path
                              fill="#FBBC05"
                              d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                            />
                            <path
                              fill="#34A853"
                              d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                            />
                          </svg>
                        </div>
                        <span className="gsi-material-button-contents">
                          {isLoggingIn ? t.sidebar.signingIn : t.sidebar.signIn}
                        </span>
                      </div>
                    </button>
                  )}
                </div>
              </aside>
            )}

            <div className="flex-1 flex flex-col min-w-0 min-h-0">
              {/* Compact Window Sub-header for Thread Rail Toggle + Errors */}
              <div className="px-3 py-1.5 border-b border-[var(--border-subtle)]/70 flex items-center justify-between gap-2 bg-[var(--bg-app)] shrink-0">
                <div className="flex items-center gap-2 min-w-0">
                  {!chatSidebarOpen && (
                    <button
                      type="button"
                      onClick={() => setChatSidebarOpen(true)}
                      className="px-2.5 py-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-2)] text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <PanelLeft className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">
                        {t.sidebar.conversations}
                      </span>
                    </button>
                  )}
                  <span className="text-xs text-[var(--text-secondary)] truncate">
                    {activeThread.title === 'New Conversation'
                      ? t.sidebar.newConversationTitle
                      : activeThread.title}
                  </span>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => launchOrFocusApp('settings', 'multi_windows')}
                    className="px-2.5 py-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-2)] text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Tv className="w-3 h-3 text-[var(--accent)]" />
                    <span className="hidden sm:inline">
                      {t.dex.tvMirroringShortcut}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={handleNewChat}
                    className="px-2.5 py-1 rounded-lg bg-[var(--accent)] text-[var(--accent-fg)] text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer hover:opacity-90"
                  >
                    <Plus className="w-3 h-3" />
                    <span>{t.sidebar.newChat}</span>
                  </button>
                </div>
              </div>

              {authError && (
                <div className="px-4 py-1.5 bg-rose-500/15 border-b border-rose-500/30 text-rose-300 text-xs flex items-center justify-between shrink-0">
                  <span>{authError}</span>
                  <button
                    type="button"
                    onClick={() => setAuthError(null)}
                    className="underline font-medium cursor-pointer"
                  >
                    {t.chat.dismiss}
                  </button>
                </div>
              )}

              {chatError && (
                <div className="px-4 py-1.5 bg-rose-500/15 border-b border-rose-500/30 text-rose-300 text-xs flex items-center justify-between shrink-0">
                  <span>{chatError}</span>
                  <button
                    type="button"
                    onClick={() => setChatError(null)}
                    className="underline font-medium cursor-pointer"
                  >
                    {t.chat.dismiss}
                  </button>
                </div>
              )}

              <div className="flex-1 min-h-0">
                <BilingualChat
                  t={t.chat}
                  uiLanguage={prefs.uiLanguage}
                  messages={activeThread.messages}
                  isSending={isSending}
                  mode={chatMode}
                  onModeChange={setChatMode}
                  userLocation={userLocation}
                  onRequestLocation={handleRequestLocation}
                  workspaceContextCount={workspaceContext.length}
                  onClearWorkspaceContext={() => setWorkspaceContext([])}
                  onOpenWorkspace={() => launchOrFocusApp('workspace')}
                  onSendMessage={(text, att, viaVoice) =>
                    void handleSendMessage(text, att, viaVoice)
                  }
                  onOpenOnMap={(placeQuery) => {
                    setMapQuery(placeQuery);
                    launchOrFocusApp('maps');
                  }}
                  jarvisEnabled={prefs.jarvisEnabled}
                  onToggleJarvis={() =>
                    setPrefs((prev) => ({
                      ...prev,
                      jarvisEnabled: !prev.jarvisEnabled,
                    }))
                  }
                  jarvisState={jarvis.wakeState}
                  jarvisLastHeard={jarvis.lastHeard}
                  jarvisSecondsLeft={jarvis.secondsLeft}
                  jarvisError={jarvis.error}
                  jarvisNotice={jarvis.notice}
                  autoPlayMessageId={autoPlayMessageId}
                  onAutoPlayHandled={() => setAutoPlayMessageId(null)}
                  stopAudioNonce={stopAudioNonce}
                  onAudioBusyChange={setChatAudioBusy}
                  onInterruptAndListen={() =>
                    setJarvisTriggerNonce((n) => n + 1)
                  }
                  termuxMode={prefs.termuxMode}
                  onToggleTermuxMode={() =>
                    setPrefs((prev) => ({ ...prev, termuxMode: !prev.termuxMode }))
                  }
                />
              </div>
            </div>
          </div>
        );

      case 'maps':
        return (
          <MapsExplorer
            t={t.maps}
            uiLanguage={prefs.uiLanguage}
            initialQuery={mapQuery}
            userLocation={userLocation}
            onRequestLocation={handleRequestLocation}
            onAskAssistant={(prompt) => {
              launchOrFocusApp('chat');
              void handleSendMessage(prompt);
            }}
          />
        );

      case 'live':
        return (
          <LiveStudio
            t={t.live}
            uiLanguage={prefs.uiLanguage}
            aiLanguageMode={prefs.aiLanguageMode}
            creatorName={prefs.creatorName}
            termuxMode={prefs.termuxMode}
            autoStartNonce={liveAutoStartNonce}
            jarvisTriggered={jarvisLiveTriggered}
          />
        );

      case 'workspace':
        return (
          <WorkspaceHub
            t={t.workspace}
            uiLanguage={prefs.uiLanguage}
            user={user}
            accessToken={accessToken}
            isLoggingIn={isLoggingIn}
            onSignIn={(inc) => void handleSignIn(inc)}
            onSignOut={() => void handleSignOut()}
            attachedItems={workspaceContext}
            onAttachContext={(item) => {
              setWorkspaceContext((prev) =>
                prev.some((x) => x.title === item.title)
                  ? prev
                  : [...prev, item]
              );
            }}
          />
        );

      case 'match':
        return (
          <SmartMatch
            t={t.match}
            uiLanguage={prefs.uiLanguage}
            onSendToChat={(prompt) => {
              launchOrFocusApp('chat');
              void handleSendMessage(prompt);
            }}
          />
        );

      case 'settings':
        return (
          <SettingsPanel
            embedded
            initialTab={settingsTab}
            t={t.settings}
            tTheme={t.theme}
            uiLanguage={prefs.uiLanguage}
            onUiLanguageChange={handleUiLanguageChange}
            aiLanguageMode={prefs.aiLanguageMode}
            onAiLanguageModeChange={(aiLanguageMode) =>
              setPrefs((prev) => ({ ...prev, aiLanguageMode }))
            }
            jarvisEnabled={prefs.jarvisEnabled}
            onJarvisEnabledChange={(jarvisEnabled) =>
              setPrefs((prev) => ({ ...prev, jarvisEnabled }))
            }
            jarvisAction={prefs.jarvisAction}
            onJarvisActionChange={(jarvisAction) =>
              setPrefs((prev) => ({ ...prev, jarvisAction }))
            }
            autoSpeakVoiceReplies={prefs.autoSpeakVoiceReplies}
            onAutoSpeakChange={(autoSpeakVoiceReplies) =>
              setPrefs((prev) => ({ ...prev, autoSpeakVoiceReplies }))
            }
            creatorName={prefs.creatorName}
            onCreatorNameChange={(creatorName) =>
              setPrefs((prev) => ({ ...prev, creatorName }))
            }
            termuxMode={prefs.termuxMode}
            onTermuxModeChange={(termuxMode) =>
              setPrefs((prev) => ({ ...prev, termuxMode }))
            }
            termuxCustomPrompt={prefs.termuxCustomPrompt}
            onTermuxCustomPromptChange={(termuxCustomPrompt) =>
              setPrefs((prev) => ({ ...prev, termuxCustomPrompt }))
            }
            themeConfig={prefs.themeConfig}
            onThemeChange={(themeConfig) =>
              setPrefs((prev) => ({ ...prev, themeConfig }))
            }
            mirroringSession={mirroringSession}
            onStartMirroring={handleStartMirroring}
            onStopMirroring={handleStopMirroring}
          />
        );
    }
  };

  return (
    <div
      style={viewportHeightPx ? { height: `${viewportHeightPx}px` } : undefined}
      className="h-dvh flex flex-col bg-[var(--bg-app)] text-[var(--text-primary)] overflow-hidden transition-colors duration-200"
    >
      {/* Mandatory Case A Google Maps Quota Banner */}
      {gmpQuotaExceeded && (
        <div className="bg-amber-500/15 border-b border-amber-500/30 text-amber-200 px-4 py-1.5 text-xs text-center shrink-0 z-50">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

      {/* Clean UI-Only Screen Mirroring Top Status Bar (status + TV name + Disconnect only) */}
      {mirroringSession.active && mirroringSession.device && (
        <div className="h-10 px-4 bg-[var(--accent-soft)] border-b border-[var(--accent)]/50 flex items-center justify-between gap-3 shrink-0 z-40">
          <div className="flex items-center gap-2 min-w-0 text-xs">
            <Tv className="w-4 h-4 text-[var(--accent)] shrink-0" />
            <span className="font-semibold text-[var(--text-primary)] whitespace-nowrap">
              {t.settings.mirroringOnlyTitle}
            </span>
            <span className="text-[var(--text-secondary)]">·</span>
            <span className="text-[var(--accent)] font-medium truncate">
              {t.settings.mirroringOnlyStatus} — {mirroringSession.device.name}
            </span>
          </div>

          <button
            type="button"
            onClick={() => void handleStopMirroring()}
            className="px-3 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors shrink-0"
          >
            <Power className="w-3.5 h-3.5" />
            <span>{t.settings.disconnectMirroring}</span>
          </button>
        </div>
      )}

      {/* Samsung DeX Desktop Workspace Viewport */}
      <main
        ref={workspaceRef}
        className="flex-1 min-h-0 relative overflow-hidden bg-[var(--bg-app)]"
      >
        {/* Ambient Futuristic Wallpaper Glow & Center Jarvis Crest */}
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none flex items-center justify-center opacity-20"
          style={{
            background:
              'radial-gradient(circle at 50% 45%, var(--accent-soft) 0%, transparent 65%)',
          }}
        >
          <div className="flex flex-col items-center gap-2 select-none">
            <JarvisSparkleIcon className="w-28 h-28 opacity-75" />
            <span className="font-display text-xs tracking-[0.3em] uppercase text-[var(--text-secondary)]">
              J.A.R.V.I.S. DeX
            </span>
          </div>
        </div>

        {/* Desktop App Shortcut Grid */}
        <div className="absolute top-4 left-4 bottom-4 flex flex-col flex-wrap content-start gap-3 z-0 pointer-events-auto">
          {dexApps.map((app) => (
            <button
              key={app.id}
              type="button"
              onClick={() => launchOrFocusApp(app.id)}
              className="w-[82px] p-2 rounded-2xl hover:bg-[var(--bg-surface)]/80 border border-transparent hover:border-[var(--border-subtle)] flex flex-col items-center text-center gap-1.5 cursor-pointer transition-colors"
            >
              <div className="w-11 h-11 rounded-2xl bg-[var(--bg-sidebar)]/90 border border-[var(--border-subtle)] shadow-sm flex items-center justify-center">
                {app.icon}
              </div>
              <span className="text-[11px] font-medium text-[var(--text-primary)] leading-tight line-clamp-2">
                {app.label}
              </span>
            </button>
          ))}

          <button
            type="button"
            onClick={() => launchOrFocusApp('settings', 'multi_windows')}
            className="w-[82px] p-2 rounded-2xl hover:bg-[var(--bg-surface)]/80 border border-transparent hover:border-[var(--border-subtle)] flex flex-col items-center text-center gap-1.5 cursor-pointer transition-colors"
          >
            <div className="w-11 h-11 rounded-2xl bg-[var(--bg-sidebar)]/90 border border-[var(--border-subtle)] shadow-sm flex items-center justify-center">
              <Monitor className="w-5 h-5 text-[var(--accent)]" />
            </div>
            <span className="text-[11px] font-medium text-[var(--text-primary)] leading-tight line-clamp-2">
              {t.settings.tabMultiWindows}
            </span>
          </button>

          <button
            type="button"
            onClick={() => launchOrFocusApp('settings', 'themes')}
            className="w-[82px] p-2 rounded-2xl hover:bg-[var(--bg-surface)]/80 border border-transparent hover:border-[var(--border-subtle)] flex flex-col items-center text-center gap-1.5 cursor-pointer transition-colors"
          >
            <div className="w-11 h-11 rounded-2xl bg-[var(--bg-sidebar)]/90 border border-[var(--border-subtle)] shadow-sm flex items-center justify-center">
              <Palette className="w-5 h-5 text-pink-400" />
            </div>
            <span className="text-[11px] font-medium text-[var(--text-primary)] leading-tight line-clamp-2">
              {t.sidebar.themesBtn}
            </span>
          </button>
        </div>

        {/* Floating Multi-Windows */}
        {windows.map((win) => (
          <DexWindow
            key={win.id}
            win={win}
            isFocused={win.id === focusedWindowId && !win.minimized}
            icon={getAppIcon(win.appId, 'w-4 h-4')}
            workspaceBounds={workspaceBounds}
            onFocus={focusWindow}
            onMinimize={minimizeWindow}
            onToggleMaximize={toggleMaximizeWindow}
            onClose={closeWindow}
            onGeometryChange={updateWindowGeometry}
          >
            {renderWindowContent(win)}
          </DexWindow>
        ))}
      </main>

      {/* Samsung DeX App Launcher Drawer */}
      <DexLauncher
        isOpen={launcherOpen}
        onClose={() => setLauncherOpen(false)}
        apps={dexApps}
        onLaunchApp={(appId) => launchOrFocusApp(appId)}
        onOpenMultiWindowsSettings={() =>
          launchOrFocusApp('settings', 'multi_windows')
        }
        onNewChat={handleNewChat}
        tDex={t.dex}
      />

      {/* Bottom Samsung DeX Taskbar & System Dock (hidden during mobile typing for full keyboard clearance) */}
      {!isMobileKeyboardOpen && (
        <DexTaskbar
          windows={windows}
          focusedWindowId={focusedWindowId}
          launcherOpen={launcherOpen}
          onToggleLauncher={() => setLauncherOpen((o) => !o)}
          onFocusOrToggleWindow={focusOrToggleFromTaskbar}
          onLaunchApp={(appId) => launchOrFocusApp(appId)}
          onTileWindows={tileVisibleWindows}
          onOpenTvMirroringSettings={() =>
            launchOrFocusApp('settings', 'multi_windows')
          }
          getAppIcon={(appId) => getAppIcon(appId, 'w-4 h-4')}
          uiLanguage={prefs.uiLanguage}
          onUiLanguageChange={handleUiLanguageChange}
          isDark={isDark}
          onToggleDarkLight={handleQuickDarkLightToggle}
          mirroringSession={mirroringSession}
          tDex={t.dex}
        />
      )}
    </div>
  );
}
