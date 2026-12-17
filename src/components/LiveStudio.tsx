import React, { useEffect, useRef, useState } from 'react';
import { Mic, MicOff, Languages, Radio, Volume2, Loader2 } from 'lucide-react';
import type { VoiceOption } from '../types';
import type { AiLanguageMode, Translations, UiLanguage } from '../i18n';

type LiveMode = 'conversation' | 'translate';

interface TranscriptEntry {
  id: string;
  speaker: 'You' | 'Assistant' | 'Translated';
  text: string;
}

const TARGET_LANGUAGES = [
  { code: 'ta', label: 'Tamil (தமிழ்)' },
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'Hindi (हिन्दी)' },
  { code: 'ml', label: 'Malayalam (മലയാളം)' },
  { code: 'te', label: 'Telugu (తెలుగు)' },
  { code: 'kn', label: 'Kannada (ಕನ್ನಡ)' },
  { code: 'es', label: 'Spanish (Español)' },
  { code: 'fr', label: 'French (Français)' },
  { code: 'ja', label: 'Japanese (日本語)' },
  { code: 'ar', label: 'Arabic (العربية)' },
];

const FALLBACK_VOICES: VoiceOption[] = [
  { id: 'Zephyr', display_name: 'Zephyr' },
  { id: 'Kore', display_name: 'Kore' },
  { id: 'Puck', display_name: 'Puck' },
  { id: 'Charon', display_name: 'Charon' },
  { id: 'Fenrir', display_name: 'Fenrir' },
];

function downsampleFloat32(
  input: Float32Array,
  inRate: number,
  outRate: number
): Float32Array {
  if (inRate === outRate || inRate <= 0) return input;
  const ratio = inRate / outRate;
  const outLength = Math.max(1, Math.round(input.length / ratio));
  const result = new Float32Array(outLength);
  for (let i = 0; i < outLength; i++) {
    const start = Math.floor(i * ratio);
    const end = Math.min(input.length, Math.floor((i + 1) * ratio));
    let sum = 0;
    let count = 0;
    for (let j = start; j < end; j++) {
      sum += input[j];
      count++;
    }
    result[i] = count > 0 ? sum / count : input[Math.min(start, input.length - 1)];
  }
  return result;
}

function float32ToPcm16Base64(float32: Float32Array): string {
  const buffer = new ArrayBuffer(float32.length * 2);
  const view = new DataView(buffer);
  for (let i = 0; i < float32.length; i++) {
    const s = Math.max(-1, Math.min(1, float32[i]));
    view.setInt16(i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64Pcm16ToFloat32(base64: string): Float32Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const view = new DataView(bytes.buffer);
  const samples = new Float32Array(bytes.byteLength / 2);
  for (let i = 0; i < samples.length; i++) {
    samples[i] = view.getInt16(i * 2, true) / 32768;
  }
  return samples;
}

interface Props {
  t: Translations['live'];
  uiLanguage: UiLanguage;
  aiLanguageMode: AiLanguageMode;
  creatorName?: string;
  termuxMode?: boolean;
  autoStartNonce?: number;
  jarvisTriggered?: boolean;
}

export const LiveStudio: React.FC<Props> = ({
  t,
  aiLanguageMode,
  creatorName = 'Harris kumar.k',
  termuxMode = true,
  autoStartNonce = 0,
  jarvisTriggered = false,
}) => {
  const [liveMode, setLiveMode] = useState<LiveMode>('conversation');
  const [voices, setVoices] = useState<VoiceOption[]>(FALLBACK_VOICES);
  const [selectedVoice, setSelectedVoice] = useState<string>('Zephyr');
  const [translateVoice, setTranslateVoice] = useState<string>('');
  const [thinkingLevel, setThinkingLevel] = useState<'MINIMAL' | 'LOW' | 'HIGH'>('MINIMAL');
  const [targetLang, setTargetLang] = useState<string>('ta');

  const [status, setStatus] = useState<'idle' | 'connecting' | 'active'>('idle');
  const [error, setError] = useState<string | null>(null);
  const [idleNotice, setIdleNotice] = useState<string | null>(null);
  const [transcripts, setTranscripts] = useState<TranscriptEntry[]>([]);
  const [textFollowup, setTextFollowup] = useState('');
  const [micLevel, setMicLevel] = useState(0);

  const wsRef = useRef<WebSocket | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const activeSourcesRef = useRef<AudioBufferSourceNode[]>([]);
  const liveModeRef = useRef<LiveMode>(liveMode);
  const lastHandledNonceRef = useRef<number>(0);
  const lastActivityRef = useRef<number>(Date.now());
  const idleWatchdogRef = useRef<number | null>(null);

  useEffect(() => {
    liveModeRef.current = liveMode;
  }, [liveMode]);

  useEffect(() => {
    fetch('/api/voices')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.voices && Array.isArray(data.voices) && data.voices.length > 0) {
          setVoices(data.voices);
        }
      })
      .catch(() => {
        // Keep fallback preset voices
      });
  }, []);

  const stopPlaybackQueue = () => {
    for (const src of activeSourcesRef.current) {
      try {
        src.stop();
      } catch {
        // ignore
      }
    }
    activeSourcesRef.current = [];
    if (audioCtxRef.current) {
      nextStartTimeRef.current = audioCtxRef.current.currentTime;
    } else {
      nextStartTimeRef.current = 0;
    }
  };

  const cleanupSession = () => {
    if (idleWatchdogRef.current) {
      window.clearInterval(idleWatchdogRef.current);
      idleWatchdogRef.current = null;
    }
    stopPlaybackQueue();
    if (processorRef.current) {
      processorRef.current.onaudioprocess = null;
      processorRef.current.disconnect();
      processorRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((tr) => tr.stop());
      streamRef.current = null;
    }
    if (audioCtxRef.current) {
      void audioCtxRef.current.close();
      audioCtxRef.current = null;
    }
    if (wsRef.current) {
      try {
        wsRef.current.close();
      } catch {
        // ignore
      }
      wsRef.current = null;
    }
    setMicLevel(0);
    setStatus('idle');
  };

  useEffect(() => {
    return () => {
      cleanupSession();
    };
  }, []);

  const appendTranscript = (
    speaker: TranscriptEntry['speaker'],
    chunk: string
  ) => {
    if (!chunk) return;
    setTranscripts((prev) => {
      const last = prev[prev.length - 1];
      if (last && last.speaker === speaker) {
        return [
          ...prev.slice(0, -1),
          { ...last, text: `${last.text}${chunk}` },
        ];
      }
      return [
        ...prev,
        {
          id: `${Date.now()}-${Math.random()}`,
          speaker,
          text: chunk,
        },
      ];
    });
  };

  const play24kPcmChunk = (base64Audio: string) => {
    const ctx = audioCtxRef.current;
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }
    const samples = base64Pcm16ToFloat32(base64Audio);
    if (samples.length === 0) return;
    const buffer = ctx.createBuffer(1, samples.length, 24000);
    buffer.getChannelData(0).set(samples);

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);

    // 120ms lookahead buffer prevents network jitter from causing choppy clicks or broken audio
    const startAt =
      nextStartTimeRef.current <= ctx.currentTime + 0.01
        ? ctx.currentTime + 0.12
        : nextStartTimeRef.current;
    source.start(startAt);
    nextStartTimeRef.current = startAt + buffer.duration;

    activeSourcesRef.current.push(source);
    source.onended = () => {
      activeSourcesRef.current = activeSourcesRef.current.filter(
        (s) => s !== source
      );
    };
  };

  const startSession = async (overrideMode?: LiveMode) => {
    const modeToUse = overrideMode ?? liveMode;
    cleanupSession();
    setError(null);
    setTranscripts([]);
    setStatus('connecting');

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
      streamRef.current = stream;

      // Single unified AudioContext avoids dual-context sample-rate glitches on mobile devices
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      const audioCtx = new AudioCtx();
      if (audioCtx.state === 'suspended') {
        await audioCtx.resume();
      }
      audioCtxRef.current = audioCtx;
      nextStartTimeRef.current = audioCtx.currentTime;

      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const url =
        modeToUse === 'conversation'
          ? `${proto}//${window.location.host}/ws/live?voice=${encodeURIComponent(
              selectedVoice
            )}&thinking=${encodeURIComponent(thinkingLevel)}&lang=${encodeURIComponent(
              aiLanguageMode
            )}&creator=${encodeURIComponent(creatorName)}&termux=${termuxMode ? '1' : '0'}`
          : `${proto}//${window.location.host}/ws/translate?target=${encodeURIComponent(
              targetLang
            )}&voice=${encodeURIComponent(translateVoice)}`;

      const ws = new WebSocket(url);
      wsRef.current = ws;

      ws.onopen = () => {
        const source = audioCtx.createMediaStreamSource(stream);
        const processor = audioCtx.createScriptProcessor(4096, 1, 1);
        const muteGain = audioCtx.createGain();
        muteGain.gain.value = 0;
        processorRef.current = processor;

        processor.onaudioprocess = (e) => {
          if (ws.readyState !== WebSocket.OPEN) return;
          const rawChannel = e.inputBuffer.getChannelData(0);
          let sum = 0;
          for (let i = 0; i < rawChannel.length; i++) {
            sum += Math.abs(rawChannel[i]);
          }
          const level = Math.min(1, (sum / rawChannel.length) * 8);
          setMicLevel(level);
          if (level > 0.015) {
            lastActivityRef.current = Date.now();
          }
          const channel16k = downsampleFloat32(
            rawChannel,
            audioCtx.sampleRate,
            16000
          );
          const b64 = float32ToPcm16Base64(channel16k);
          ws.send(JSON.stringify({ audio: b64 }));
        };

        source.connect(processor);
        processor.connect(muteGain);
        muteGain.connect(audioCtx.destination);
      };

      ws.onmessage = (event) => {
        const msg = JSON.parse(event.data);
        if (msg.ready) {
          setIdleNotice(null);
          lastActivityRef.current = Date.now();
          if (idleWatchdogRef.current) {
            window.clearInterval(idleWatchdogRef.current);
          }
          idleWatchdogRef.current = window.setInterval(() => {
            if (Date.now() - lastActivityRef.current >= 15000) {
              setIdleNotice(t.noResponseStopped);
              cleanupSession();
            }
          }, 1000);
          setStatus('active');
        }
        if (msg.error) {
          setError(msg.error);
          cleanupSession();
          return;
        }
        if (msg.interrupted) {
          stopPlaybackQueue();
        }
        if (msg.audio) {
          lastActivityRef.current = Date.now();
          play24kPcmChunk(msg.audio);
        }
        if (msg.inputTranscript) {
          lastActivityRef.current = Date.now();
          appendTranscript('You', msg.inputTranscript);
        }
        if (msg.outputTranscript) {
          lastActivityRef.current = Date.now();
          appendTranscript(
            liveModeRef.current === 'translate' ? 'Translated' : 'Assistant',
            msg.outputTranscript
          );
        }
      };

      ws.onerror = () => {
        setError('WebSocket connection error.');
        cleanupSession();
      };

      ws.onclose = () => {
        cleanupSession();
      };
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Microphone access or audio setup failed.'
      );
      cleanupSession();
    }
  };

  useEffect(() => {
    if (autoStartNonce > 0 && autoStartNonce !== lastHandledNonceRef.current) {
      lastHandledNonceRef.current = autoStartNonce;
      setLiveMode('conversation');
      void startSession('conversation');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoStartNonce]);

  const handleSendTextToLive = (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !textFollowup.trim() ||
      !wsRef.current ||
      wsRef.current.readyState !== WebSocket.OPEN ||
      liveMode !== 'conversation'
    ) {
      return;
    }
    wsRef.current.send(JSON.stringify({ text: textFollowup.trim() }));
    appendTranscript('You', textFollowup.trim());
    setTextFollowup('');
  };

  const speakerLabel = (speaker: TranscriptEntry['speaker']) => {
    if (speaker === 'You') return t.speakerYou;
    if (speaker === 'Translated') return t.speakerTranslated;
    return t.speakerAssistant;
  };

  return (
    <div className="h-full flex flex-col bg-[var(--bg-app)] text-[var(--text-primary)]">
      {/* Header Controls */}
      <div className="border-b border-[var(--border-subtle)] px-4 sm:px-6 py-3 bg-[var(--bg-sidebar)] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-[var(--bg-surface-2)] rounded-full border border-[var(--border-subtle)]">
          <button
            type="button"
            disabled={status !== 'idle'}
            onClick={() => setLiveMode('conversation')}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60 ${
              liveMode === 'conversation'
                ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Radio className="w-3.5 h-3.5" />
            <span>{t.tabVoice}</span>
          </button>
          <button
            type="button"
            disabled={status !== 'idle'}
            onClick={() => setLiveMode('translate')}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60 ${
              liveMode === 'translate'
                ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Languages className="w-3.5 h-3.5" />
            <span>{t.tabTranslate}</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs">
          {liveMode === 'conversation' ? (
            <>
              <label className="flex items-center gap-1.5 text-[var(--text-secondary)]">
                <span>{t.voiceLabel}:</span>
                <select
                  disabled={status !== 'idle'}
                  value={selectedVoice}
                  onChange={(e) => setSelectedVoice(e.target.value)}
                  className="border border-[var(--border-subtle)] rounded-full px-3 py-1 bg-[var(--bg-surface)] text-[var(--text-primary)]"
                >
                  {voices.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.display_name || v.id}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex items-center gap-1.5 text-[var(--text-secondary)]">
                <span>{t.reasoningLabel}:</span>
                <select
                  disabled={status !== 'idle'}
                  value={thinkingLevel}
                  onChange={(e) =>
                    setThinkingLevel(
                      e.target.value as 'MINIMAL' | 'LOW' | 'HIGH'
                    )
                  }
                  className="border border-[var(--border-subtle)] rounded-full px-3 py-1 bg-[var(--bg-surface)] text-[var(--text-primary)]"
                >
                  <option value="MINIMAL">{t.fastDialogue}</option>
                  <option value="LOW">{t.lightReasoning}</option>
                  <option value="HIGH">{t.deepReasoning}</option>
                </select>
              </label>
            </>
          ) : (
            <>
              <label className="flex items-center gap-1.5 text-[var(--text-secondary)]">
                <span>{t.translateInto}:</span>
                <select
                  disabled={status !== 'idle'}
                  value={targetLang}
                  onChange={(e) => setTargetLang(e.target.value)}
                  className="border border-[var(--border-subtle)] rounded-full px-3 py-1 bg-[var(--bg-surface)] text-[var(--text-primary)]"
                >
                  {TARGET_LANGUAGES.map((l) => (
                    <option key={l.code} value={l.code}>
                      {l.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex items-center gap-1.5 text-[var(--text-secondary)]">
                <span>{t.voiceLabel}:</span>
                <select
                  disabled={status !== 'idle'}
                  value={translateVoice}
                  onChange={(e) => setTranslateVoice(e.target.value)}
                  className="border border-[var(--border-subtle)] rounded-full px-3 py-1 bg-[var(--bg-surface)] text-[var(--text-primary)]"
                >
                  <option value="">{t.mirrorVoice}</option>
                  {FALLBACK_VOICES.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.display_name}
                    </option>
                  ))}
                </select>
              </label>
            </>
          )}
        </div>
      </div>

      {jarvisTriggered && (
        <div className="px-6 py-2 bg-[var(--accent-soft)] border-b border-[var(--border-subtle)] text-[var(--accent)] text-xs flex items-center justify-between">
          <span className="font-medium">{t.jarvisBannerTitle}</span>
          <span>{t.jarvisBannerDesc}</span>
        </div>
      )}

      {idleNotice && (
        <div className="px-6 py-2.5 bg-[var(--bg-surface)] border-b border-[var(--border-subtle)] text-[var(--text-secondary)] text-xs flex items-center justify-between">
          <span>{idleNotice}</span>
          <button
            type="button"
            onClick={() => setIdleNotice(null)}
            className="underline font-medium cursor-pointer"
          >
            ×
          </button>
        </div>
      )}

      {error && (
        <div className="px-6 py-2.5 bg-rose-500/15 border-b border-rose-500/30 text-rose-300 text-xs flex items-center justify-between">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setError(null)}
            className="underline font-medium cursor-pointer"
          >
            ×
          </button>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto p-6">
        <div className="max-w-3xl mx-auto space-y-6">
          {/* Session Control Card */}
          <div className="p-6 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-[var(--text-primary)]">
                {liveMode === 'conversation' ? t.voiceTitle : t.translateTitle}
              </h2>
              <p className="mt-1 text-xs text-[var(--text-secondary)] max-w-lg leading-relaxed">
                {liveMode === 'conversation' ? t.voiceDesc : t.translateDesc}
              </p>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              {status === 'active' && (
                <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[var(--bg-app)] border border-[var(--border-subtle)] text-xs text-[var(--text-primary)]">
                  <Volume2 className="w-3.5 h-3.5 text-[var(--accent)]" />
                  <div className="w-12 h-1.5 bg-[var(--bg-surface-2)] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[var(--accent)] transition-transform duration-75 origin-left"
                      style={{ transform: `scaleX(${Math.max(0.08, micLevel)})` }}
                    />
                  </div>
                </div>
              )}

              {status === 'idle' ? (
                <button
                  type="button"
                  onClick={() => void startSession()}
                  className="px-5 py-2.5 rounded-full bg-[var(--accent)] text-[var(--accent-fg)] text-xs font-medium inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer hover:opacity-90"
                >
                  <Mic className="w-4 h-4" />
                  <span>
                    {liveMode === 'conversation'
                      ? t.startVoice
                      : t.startTranslate}
                  </span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={cleanupSession}
                  className="px-5 py-2.5 rounded-full bg-rose-600 hover:bg-rose-700 text-white text-xs font-medium inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {status === 'connecting' ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <MicOff className="w-4 h-4" />
                  )}
                  <span>
                    {status === 'connecting' ? t.connecting : t.endSession}
                  </span>
                </button>
              )}
            </div>
          </div>

          {/* Live Transcripts */}
          <div className="border border-[var(--border-subtle)] rounded-3xl bg-[var(--bg-surface)] overflow-hidden">
            <div className="px-5 py-3 border-b border-[var(--border-subtle)] bg-[var(--bg-sidebar)] text-xs font-semibold text-[var(--text-secondary)]">
              {t.liveTranscript}
            </div>
            <div className="p-4 space-y-3 min-h-[260px] max-h-[420px] overflow-y-auto">
              {transcripts.length === 0 ? (
                <p className="text-xs text-[var(--text-secondary)] py-8 text-center">
                  {t.emptyTranscript}
                </p>
              ) : (
                transcripts.map((entry) => (
                  <div
                    key={entry.id}
                    className={`p-3.5 rounded-2xl text-sm ${
                      entry.speaker === 'You'
                        ? 'bg-[var(--bg-user-bubble)] text-[var(--user-bubble-fg)] ml-8 border border-[var(--border-subtle)]'
                        : 'bg-[var(--bg-app)] border border-[var(--border-subtle)] text-[var(--text-primary)] mr-8'
                    }`}
                  >
                    <div
                      className={`text-xs font-semibold mb-1 ${
                        entry.speaker === 'You'
                          ? 'opacity-75'
                          : 'text-[var(--accent)]'
                      }`}
                    >
                      {speakerLabel(entry.speaker)}
                    </div>
                    <div className="leading-relaxed">{entry.text}</div>
                  </div>
                ))
              )}
            </div>

            {liveMode === 'conversation' && status === 'active' && (
              <form
                onSubmit={handleSendTextToLive}
                className="border-t border-[var(--border-subtle)] p-3 flex items-center gap-2 bg-[var(--bg-sidebar)]"
              >
                <input
                  type="text"
                  value={textFollowup}
                  onChange={(e) => setTextFollowup(e.target.value)}
                  placeholder={t.textPromptPlaceholder}
                  className="flex-1 text-xs px-3.5 py-2 border border-[var(--border-subtle)] rounded-full bg-[var(--bg-app)] text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/70 focus:outline-none focus:border-[var(--accent)]"
                />
                <button
                  type="submit"
                  className="px-4 py-2 bg-[var(--accent)] text-[var(--accent-fg)] text-xs font-medium rounded-full whitespace-nowrap cursor-pointer"
                >
                  {t.sendText}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
