import type { MirroringSession, TvDevice } from '../types';

/**
 * Native Android APK Bridge Interface
 * Exposed by Capacitor (`Capacitor.Plugins.JarvisMediaRouter`) or Android WebView
 * `@JavascriptInterface` (`window.JarvisAndroidDisplay`) backed by Android `MediaRouter`,
 * Cast SDK, and `DisplayManager` Wireless Display APIs.
 */
export interface JarvisAndroidDisplayBridge {
  discoverMediaRoutes(): Promise<string | { devices?: string | TvDevice[] }> | string;
  startScreenMirroring(
    arg: string | { deviceId: string }
  ): Promise<boolean | { connected?: boolean }> | boolean;
  stopScreenMirroring(
    arg: string | { deviceId: string }
  ): Promise<boolean | { disconnected?: boolean }> | boolean;
}

interface PresentationConnectionLike {
  state?: string;
  terminate?: () => void;
  close?: () => void;
}

interface PresentationRequestLike {
  start: () => Promise<PresentationConnectionLike>;
  getAvailability?: () => Promise<{ value: boolean }>;
}

interface PresentationWindowLike {
  PresentationRequest?: new (urls: string[]) => PresentationRequestLike;
  JarvisAndroidDisplay?: JarvisAndroidDisplayBridge;
  Capacitor?: {
    Plugins?: {
      JarvisMediaRouter?: JarvisAndroidDisplayBridge;
    };
  };
}

const PREVIEW_SMART_TVS: TvDevice[] = [
  {
    id: 'tv-samsung-qled-living',
    name: 'Samsung QLED 4K TV',
    model: 'Living Room · Smart View / Miracast',
    protocol: 'wireless_display',
    resolution: '3840 × 2160',
    isPreviewFallback: true,
  },
  {
    id: 'tv-lg-webos-bedroom',
    name: 'LG webOS OLED TV',
    model: 'Bedroom · Wireless Display',
    protocol: 'wireless_display',
    resolution: '3840 × 2160',
    isPreviewFallback: true,
  },
  {
    id: 'tv-sony-bravia-studio',
    name: 'Sony Bravia Android TV',
    model: 'Studio · Cast / MediaRouter',
    protocol: 'chromecast',
    resolution: '1920 × 1080',
    isPreviewFallback: true,
  },
  {
    id: 'tv-samsung-m8-desk',
    name: 'Samsung Smart Monitor M8',
    model: 'Workspace · Wireless DeX Display',
    protocol: 'web_presentation',
    resolution: '3840 × 2160',
    isPreviewFallback: true,
  },
];

let activePresentationConnection: PresentationConnectionLike | null = null;

function isCapacitorPluginActive(): boolean {
  const win = window as unknown as PresentationWindowLike;
  return Boolean(win.Capacitor?.Plugins?.JarvisMediaRouter);
}

function getNativeAndroidBridge(): JarvisAndroidDisplayBridge | null {
  const win = window as unknown as PresentationWindowLike;
  return (
    win.Capacitor?.Plugins?.JarvisMediaRouter ||
    win.JarvisAndroidDisplay ||
    null
  );
}

export function getDisplayDiscoveryCapabilities(): {
  nativeAndroidAvailable: boolean;
  webPresentationSupported: boolean;
} {
  const win = window as unknown as PresentationWindowLike;
  const navPresentation =
    typeof navigator !== 'undefined' && 'presentation' in navigator;
  return {
    nativeAndroidAvailable: Boolean(getNativeAndroidBridge()),
    webPresentationSupported:
      Boolean(win.PresentationRequest) || navPresentation,
  };
}

export async function discoverTvDevices(): Promise<{
  devices: TvDevice[];
  source: 'android_mediarouter' | 'web_presentation' | 'preview_fallback';
}> {
  const nativeBridge = getNativeAndroidBridge();
  if (nativeBridge) {
    try {
      const raw = await nativeBridge.discoverMediaRoutes();
      const rawList =
        raw && typeof raw === 'object' && !Array.isArray(raw) && 'devices' in raw
          ? raw.devices
          : raw;
      const parsed =
        typeof rawList === 'string' ? JSON.parse(rawList) : rawList;
      if (Array.isArray(parsed) && parsed.length > 0) {
        return {
          devices: parsed as TvDevice[],
          source: 'android_mediarouter',
        };
      }
    } catch {
      // Fallback gracefully if native bridge returns no local routes
    }
  }

  const win = window as unknown as PresentationWindowLike;
  if (win.PresentationRequest) {
    try {
      const req = new win.PresentationRequest([window.location.href]);
      if (req.getAvailability) {
        const availability = await req.getAvailability();
        if (availability?.value) {
          return {
            devices: [
              {
                id: 'web-presentation-display',
                name: 'External Wireless / HDMI Display',
                model: 'Web Presentation API Display',
                protocol: 'web_presentation',
                resolution: 'Auto',
                isPreviewFallback: false,
              },
              ...PREVIEW_SMART_TVS,
            ],
            source: 'web_presentation',
          };
        }
      }
    } catch {
      // Presentation API may throw in restricted iframes; fall back cleanly
    }
  }

  return {
    devices: PREVIEW_SMART_TVS,
    source: 'preview_fallback',
  };
}

export async function startTvScreenMirroring(
  device: TvDevice
): Promise<MirroringSession> {
  const nativeBridge = getNativeAndroidBridge();
  if (nativeBridge) {
    try {
      await nativeBridge.startScreenMirroring(
        isCapacitorPluginActive() ? { deviceId: device.id } : device.id
      );
      return {
        active: true,
        device,
        startedAt: Date.now(),
        transport: 'native_android',
      };
    } catch {
      // Fall through to Web Presentation or UI-only mirroring mode
    }
  }

  const win = window as unknown as PresentationWindowLike;
  if (
    device.protocol === 'web_presentation' &&
    !device.isPreviewFallback &&
    win.PresentationRequest
  ) {
    try {
      const req = new win.PresentationRequest([window.location.href]);
      activePresentationConnection = await req.start();
      return {
        active: true,
        device,
        startedAt: Date.now(),
        transport: 'web_presentation',
      };
    } catch {
      // User dismissed browser picker or sandbox blocks Presentation API
    }
  }

  return {
    active: true,
    device,
    startedAt: Date.now(),
    transport: 'ui_mirror_only',
  };
}

export async function stopTvScreenMirroring(
  device: TvDevice | null
): Promise<MirroringSession> {
  const nativeBridge = getNativeAndroidBridge();
  if (nativeBridge && device) {
    try {
      await nativeBridge.stopScreenMirroring(
        isCapacitorPluginActive() ? { deviceId: device.id } : device.id
      );
    } catch {
      // ignore native cleanup errors
    }
  }

  if (activePresentationConnection) {
    try {
      activePresentationConnection.terminate?.();
      activePresentationConnection.close?.();
    } catch {
      // ignore presentation cleanup errors
    }
    activePresentationConnection = null;
  }

  return {
    active: false,
    device: null,
    startedAt: null,
    transport: 'ui_mirror_only',
  };
}
