import { useCallback, useEffect, useRef, useState } from 'react';
import type { UiLanguage } from '../i18n';

export type JarvisWakeState = 'off' | 'listening_wake' | 'listening_command';

const SPEAK_WINDOW_SECONDS = 15;
const SPEAK_WINDOW_MS = SPEAK_WINDOW_SECONDS * 1000;
const SPEECH_SETTLE_MS = 2800;

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  onerror: ((ev: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
}

function playTone(startHz: number, endHz: number) {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(startHz, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(endHz, ctx.currentTime + 0.14);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.22);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.24);
    setTimeout(() => void ctx.close(), 350);
  } catch {
    // ignore tone failures
  }
}

function normalizeWord(word: string): string {
  return word.toLowerCase().replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');
}

function mergeTranscript(prev: string, next: string): string {
  const a = prev.replace(/\s+/g, ' ').trim();
  const b = next.replace(/\s+/g, ' ').trim();
  if (!a) return b;
  if (!b) return a;

  const aWords = a.split(' ');
  const bWords = b.split(' ');
  const aNorm = aWords.map(normalizeWord);
  const bNorm = bWords.map(normalizeWord);

  // 1. Cumulative replacement: Android Chrome often re-emits the entire phrase as it grows
  if (
    bNorm.length >= aNorm.length &&
    aNorm.every((w, idx) => w === bNorm[idx])
  ) {
    return b;
  }

  // 2. Duplicate trailing substring already present at the end of `prev`
  if (
    aNorm.length >= bNorm.length &&
    bNorm.every((w, idx) => w === aNorm[aNorm.length - bNorm.length + idx])
  ) {
    return a;
  }

  // 3. Suffix-prefix overlap (e.g. "what is" + "is the weather" -> "what is the weather")
  const maxOverlap = Math.min(aNorm.length, bNorm.length);
  for (let k = maxOverlap; k >= 1; k--) {
    let match = true;
    for (let j = 0; j < k; j++) {
      if (aNorm[aNorm.length - k + j] !== bNorm[j]) {
        match = false;
        break;
      }
    }
    if (match) {
      return [...aWords, ...bWords.slice(k)].join(' ').trim();
    }
  }

  // 4. Short prefix stutter revision on mobile SpeechRecognition
  // (e.g. "what is" followed by "what the weather" -> "what is the weather")
  if (aWords.length <= 4 && aNorm[0] && aNorm[0] === bNorm[0]) {
    return [...aWords, ...bWords.slice(1)].join(' ').trim();
  }

  return `${a} ${b}`.trim();
}

function cleanFinalTranscript(text: string): string {
  const words = text.replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
  const deduped: string[] = [];
  for (const w of words) {
    const prev = deduped[deduped.length - 1];
    if (prev && normalizeWord(prev) && normalizeWord(prev) === normalizeWord(w)) {
      continue;
    }
    deduped.push(w);
  }
  return deduped.join(' ').trim();
}

function extractAfterWakeWord(transcript: string): {
  triggered: boolean;
  command: string;
} {
  const wakeRegex =
    /(?:hey\s+|ஹே\s+)?(?:jarvis|jarviz|jarves|javis|charvis|sarvis|jervis|garvis|ஜார்விஸ்|ஜாவிஸ்|ஜார்விஷ்|ஜாவிஷ்|சார்விஸ்|சாவிஸ்|ஜெர்விஸ்|ஜேர்விஸ்|யார்விஸ்)/i;
  const match = transcript.match(wakeRegex);
  if (!match || match.index === undefined) {
    return { triggered: false, command: '' };
  }
  const after = transcript
    .slice(match.index + match[0].length)
    .replace(/^[\s,.:!?-]+/, '')
    .trim();
  return { triggered: true, command: after };
}

export function useJarvisVoice({
  enabled,
  paused = false,
  triggerNonce = 0,
  uiLanguage,
  onCommand,
  onWakeOnly,
  onWakeDetected,
}: {
  enabled: boolean;
  paused?: boolean;
  triggerNonce?: number;
  uiLanguage: UiLanguage;
  onCommand: (commandText: string) => void;
  onWakeOnly?: () => void;
  onWakeDetected?: () => void;
}) {
  const [wakeState, setWakeState] = useState<JarvisWakeState>('off');
  const [lastHeard, setLastHeard] = useState('');
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [supported, setSupported] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const awaitingCommandRef = useRef(false);
  const wakeBargeInFiredRef = useRef(false);
  const lastInterimWakeTextRef = useRef('');
  const lastHandledTriggerNonceRef = useRef(0);
  const pendingFinalRef = useRef('');
  const pendingInterimRef = useRef('');
  const consumedIndicesRef = useRef<Set<number>>(new Set());
  const commandStartIndexRef = useRef(0);
  const commandTimeoutRef = useRef<number | null>(null);
  const settleTimeoutRef = useRef<number | null>(null);
  const countdownIntervalRef = useRef<number | null>(null);
  const enabledRef = useRef(enabled);
  const pausedRef = useRef(paused);
  const uiLanguageRef = useRef(uiLanguage);
  const onCommandRef = useRef(onCommand);
  const onWakeOnlyRef = useRef(onWakeOnly);
  const onWakeDetectedRef = useRef(onWakeDetected);

  useEffect(() => {
    enabledRef.current = enabled;
    pausedRef.current = paused;
    uiLanguageRef.current = uiLanguage;
    onCommandRef.current = onCommand;
    onWakeOnlyRef.current = onWakeOnly;
    onWakeDetectedRef.current = onWakeDetected;
  });

  const clearCommandTimers = useCallback(() => {
    if (commandTimeoutRef.current) {
      window.clearTimeout(commandTimeoutRef.current);
      commandTimeoutRef.current = null;
    }
    if (settleTimeoutRef.current) {
      window.clearTimeout(settleTimeoutRef.current);
      settleTimeoutRef.current = null;
    }
    if (countdownIntervalRef.current) {
      window.clearInterval(countdownIntervalRef.current);
      countdownIntervalRef.current = null;
    }
    setSecondsLeft(0);
  }, []);

  const stop = useCallback(() => {
    awaitingCommandRef.current = false;
    wakeBargeInFiredRef.current = false;
    lastInterimWakeTextRef.current = '';
    pendingFinalRef.current = '';
    pendingInterimRef.current = '';
    consumedIndicesRef.current.clear();
    commandStartIndexRef.current = 0;
    clearCommandTimers();
    if (recognitionRef.current) {
      recognitionRef.current.onend = null;
      recognitionRef.current.onerror = null;
      recognitionRef.current.onresult = null;
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
    }
    setWakeState('off');
  }, [clearCommandTimers]);

  const flushCapturedCommand = useCallback(() => {
    const merged = mergeTranscript(
      pendingFinalRef.current,
      pendingInterimRef.current
    );
    const fullText = cleanFinalTranscript(merged);
    awaitingCommandRef.current = false;
    pendingFinalRef.current = '';
    pendingInterimRef.current = '';
    clearCommandTimers();
    if (enabledRef.current) {
      setWakeState('listening_wake');
    }
    if (fullText) {
      onCommandRef.current(fullText);
      return true;
    }
    return false;
  }, [clearCommandTimers]);

  const scheduleSpeechSettle = useCallback(() => {
    if (settleTimeoutRef.current) {
      window.clearTimeout(settleTimeoutRef.current);
    }
    settleTimeoutRef.current = window.setTimeout(() => {
      if (!awaitingCommandRef.current) return;
      flushCapturedCommand();
    }, SPEECH_SETTLE_MS);
  }, [flushCapturedCommand]);

  const startCommandWindow = useCallback(
    (initialSeed = '') => {
      clearCommandTimers();
      awaitingCommandRef.current = true;
      pendingFinalRef.current = cleanFinalTranscript(initialSeed);
      pendingInterimRef.current = '';
      setNotice(null);
      setWakeState('listening_command');
      setSecondsLeft(SPEAK_WINDOW_SECONDS);

      if (pendingFinalRef.current) {
        scheduleSpeechSettle();
      }

      countdownIntervalRef.current = window.setInterval(() => {
        setSecondsLeft((prev) => (prev > 1 ? prev - 1 : 0));
      }, 1000);

      commandTimeoutRef.current = window.setTimeout(() => {
        const submitted = flushCapturedCommand();
        if (submitted) return;

        // No speech / no response for 15 seconds -> stop listening cleanly
        playTone(660, 440);
        setNotice(
          uiLanguageRef.current === 'ta'
            ? '15 வினாடிகளில் பதில் இல்லாததால் கேட்பது நிறுத்தப்பட்டது.'
            : uiLanguageRef.current === 'tanglish'
              ? '15 seconds-la voice illa — listen panradhu ninnuruchu.'
              : 'No voice response within 15s — stopped listening.'
        );
      }, SPEAK_WINDOW_MS);
    },
    [clearCommandTimers, flushCapturedCommand, scheduleSpeechSettle]
  );

  useEffect(() => {
    if (!enabled || paused) {
      stop();
      return;
    }

    const SpeechRec =
      (
        window as unknown as {
          SpeechRecognition?: new () => SpeechRecognitionInstance;
          webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
        }
      ).SpeechRecognition ||
      (
        window as unknown as {
          webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
        }
      ).webkitSpeechRecognition;

    if (!SpeechRec) {
      setSupported(false);
      setError(
        uiLanguage === 'ta'
          ? 'இந்த உலாவியில் நேரடி wake-word ஆதரவு இல்லை. மைக் பொத்தானைப் பயன்படுத்தவும்.'
          : uiLanguage === 'tanglish'
            ? 'Indha browser-la live wake-word support illa. Mic button use pannunga.'
            : 'Browser speech recognition is unavailable here. Use the mic button to record voice.'
      );
      setWakeState('off');
      return;
    }

    setSupported(true);
    setError(null);
    setNotice(null);

    const rec = new SpeechRec();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = uiLanguage === 'ta' ? 'ta-IN' : 'en-IN';
    recognitionRef.current = rec;

    rec.onresult = (event) => {
      if (awaitingCommandRef.current) {
        let interimRun = '';
        for (
          let i = commandStartIndexRef.current;
          i < event.results.length;
          i++
        ) {
          const res = event.results[i];
          const text = (res[0]?.transcript || '').trim();
          if (!text) continue;

          if (res.isFinal) {
            if (!consumedIndicesRef.current.has(i)) {
              consumedIndicesRef.current.add(i);
              pendingFinalRef.current = mergeTranscript(
                pendingFinalRef.current,
                text
              );
            }
          } else {
            interimRun = mergeTranscript(interimRun, text);
          }
        }

        pendingInterimRef.current = interimRun;

        const combinedPreview = cleanFinalTranscript(
          mergeTranscript(pendingFinalRef.current, pendingInterimRef.current)
        );

        if (combinedPreview) {
          setLastHeard(combinedPreview);
          setNotice(null);
          scheduleSpeechSettle();
        }
        return;
      }

      // Listening for wake word ("Jarvis" / "ஜார்விஸ்")
      let wakeFinal = '';
      let wakeInterim = '';
      let lastWakeIndex = event.results.length;

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const res = event.results[i];
        const text = (res[0]?.transcript || '').trim();
        if (!text) continue;
        if (res.isFinal) {
          if (!consumedIndicesRef.current.has(i)) {
            consumedIndicesRef.current.add(i);
            wakeFinal = mergeTranscript(wakeFinal, text);
            lastWakeIndex = i + 1;
          }
        } else {
          wakeInterim = mergeTranscript(wakeInterim, text);
        }
      }

      const display = (wakeFinal || wakeInterim).trim();
      if (display) {
        setLastHeard(display);
        setNotice(null);
      }

      // Immediately notify barge-in even on interim wake word so ongoing TTS stops right away
      if (wakeInterim) {
        const interimWake = extractAfterWakeWord(wakeInterim);
        if (interimWake.triggered) {
          lastInterimWakeTextRef.current = wakeInterim;
          if (!wakeBargeInFiredRef.current) {
            wakeBargeInFiredRef.current = true;
            onWakeDetectedRef.current?.();
          }
        }
      }

      if (!wakeFinal) return;

      const { triggered, command } = extractAfterWakeWord(wakeFinal);
      if (triggered) {
        wakeBargeInFiredRef.current = false;
        lastInterimWakeTextRef.current = '';
        onWakeDetectedRef.current?.();
        playTone(587.33, 880);
        commandStartIndexRef.current = lastWakeIndex;
        if (command) {
          const cleanedCommand = cleanFinalTranscript(command);
          const wordCount = cleanedCommand.split(/\s+/).filter(Boolean).length;
          if (wordCount <= 3) {
            // Keep listening so short phrases aren't cut off after 1 word
            startCommandWindow(cleanedCommand);
          } else {
            onCommandRef.current(cleanedCommand);
          }
        } else {
          onWakeOnlyRef.current?.();
          startCommandWindow();
        }
      } else {
        wakeBargeInFiredRef.current = false;
        lastInterimWakeTextRef.current = '';
      }
    };

    rec.onerror = (ev) => {
      if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') {
        setError(
          uiLanguage === 'ta'
            ? 'மைக்ரோஃபோன் அனுமதி மறுக்கப்பட்டது.'
            : uiLanguage === 'tanglish'
              ? 'Microphone permission kudukka vendum.'
              : 'Microphone permission denied.'
        );
        stop();
      }
    };

    rec.onend = () => {
      if (awaitingCommandRef.current && pendingInterimRef.current) {
        pendingFinalRef.current = mergeTranscript(
          pendingFinalRef.current,
          pendingInterimRef.current
        );
        pendingInterimRef.current = '';
      } else if (!awaitingCommandRef.current && wakeBargeInFiredRef.current) {
        const recovered = extractAfterWakeWord(lastInterimWakeTextRef.current);
        wakeBargeInFiredRef.current = false;
        lastInterimWakeTextRef.current = '';
        if (recovered.triggered) {
          playTone(587.33, 880);
          if (recovered.command) {
            startCommandWindow(recovered.command);
          } else {
            onWakeOnlyRef.current?.();
            startCommandWindow();
          }
        }
      }
      wakeBargeInFiredRef.current = false;
      lastInterimWakeTextRef.current = '';
      consumedIndicesRef.current.clear();
      commandStartIndexRef.current = 0;

      if (enabledRef.current && !pausedRef.current) {
        try {
          rec.start();
        } catch {
          // ignore restart collision
        }
      }
    };

    try {
      consumedIndicesRef.current.clear();
      commandStartIndexRef.current = 0;
      rec.start();
      setWakeState('listening_wake');
    } catch {
      setWakeState('off');
    }

    return () => {
      stop();
    };
  }, [
    enabled,
    paused,
    uiLanguage,
    stop,
    clearCommandTimers,
    startCommandWindow,
    scheduleSpeechSettle,
  ]);

  useEffect(() => {
    if (
      triggerNonce > 0 &&
      triggerNonce !== lastHandledTriggerNonceRef.current &&
      enabled &&
      !paused
    ) {
      lastHandledTriggerNonceRef.current = triggerNonce;
      playTone(587.33, 880);
      startCommandWindow();
    }
  }, [triggerNonce, enabled, paused, startCommandWindow]);

  return { wakeState, lastHeard, secondsLeft, supported, error, notice };
}
