export type AppView = 'chat' | 'maps' | 'live' | 'workspace' | 'match';

export type DexAppId = AppView | 'settings';

export interface DexWindowState {
  id: string;
  appId: DexAppId;
  title: string;
  x: number;
  y: number;
  width: number;
  height: number;
  zIndex: number;
  minimized: boolean;
  maximized: boolean;
}

export type TvDiscoveryProtocol =
  | 'android_mediarouter'
  | 'web_presentation'
  | 'wireless_display'
  | 'chromecast';

export interface TvDevice {
  id: string;
  name: string;
  model: string;
  protocol: TvDiscoveryProtocol;
  resolution: string;
  isPreviewFallback?: boolean;
}

export interface MirroringSession {
  active: boolean;
  device: TvDevice | null;
  startedAt: number | null;
  transport: 'native_android' | 'web_presentation' | 'ui_mirror_only';
}

export type ChatGroundingMode = 'auto' | 'search' | 'maps' | 'fast' | 'deep';

export interface WebSource {
  uri: string;
  title: string;
}

export interface MapSource {
  uri: string;
  title: string;
  placeId?: string;
  reviewSnippets?: string[];
}

export interface ChatAttachment {
  name: string;
  mimeType: string;
  data: string; // base64 without data-url prefix
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: number;
  modelUsed?: string;
  groundingMode?: string;
  webSources?: WebSource[];
  mapSources?: MapSource[];
  attachment?: {
    name: string;
    mimeType: string;
  };
}

export interface ChatThread {
  id: string;
  title: string;
  updatedAt: number;
  messages: ChatMessage[];
}

export interface UserLocation {
  lat: number;
  lng: number;
}

export interface WorkspaceSummaryItem {
  source: string;
  title: string;
  detail: string;
}

export interface VoiceOption {
  id: string;
  display_name: string;
  gender?: string;
  language_code?: string;
  accent?: string;
}

export interface MatchCorpusItem {
  id: string;
  title: string;
  category: string;
  content: string;
  media?: {
    data: string;
    mimeType: string;
    name: string;
  };
}

export interface MatchResultItem extends MatchCorpusItem {
  score: number;
}
