import React, { useEffect, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import {
  ArrowUp,
  Paperclip,
  Volume2,
  Square,
  MapPin,
  Globe,
  Zap,
  Brain,
  Sparkles,
  ExternalLink,
  X,
  Briefcase,
  Navigation,
  Loader2,
  Mic,
  ChevronDown,
  Check,
  Keyboard,
  Terminal,
  Copy,
} from 'lucide-react';
import { JarvisSparkleIcon } from './JarvisSparkleIcon';
import { TanglishKeyboard } from './TanglishKeyboard';
import type {
  ChatAttachment,
  ChatGroundingMode,
  ChatMessage,
  UserLocation,
} from '../types';
import type { Translations, UiLanguage } from '../i18n';
import type { JarvisWakeState } from '../hooks/useJarvisVoice';

interface Props {
  t: Translations['chat'];
  uiLanguage: UiLanguage;
  messages: ChatMessage[];
  isSending: boolean;
  mode: ChatGroundingMode;
  onModeChange: (m: ChatGroundingMode) => void;
  userLocation: UserLocation | null;
  onRequestLocation: () => void;
  workspaceContextCount: number;
  onClearWorkspaceContext: () => void;
  onOpenWorkspace: () => void;
  onSendMessage: (
    text: string,
    attachment?: ChatAttachment | null,
    viaVoice?: boolean
  ) => void;
  onOpenOnMap: (placeQuery: string) => void;
  jarvisEnabled: boolean;
  onToggleJarvis: () => void;
  jarvisState: JarvisWakeState;
  jarvisLastHeard: string;
  jarvisSecondsLeft?: number;
  jarvisError: string | null;
  jarvisNotice?: string | null;
  autoPlayMessageId: string | null;
  onAutoPlayHandled: () => void;
  stopAudioNonce?: number;
  onAudioBusyChange?: (busy: boolean) => void;
  onInterruptAndListen?: () => void;
  termuxMode?: boolean;
  onToggleTermuxMode?: () => void;
}

const STARTER_PROMPTS_EN = [
  {
    label: 'Tamil · Maps',
    icon: MapPin,
    text: 'சென்னை மெரினா கடற்கரை அருகில் சிறந்த சைவ உணவகங்கள் எங்கே உள்ளன?',
  },
  {
    label: 'Tanglish · Route',
    icon: Navigation,
    text: 'T. Nagar bus stand-la irundhu Mylapore Kapaleeshwarar Temple pogum vazhi enna?',
  },
  {
    label: 'English · Search',
    icon: Globe,
    text: 'What are the latest space exploration and technology headlines today?',
  },
  {
    label: 'Termux · CLI & API',
    icon: Terminal,
    text: 'Write a Termux Bash script using termux-battery-status to send a termux-notification when battery is below 20%.',
  },
];

const STARTER_PROMPTS_TA = [
  {
    label: 'தமிழ் · வரைபடம்',
    icon: MapPin,
    text: 'சென்னை மெரினா கடற்கரை அருகில் சிறந்த சைவ உணவகங்கள் எங்கே உள்ளன?',
  },
  {
    label: 'தமிழ் · வழித்தடம்',
    icon: Navigation,
    text: 'தி.நகர் பேருந்து நிலையத்தில் இருந்து மயிலாப்பூர் கபாலீஸ்வரர் கோவிலுக்குச் செல்லும் வழி என்ன?',
  },
  {
    label: 'தமிழ் · செய்திகள்',
    icon: Globe,
    text: 'இன்றைய முக்கிய அறிவியல் மற்றும் விண்வெளிச் செய்திகள் என்ன?',
  },
  {
    label: 'Termux · ஸ்கிரிப்ட்',
    icon: Terminal,
    text: 'Termux-இல் battery status சரிபார்த்து termux-notification அனுப்பும் Bash script எழுதித் தா.',
  },
];

const STARTER_PROMPTS_TANGLISH = [
  {
    label: 'Tanglish · Maps',
    icon: MapPin,
    text: 'Chennai Marina Beach pakkathula nalla veg hotel enga iruku?',
  },
  {
    label: 'Tanglish · Route',
    icon: Navigation,
    text: 'T. Nagar bus stand-la irundhu Mylapore Kapaleeshwarar Kovil pogum vazhi sollu.',
  },
  {
    label: 'Tanglish · Search',
    icon: Globe,
    text: 'Inniku mukkiyamana tech aprom space news enna?',
  },
  {
    label: 'Termux · Script',
    icon: Terminal,
    text: 'Termux-la termux-battery-status check panni 20% keela pona notification anuppura Bash script kodu.',
  },
];

function extractCodeText(node: React.ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(extractCodeText).join('');
  if (React.isValidElement<{ children?: React.ReactNode }>(node)) {
    return extractCodeText(node.props.children);
  }
  return '';
}

const CodeBlockWithCopy: React.FC<{
  children?: React.ReactNode;
  copyLabel: string;
  copiedLabel: string;
}> = ({ children, copyLabel, copiedLabel }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    const raw = extractCodeText(children).replace(/\n$/, '');
    if (!raw) return;
    try {
      await navigator.clipboard.writeText(raw);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  let langLabel = 'shell';
  if (
    React.isValidElement<{ className?: string }>(children) &&
    typeof children.props.className === 'string'
  ) {
    const match = children.props.className.match(/language-([\w-]+)/);
    if (match?.[1]) {
      langLabel = match[1];
    }
  }

  return (
    <div className="my-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-2)] overflow-hidden">
      <div className="px-3 py-1.5 border-b border-[var(--border-subtle)] flex items-center justify-between gap-2 text-[11px] text-[var(--text-secondary)] bg-[var(--bg-surface)]">
        <span className="font-mono-tabular uppercase tracking-wide">
          {langLabel}
        </span>
        <button
          type="button"
          onClick={() => void handleCopy()}
          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full hover:bg-[var(--bg-surface-2)] text-[var(--text-primary)] font-medium cursor-pointer transition-colors"
        >
          {copied ? (
            <>
              <Check className="w-3 h-3 text-[var(--accent)]" />
              <span className="text-[var(--accent)]">{copiedLabel}</span>
            </>
          ) : (
            <>
              <Copy className="w-3 h-3" />
              <span>{copyLabel}</span>
            </>
          )}
        </button>
      </div>
      <pre className="p-3 overflow-x-auto text-xs font-mono-tabular leading-relaxed !m-0 !border-0 !rounded-none !bg-transparent">
        {children}
      </pre>
    </div>
  );
};

export const BilingualChat: React.FC<Props> = ({
  t,
  uiLanguage,
  messages,
  isSending,
  mode,
  onModeChange,
  userLocation,
  onRequestLocation,
  workspaceContextCount,
  onClearWorkspaceContext,
  onOpenWorkspace,
  onSendMessage,
  onOpenOnMap,
  jarvisEnabled,
  onToggleJarvis,
  jarvisState,
  jarvisLastHeard,
  jarvisSecondsLeft = 0,
  jarvisError,
  jarvisNotice,
  autoPlayMessageId,
  onAutoPlayHandled,
  stopAudioNonce = 0,
  onAudioBusyChange,
  onInterruptAndListen,
  termuxMode = true,
  onToggleTermuxMode,
}) => {
  const [input, setInput] = useState('');
  const [attachment, setAttachment] = useState<ChatAttachment | null>(null);
  const [playingMessageId, setPlayingMessageId] = useState<string | null>(null);
  const [loadingTtsId, setLoadingTtsId] = useState<string | null>(null);
  const [ttsMode, setTtsMode] = useState<'single' | 'dialogue'>('single');
  const [ttsError, setTtsError] = useState<string | null>(null);

  // Direct voice recording -> /api/transcribe (15s max speak window + no-response stop)
  const [isRecordingMic, setIsRecordingMic] = useState(false);
  const [micSecondsLeft, setMicSecondsLeft] = useState(15);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [micNotice, setMicNotice] = useState<string | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const micTimerRef = useRef<number | null>(null);
  const micVadIntervalRef = useRef<number | null>(null);
  const micAudioCtxRef = useRef<AudioContext | null>(null);
  const micHasSpokenRef = useRef(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioUrlRef = useRef<string | null>(null);
  const ttsSessionRef = useRef(0);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [toolsMenuOpen, setToolsMenuOpen] = useState(false);
  const [tanglishKeyboardOpen, setTanglishKeyboardOpen] = useState(false);
  const toolsMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!toolsMenuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (
        toolsMenuRef.current &&
        !toolsMenuRef.current.contains(e.target as Node)
      ) {
        setToolsMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [toolsMenuOpen]);

  const starterPrompts =
    uiLanguage === 'ta'
      ? STARTER_PROMPTS_TA
      : uiLanguage === 'tanglish'
        ? STARTER_PROMPTS_TANGLISH
        : STARTER_PROMPTS_EN;

  const modeOptions: Array<{
    id: ChatGroundingMode;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'auto', label: t.modes.auto, icon: Sparkles },
    { id: 'search', label: t.modes.search, icon: Globe },
    { id: 'maps', label: t.modes.maps, icon: MapPin },
    { id: 'fast', label: t.modes.fast, icon: Zap },
    { id: 'deep', label: t.modes.deep, icon: Brain },
  ];

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      const base64 = result.split(',')[1] || '';
      setAttachment({
        name: file.name,
        mimeType: file.type || 'application/octet-stream',
        data: base64,
      });
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const submitCurrentMessage = () => {
    if ((!input.trim() && !attachment) || isSending) return;
    onSendMessage(input.trim() || 'Analyze the attached file.', attachment);
    setInput('');
    setAttachment(null);
    setTimeout(() => {
      scrollRef.current?.scrollTo({
        top: scrollRef.current.scrollHeight,
        behavior: 'smooth',
      });
    }, 80);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitCurrentMessage();
  };

  const handleKeyboardInsert = (chunk: string) => {
    setInput((prev) => prev + chunk);
  };

  const handleKeyboardReplaceWord = (word: string) => {
    setInput((prev) => {
      const match = prev.match(/([a-zA-Z0-9.']+)$/);
      if (match && match.index !== undefined) {
        return `${prev.slice(0, match.index)}${word} `;
      }
      const needsSpace = prev.length > 0 && !/\s$/.test(prev);
      return `${prev}${needsSpace ? ' ' : ''}${word} `;
    });
  };

  const handleKeyboardBackspace = () => {
    setInput((prev) => prev.slice(0, -1));
  };

  const revokeAudioUrl = () => {
    if (audioUrlRef.current) {
      URL.revokeObjectURL(audioUrlRef.current);
      audioUrlRef.current = null;
    }
  };

  const stopAudio = () => {
    ttsSessionRef.current += 1;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    revokeAudioUrl();
    setPlayingMessageId(null);
    setLoadingTtsId(null);
  };

  const speakWithBrowserTts = (
    msgId: string,
    rawText: string,
    mySession: number
  ): boolean => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return false;
    }
    const cleanText = rawText
      .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '$1')
      .replace(/https?:\/\/\S+/g, '')
      .replace(/[`*_#>|~]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (!cleanText) return false;

    const isTamil = /[\u0B80-\u0BFF]/.test(cleanText);
    const targetLang = isTamil ? 'ta-IN' : 'en-IN';
    const voices = window.speechSynthesis.getVoices();
    const matchedVoice =
      voices.find((v) =>
        v.lang.toLowerCase().startsWith(isTamil ? 'ta' : 'en-in')
      ) ||
      voices.find((v) =>
        v.lang.toLowerCase().startsWith(isTamil ? 'ta' : 'en')
      ) ||
      null;

    const sentences = cleanText
      .split(/(?<=[.!?।])\s+/)
      .flatMap((s) => s.match(/.{1,220}(?:\s|$)/g) || [s])
      .map((s) => s.trim())
      .filter(Boolean);

    if (sentences.length === 0) return false;
    window.speechSynthesis.cancel();
    setPlayingMessageId(msgId);
    setLoadingTtsId(null);

    let idx = 0;
    const speakNext = () => {
      if (mySession !== ttsSessionRef.current) return;
      if (idx >= sentences.length) {
        setPlayingMessageId(null);
        return;
      }
      const utter = new SpeechSynthesisUtterance(sentences[idx]);
      utter.lang = targetLang;
      if (matchedVoice) utter.voice = matchedVoice;
      utter.rate = 1;
      utter.onend = () => {
        idx += 1;
        speakNext();
      };
      utter.onerror = () => {
        if (mySession === ttsSessionRef.current) {
          setPlayingMessageId(null);
        }
      };
      window.speechSynthesis.speak(utter);
    };

    speakNext();
    return true;
  };

  const handleSpeak = async (msg: ChatMessage) => {
    if (playingMessageId === msg.id) {
      stopAudio();
      return;
    }
    stopAudio();
    const mySession = ttsSessionRef.current;
    setTtsError(null);
    setLoadingTtsId(msg.id);
    try {
      const res = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: msg.text,
          mode: ttsMode,
          voiceName: 'Kore',
          secondaryVoiceName: 'Puck',
        }),
      });
      const data = await res.json();
      if (mySession !== ttsSessionRef.current) {
        return;
      }
      if (data?.fallbackBrowserTts && data?.speakText) {
        if (speakWithBrowserTts(msg.id, data.speakText, mySession)) {
          return;
        }
        throw new Error('Daily Gemini voice quota reached.');
      }
      if (!res.ok) {
        if (
          res.status === 429 &&
          speakWithBrowserTts(msg.id, msg.text, mySession)
        ) {
          return;
        }
        throw new Error(data.error || 'Text-to-speech failed');
      }
      const binary = atob(data.audioBase64);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
      }
      const blob = new Blob([bytes], { type: data.mimeType || 'audio/wav' });
      const objectUrl = URL.createObjectURL(blob);
      audioUrlRef.current = objectUrl;

      const audio = new Audio(objectUrl);
      audioRef.current = audio;
      setPlayingMessageId(msg.id);
      audio.onended = () => {
        setPlayingMessageId(null);
        audioRef.current = null;
        revokeAudioUrl();
      };
      audio.onerror = () => {
        setPlayingMessageId(null);
        audioRef.current = null;
        revokeAudioUrl();
        setTtsError('Audio playback failed.');
      };
      await audio.play();
    } catch (err) {
      if (mySession === ttsSessionRef.current) {
        setTtsError(
          err instanceof Error ? err.message : 'Unable to generate speech.'
        );
        setPlayingMessageId(null);
      }
    } finally {
      if (mySession === ttsSessionRef.current) {
        setLoadingTtsId(null);
      }
    }
  };

  useEffect(() => {
    if (stopAudioNonce > 0) {
      stopAudio();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stopAudioNonce]);

  useEffect(() => {
    if (!autoPlayMessageId) return;
    const target = messages.find(
      (m) => m.id === autoPlayMessageId && m.role === 'model'
    );
    if (target) {
      onAutoPlayHandled();
      void handleSpeak(target);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoPlayMessageId, messages]);

  useEffect(() => {
    onAudioBusyChange?.(
      Boolean(playingMessageId || loadingTtsId || isRecordingMic)
    );
  }, [playingMessageId, loadingTtsId, isRecordingMic, onAudioBusyChange]);

  const clearMicMonitoring = () => {
    if (micTimerRef.current) {
      window.clearInterval(micTimerRef.current);
      micTimerRef.current = null;
    }
    if (micVadIntervalRef.current) {
      window.clearInterval(micVadIntervalRef.current);
      micVadIntervalRef.current = null;
    }
    if (micAudioCtxRef.current) {
      void micAudioCtxRef.current.close();
      micAudioCtxRef.current = null;
    }
    setMicSecondsLeft(15);
  };

  useEffect(() => {
    return () => {
      clearMicMonitoring();
      if (
        mediaRecorderRef.current &&
        mediaRecorderRef.current.state !== 'inactive'
      ) {
        try {
          mediaRecorderRef.current.stop();
        } catch {
          // ignore
        }
      }
    };
  }, []);

  const handleToggleMicRecord = async () => {
    if (isRecordingMic) {
      clearMicMonitoring();
      if (
        mediaRecorderRef.current &&
        mediaRecorderRef.current.state !== 'inactive'
      ) {
        mediaRecorderRef.current.stop();
      }
      setIsRecordingMic(false);
      return;
    }
    stopAudio();
    setTtsError(null);
    setMicNotice(null);
    micHasSpokenRef.current = false;

    try {
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
            channelCount: 1,
          },
        });
      } catch {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      }
      const preferredTypes = [
        'audio/webm;codecs=opus',
        'audio/webm',
        'audio/ogg;codecs=opus',
        'audio/mp4',
      ];
      const mimeType =
        preferredTypes.find((type) => MediaRecorder.isTypeSupported(type)) ||
        'audio/webm';
      const recorder = new MediaRecorder(stream, { mimeType });
      recordedChunksRef.current = [];
      mediaRecorderRef.current = recorder;

      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      const vadCtx = new AudioCtx();
      if (vadCtx.state === 'suspended') {
        await vadCtx.resume();
      }
      micAudioCtxRef.current = vadCtx;
      const source = vadCtx.createMediaStreamSource(stream);
      const analyser = vadCtx.createAnalyser();
      analyser.fftSize = 1024;
      source.connect(analyser);
      const dataArray = new Uint8Array(analyser.fftSize);
      const startTime = Date.now();
      let lastSpeechTime = startTime;

      micVadIntervalRef.current = window.setInterval(() => {
        analyser.getByteTimeDomainData(dataArray);
        let sumSq = 0;
        let peak = 0;
        for (let i = 0; i < dataArray.length; i++) {
          const norm = (dataArray[i] - 128) / 128;
          sumSq += norm * norm;
          const absNorm = Math.abs(norm);
          if (absNorm > peak) peak = absNorm;
        }
        const rms = Math.sqrt(sumSq / dataArray.length);
        const now = Date.now();
        if (rms > 0.006 || peak > 0.025) {
          micHasSpokenRef.current = true;
          lastSpeechTime = now;
        }

        const elapsed = now - startTime;
        const silentFor = now - lastSpeechTime;
        if (
          elapsed >= 15000 ||
          (micHasSpokenRef.current && elapsed >= 4500 && silentFor >= 3500)
        ) {
          clearMicMonitoring();
          if (recorder.state !== 'inactive') {
            recorder.stop();
          }
          setIsRecordingMic(false);
        }
      }, 150);

      setMicSecondsLeft(15);
      micTimerRef.current = window.setInterval(() => {
        setMicSecondsLeft((prev) => (prev > 1 ? prev - 1 : 0));
      }, 1000);

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) {
          recordedChunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = async () => {
        clearMicMonitoring();
        stream.getTracks().forEach((tr) => tr.stop());
        if (!micHasSpokenRef.current) {
          setMicNotice(t.noResponseNotice);
          return;
        }
        const blob = new Blob(recordedChunksRef.current, { type: mimeType });
        if (blob.size < 100) {
          setMicNotice(t.noResponseNotice);
          return;
        }

        setIsTranscribing(true);
        try {
          const reader = new FileReader();
          const base64: string = await new Promise((resolve, reject) => {
            reader.onload = () => {
              const res = String(reader.result || '');
              resolve(res.split(',')[1] || '');
            };
            reader.onerror = reject;
            reader.readAsDataURL(blob);
          });

          const res = await fetch('/api/transcribe', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              audioBase64: base64,
              mimeType,
              languageHint: uiLanguage,
            }),
          });
          const data = await res.json();
          if (!res.ok) {
            throw new Error(data.error || 'Voice transcription failed.');
          }
          if (data.text) {
            onSendMessage(data.text, null, true);
          } else {
            setMicNotice(t.noResponseNotice);
          }
        } catch (err) {
          setTtsError(
            err instanceof Error ? err.message : 'Unable to transcribe audio.'
          );
        } finally {
          setIsTranscribing(false);
        }
      };

      recorder.start(250);
      setIsRecordingMic(true);
    } catch {
      clearMicMonitoring();
      setTtsError(
        uiLanguage === 'ta'
          ? 'மைக்ரோஃபோன் அனுமதி தேவை.'
          : 'Microphone access permission is required to record.'
      );
    }
  };

  const jarvisButtonLabel = !jarvisEnabled
    ? t.jarvisIdle
    : jarvisState === 'listening_command'
      ? `${t.jarvisListeningCommand}${jarvisSecondsLeft > 0 ? ` (${jarvisSecondsLeft}s)` : ''}`
      : t.jarvisListeningWake;

  return (
    <div className="flex flex-col h-full bg-[var(--bg-app)] text-[var(--text-primary)]">
      {/* Jarvis Active / Notice / Error Bar (only displayed when needed) */}
      {(jarvisEnabled &&
        (jarvisLastHeard ||
          jarvisError ||
          jarvisNotice ||
          playingMessageId ||
          loadingTtsId)) ||
      micNotice ? (
        <div className="px-4 sm:px-6 py-2 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs flex items-center justify-between gap-4">
          <span className="truncate text-[var(--text-primary)]">
            {jarvisError ||
              micNotice ||
              jarvisNotice ||
              (jarvisLastHeard ? `Jarvis: "${jarvisLastHeard}"` : '')}
          </span>
          <div className="flex items-center gap-2 shrink-0">
            {jarvisEnabled && (playingMessageId || loadingTtsId) && (
              <button
                type="button"
                onClick={() => {
                  stopAudio();
                  onInterruptAndListen?.();
                }}
                className="px-3 py-1 rounded-full bg-[var(--accent)] text-[var(--accent-fg)] font-medium inline-flex items-center gap-1 cursor-pointer"
              >
                <Mic className="w-3 h-3" />
                <span>{t.interruptAndSpeak}</span>
              </button>
            )}
            <span className="text-[11px] font-medium font-mono-tabular text-[var(--text-secondary)]">
              {jarvisEnabled ? jarvisButtonLabel : ''}
            </span>
          </div>
        </div>
      ) : null}

      {ttsError && (
        <div className="px-4 sm:px-6 py-2 bg-rose-500/15 border-b border-rose-500/30 text-rose-300 text-xs flex items-center justify-between">
          <span>{ttsError}</span>
          <button
            type="button"
            onClick={() => setTtsError(null)}
            className="underline font-medium cursor-pointer"
          >
            {t.dismiss}
          </button>
        </div>
      )}

      {/* Centered Gemini-Style Scrollable Canvas */}
      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto px-4 sm:px-8 py-6"
      >
        {messages.length === 0 ? (
          <div className="max-w-3xl mx-auto min-h-full flex flex-col justify-center py-6">
            <div className="flex items-center gap-3 mb-3">
              <JarvisSparkleIcon className="w-14 h-14 sm:w-16 sm:h-16 shrink-0" />
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight gemini-gradient-text text-balance leading-tight">
              {t.emptyTitle}
            </h1>
            <p className="mt-2.5 text-sm text-[var(--text-secondary)] leading-relaxed max-w-2xl">
              {t.emptySubtitle}
            </p>

            <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-3">
              {starterPrompts.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.text}
                    type="button"
                    onClick={() => onSendMessage(item.text)}
                    style={{ borderRadius: 'var(--radius-card)' }}
                    className="group text-left p-4 bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-2)] border border-[var(--border-subtle)] hover:border-[var(--accent)]/60 transition-all cursor-pointer flex flex-col justify-between gap-3"
                  >
                    <div className="text-sm text-[var(--text-primary)] font-medium leading-snug">
                      {item.text}
                    </div>
                    <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
                      <span>{item.label}</span>
                      <span className="w-7 h-7 rounded-full bg-[var(--bg-app)] border border-[var(--border-subtle)] flex items-center justify-center group-hover:border-[var(--accent)]">
                        <Icon className="w-3.5 h-3.5 text-[var(--accent)]" />
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="max-w-3xl mx-auto space-y-8 pb-4">
            {messages.map((msg) => {
              const isUser = msg.role === 'user';

              if (isUser) {
                return (
                  <div key={msg.id} className="flex flex-col items-end">
                    <div
                      className="rounded-[24px] rounded-tr-md px-5 py-3 text-[15px] leading-relaxed max-w-[85%] bg-[var(--bg-user-bubble)] text-[var(--user-bubble-fg)] border border-[var(--border-subtle)]"
                    >
                      {msg.attachment && (
                        <div className="mb-1.5 text-xs opacity-75 font-medium">
                          {t.attachedPrefix}: {msg.attachment.name}
                        </div>
                      )}
                      <p className="whitespace-pre-wrap">{msg.text}</p>
                    </div>
                  </div>
                );
              }

              return (
                <div key={msg.id} className="flex items-start gap-3.5">
                  <div className="mt-0.5 shrink-0">
                    <JarvisSparkleIcon className="w-7 h-7" />
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)] mb-1.5">
                      <span className="font-semibold text-[var(--text-primary)]">
                        {t.assistant}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-tabular">
                        {new Date(msg.timestamp).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                      {msg.groundingMode && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>
                            {msg.groundingMode === 'maps'
                              ? t.modeLabels.maps
                              : msg.groundingMode === 'fast'
                                ? t.modeLabels.fast
                                : msg.groundingMode === 'deep'
                                  ? t.modeLabels.deep
                                  : t.modeLabels.search}
                          </span>
                        </>
                      )}
                    </div>

                    <div className="themed-prose text-[15px] leading-relaxed">
                      <ReactMarkdown
                        components={{
                          pre: ({ children }) => (
                            <CodeBlockWithCopy
                              copyLabel={t.copyCode}
                              copiedLabel={t.copiedCode}
                            >
                              {children}
                            </CodeBlockWithCopy>
                          ),
                        }}
                      >
                        {msg.text}
                      </ReactMarkdown>
                    </div>

                    {/* Map Grounding Links */}
                    {msg.mapSources && msg.mapSources.length > 0 && (
                      <div className="mt-4 pt-3 border-t border-[var(--border-subtle)] space-y-2">
                        <div className="text-xs font-semibold text-[var(--text-secondary)]">
                          {t.mapSourcesTitle}
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {msg.mapSources.map((place, idx) => (
                            <div
                              key={`${place.uri}-${idx}`}
                              className="p-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] flex flex-col justify-between gap-2"
                            >
                              <div>
                                <a
                                  href={place.uri}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-xs font-semibold text-[var(--accent)] hover:underline inline-flex items-center gap-1"
                                >
                                  <MapPin className="w-3.5 h-3.5 shrink-0" />
                                  <span>{place.title}</span>
                                  <ExternalLink className="w-3 h-3 shrink-0" />
                                </a>
                                {place.reviewSnippets &&
                                  place.reviewSnippets.length > 0 && (
                                    <p className="mt-1 text-xs text-[var(--text-secondary)] line-clamp-2">
                                      {place.reviewSnippets[0]}
                                    </p>
                                  )}
                              </div>
                              <button
                                type="button"
                                onClick={() => onOpenOnMap(place.title)}
                                className="self-start text-xs font-medium text-[var(--text-primary)] hover:text-[var(--accent)] underline cursor-pointer"
                              >
                                {t.openInMap}
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Web Search Grounding Links */}
                    {msg.webSources && msg.webSources.length > 0 && (
                      <div className="mt-4 pt-3 border-t border-[var(--border-subtle)]">
                        <div className="text-xs font-semibold text-[var(--text-secondary)] mb-2">
                          {t.webSourcesTitle}
                        </div>
                        <div className="flex flex-wrap gap-2 text-xs">
                          {msg.webSources.map((src, idx) => (
                            <a
                              key={`${src.uri}-${idx}`}
                              href={src.uri}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-3 py-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--accent)] text-[var(--accent)] inline-flex items-center gap-1.5"
                            >
                              <Globe className="w-3 h-3 shrink-0" />
                              <span className="truncate max-w-[200px]">
                                {src.title}
                              </span>
                              <ExternalLink className="w-3 h-3 shrink-0" />
                            </a>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Assistant Actions: TTS Read Aloud & Voice Mode */}
                    <div className="mt-3 flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={() => void handleSpeak(msg)}
                        disabled={loadingTtsId === msg.id}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-2)] border border-[var(--border-subtle)] text-xs font-medium text-[var(--text-primary)] disabled:opacity-50 cursor-pointer whitespace-nowrap"
                      >
                        {loadingTtsId === msg.id ? (
                          <>
                            <Loader2 className="w-3.5 h-3.5 animate-spin text-[var(--accent)]" />
                            <span>{t.generatingAudio}</span>
                          </>
                        ) : playingMessageId === msg.id ? (
                          <>
                            <Square className="w-3.5 h-3.5 fill-current text-[var(--accent)]" />
                            <span>{t.stopAudio}</span>
                          </>
                        ) : (
                          <>
                            <Volume2 className="w-3.5 h-3.5 text-[var(--accent)]" />
                            <span>
                              {ttsMode === 'dialogue'
                                ? t.listenDialogue
                                : t.listenSolo}
                            </span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setTtsMode((m) =>
                            m === 'single' ? 'dialogue' : 'single'
                          )
                        }
                        className="text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                      >
                        {ttsMode === 'dialogue' ? t.voiceDialogue : t.voiceSolo}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}

            {isSending && (
              <div className="flex items-center gap-3 text-sm text-[var(--text-secondary)]">
                <JarvisSparkleIcon className="w-7 h-7 animate-pulse shrink-0" />
                <span>{t.thinking}</span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Compact Google Gemini Floating Prompt Composer */}
      <form
        onSubmit={handleSubmit}
        className="px-3 sm:px-6 pb-3.5 sm:pb-4 pt-2 bg-[var(--bg-app)] shrink-0"
      >
        <div className="max-w-3xl w-full mx-auto space-y-2">
          {tanglishKeyboardOpen && (
            <TanglishKeyboard
              currentInput={input}
              onInsertText={handleKeyboardInsert}
              onReplaceCurrentWord={handleKeyboardReplaceWord}
              onBackspace={handleKeyboardBackspace}
              onSubmit={submitCurrentMessage}
              onClose={() => setTanglishKeyboardOpen(false)}
            />
          )}

          {attachment && (
            <div className="flex items-center justify-between px-3.5 py-1 rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs text-[var(--text-primary)]">
              <span className="truncate">
                {t.attachedPrefix}: {attachment.name}
              </span>
              <button
                type="button"
                onClick={() => setAttachment(null)}
                className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] ml-2 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <div
            style={{ borderRadius: 'var(--radius-composer)' }}
            className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] focus-within:border-[var(--accent)] px-3.5 sm:px-4 pt-2.5 pb-2.5 shadow-sm transition-colors"
          >
            <textarea
              rows={1}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onFocus={() => {
                window.setTimeout(() => {
                  scrollRef.current?.scrollTo({
                    top: scrollRef.current.scrollHeight,
                    behavior: 'smooth',
                  });
                }, 160);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSubmit(e);
                }
              }}
              placeholder={isTranscribing ? t.transcribing : t.placeholder}
              className="w-full resize-none border-0 bg-transparent px-1 py-1.5 text-sm sm:text-[15px] leading-snug text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/70 focus:outline-none max-h-28"
            />

            {/* Single Compact Bottom Control Row */}
            <div className="mt-2 flex items-center justify-between gap-1.5">
              <div className="flex items-center gap-1 min-w-0">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*,audio/*"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  title="Attach image or audio"
                  className="w-8 h-8 rounded-full text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-2)] inline-flex items-center justify-center transition-colors cursor-pointer shrink-0"
                >
                  <Paperclip className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => setTanglishKeyboardOpen((open) => !open)}
                  title={t.tanglishKeyboard}
                  aria-label={t.tanglishKeyboard}
                  className={`w-8 h-8 rounded-full inline-flex items-center justify-center transition-colors cursor-pointer shrink-0 border ${
                    tanglishKeyboardOpen
                      ? 'border-[var(--accent)]/60 bg-[var(--accent-soft)] text-[var(--accent)]'
                      : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-2)]'
                  }`}
                >
                  <Keyboard className="w-4 h-4" />
                </button>

                {/* Compact Mode & Tools Selector Popover */}
                <div className="relative min-w-0" ref={toolsMenuRef}>
                  {(() => {
                    const activeOpt =
                      modeOptions.find((m) => m.id === mode) || modeOptions[0];
                    const ActiveIcon = activeOpt.icon;
                    return (
                      <button
                        type="button"
                        onClick={() => setToolsMenuOpen((o) => !o)}
                        className="h-8 max-w-[116px] sm:max-w-none px-2 sm:px-2.5 rounded-full bg-[var(--bg-app)] border border-[var(--border-subtle)] hover:border-[var(--accent)] text-xs font-medium text-[var(--text-primary)] inline-flex items-center gap-1 sm:gap-1.5 cursor-pointer whitespace-nowrap"
                      >
                        <ActiveIcon className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
                        <span className="truncate">{activeOpt.label}</span>
                        {(userLocation || workspaceContextCount > 0) && (
                          <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent)] shrink-0" />
                        )}
                        <ChevronDown className="w-3 h-3 text-[var(--text-secondary)] shrink-0" />
                      </button>
                    );
                  })()}

                  {toolsMenuOpen && (
                    <div className="absolute bottom-10 left-0 z-30 w-60 p-2 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] shadow-xl space-y-1">
                      <div className="space-y-0.5">
                        {modeOptions.map((opt) => {
                          const Icon = opt.icon;
                          const active = mode === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => {
                                onModeChange(opt.id);
                                setToolsMenuOpen(false);
                              }}
                              className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium cursor-pointer transition-colors ${
                                active
                                  ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                                  : 'text-[var(--text-primary)] hover:bg-[var(--bg-surface-2)]'
                              }`}
                            >
                              <span className="inline-flex items-center gap-2">
                                <Icon className="w-3.5 h-3.5" />
                                <span>{opt.label}</span>
                              </span>
                              {active && <Check className="w-3.5 h-3.5" />}
                            </button>
                          );
                        })}
                      </div>

                      <div className="my-1 border-t border-[var(--border-subtle)]" />

                      <button
                        type="button"
                        onClick={() => {
                          onRequestLocation();
                          setToolsMenuOpen(false);
                        }}
                        className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-2)] cursor-pointer"
                      >
                        <span className="inline-flex items-center gap-2">
                          <Navigation className="w-3.5 h-3.5 text-[var(--accent)]" />
                          <span>
                            {userLocation
                              ? `${userLocation.lat.toFixed(2)}, ${userLocation.lng.toFixed(2)}`
                              : t.enableLocation}
                          </span>
                        </span>
                        {userLocation && (
                          <Check className="w-3.5 h-3.5 text-[var(--accent)]" />
                        )}
                      </button>

                      {workspaceContextCount > 0 ? (
                        <button
                          type="button"
                          onClick={() => {
                            onClearWorkspaceContext();
                            setToolsMenuOpen(false);
                          }}
                          className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium text-[var(--accent)] hover:bg-[var(--bg-surface-2)] cursor-pointer"
                        >
                          <span className="inline-flex items-center gap-2">
                            <Briefcase className="w-3.5 h-3.5" />
                            <span>
                              {workspaceContextCount} {t.workspaceItems}
                            </span>
                          </span>
                          <X className="w-3.5 h-3.5" />
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setToolsMenuOpen(false);
                            onOpenWorkspace();
                          }}
                          className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-2)] cursor-pointer"
                        >
                          <Briefcase className="w-3.5 h-3.5 text-[var(--accent)]" />
                          <span>{t.attachWorkspace}</span>
                        </button>
                      )}
                      {onToggleTermuxMode && (
                        <>
                          <div className="my-1 border-t border-[var(--border-subtle)]" />
                          <button
                            type="button"
                            onClick={() => {
                              onToggleTermuxMode();
                              setToolsMenuOpen(false);
                            }}
                            className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium cursor-pointer transition-colors ${
                              termuxMode
                                ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                                : 'text-[var(--text-primary)] hover:bg-[var(--bg-surface-2)]'
                            }`}
                          >
                            <span className="inline-flex items-center gap-2">
                              <Terminal className="w-3.5 h-3.5" />
                              <span>{t.termuxModeLabel}</span>
                            </span>
                            {termuxMode && <Check className="w-3.5 h-3.5" />}
                          </button>
                        </>
                      )}
                    </div>
                  )}
                </div>

                {/* Desktop quick icon shortcuts for GPS & Workspace */}
                <button
                  type="button"
                  onClick={onRequestLocation}
                  title={t.enableLocation}
                  className={`hidden md:inline-flex w-8 h-8 rounded-full items-center justify-center border cursor-pointer transition-colors shrink-0 ${
                    userLocation
                      ? 'border-[var(--accent)]/50 bg-[var(--accent-soft)] text-[var(--accent)]'
                      : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-2)]'
                  }`}
                >
                  <Navigation className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={onOpenWorkspace}
                  title={t.attachWorkspace}
                  className={`hidden md:inline-flex w-8 h-8 rounded-full items-center justify-center border cursor-pointer transition-colors shrink-0 ${
                    workspaceContextCount > 0
                      ? 'border-[var(--accent)]/50 bg-[var(--accent-soft)] text-[var(--accent)]'
                      : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-2)]'
                  }`}
                >
                  <Briefcase className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
                {/* Jarvis Hands-Free Wake Button with custom J.A.R.V.I.S. Orb symbol */}
                <button
                  type="button"
                  onClick={onToggleJarvis}
                  title={jarvisButtonLabel}
                  className={`h-8 flex items-center gap-1.5 px-2 sm:px-3 rounded-full border text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    jarvisEnabled
                      ? jarvisState === 'listening_command'
                        ? 'bg-[var(--accent)] border-[var(--accent)] text-[var(--accent-fg)]'
                        : 'bg-[var(--accent-soft)] border-[var(--accent)]/60 text-[var(--accent)]'
                      : 'border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-2)]'
                  }`}
                >
                  <JarvisSparkleIcon
                    className={`w-4 h-4 shrink-0 ${
                      jarvisEnabled
                        ? 'ring-1 ring-[var(--accent)]'
                        : 'opacity-85'
                    }`}
                  />
                  <span className="sm:hidden">
                    {jarvisEnabled &&
                    jarvisState === 'listening_command' &&
                    jarvisSecondsLeft > 0
                      ? `${jarvisSecondsLeft}s`
                      : 'Jarvis'}
                  </span>
                  <span className="hidden sm:inline">{jarvisButtonLabel}</span>
                </button>

                {/* 15s Mic Record */}
                <button
                  type="button"
                  onClick={() => void handleToggleMicRecord()}
                  disabled={isTranscribing || isSending}
                  title={isRecordingMic ? t.micRecording : t.micHoldOrClick}
                  className={`h-8 rounded-full transition-colors cursor-pointer shrink-0 inline-flex items-center justify-center gap-1 text-xs font-medium ${
                    isRecordingMic
                      ? 'bg-rose-600 text-white hover:bg-rose-700 px-2.5'
                      : 'w-8 text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-2)] border border-[var(--border-subtle)]'
                  }`}
                >
                  {isTranscribing ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-[var(--accent)]" />
                  ) : isRecordingMic ? (
                    <>
                      <Square className="w-3 h-3 fill-current" />
                      <span className="font-mono-tabular">{micSecondsLeft}s</span>
                    </>
                  ) : (
                    <Mic className="w-3.5 h-3.5" />
                  )}
                </button>

                {/* Circular Send Button */}
                <button
                  type="submit"
                  disabled={isSending || (!input.trim() && !attachment)}
                  aria-label={t.send}
                  className="w-8 h-8 rounded-full bg-[var(--accent)] text-[var(--accent-fg)] disabled:opacity-35 inline-flex items-center justify-center transition-opacity shrink-0 cursor-pointer"
                >
                  <ArrowUp className="w-4 h-4 stroke-[2.25]" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
};
