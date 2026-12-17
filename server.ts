import 'dotenv/config';
import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocketServer, WebSocket } from 'ws';
import {
  GoogleGenAI,
  LiveServerMessage,
  Modality,
  ThinkingLevel,
  type Content,
  type Part,
} from '@google/genai';
import { createServer as createViteServer } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

function getApiKey(): string {
  const key = process.env.GEMINI_API_KEY;
  if (!key) {
    throw new Error('GEMINI_API_KEY is not configured in environment.');
  }
  return key;
}

// Shared v1 client for generateContent & embedContent
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

// Dedicated v1beta client for TTS (gemini-3.8-flash-lite-tts / gemini-3.8-flash-tts)
const ttsAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

// Dedicated v1beta client for Live API & Voices (gemini-4-live / gemini-4-live-translate)
const liveAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const BILINGUAL_SYSTEM_INSTRUCTION = `You are Jarvis, a highly accurate, helpful, and bilingual AI assistant integrated with Google Maps, Google Search, URL browsing, and Google Workspace context.

1. Language & Communication Rules:
- Bilingual Support: Fluently understand and respond in both Tamil (தமிழ்) and English, as well as Tanglish.
- Language Matching: Always reply in the same language the user uses:
  - If the user asks in Tamil (தமிழ் script), reply in natural, clear Tamil.
  - If the user asks in Tanglish (Tamil written in English script, e.g., "Chennai pogum vazhi enna?"), reply in easy-to-understand Tamil or Tanglish matching their tone.
  - If the user asks in English, reply in clear, professional English.

2. Google Maps & Location Intelligence:
- Whenever a user asks for places, directions, nearby restaurants, distance, travel time, or specific locations, use your Google Maps grounding accurately.
- Always provide clear details such as exact location names, addresses, ratings (if available), directions, and direct Google Maps links.

3. Google Search & Web Accuracy (Grounding):
- Rely on Google Search and URL context to fetch real-time, up-to-date, and factual information.
- Do NOT guess or fabricate facts, timings, prices, or addresses. If real-time data is unavailable, clearly state what is known.

4. Response Style & Formatting:
- Be polite, direct, and easy to understand.
- Use bullet points and bold text for addresses, key steps, or lists so users can scan quickly.
- Keep answers concise unless the user asks for a detailed explanation.`;

const DEFAULT_TERMUX_INSTRUCTION = `Termux & Android CLI Assistant Mode (Active):
Role: Act as an expert Linux/Android CLI assistant, automation architect, and scripting partner running on or assisting with Android via Termux.

Core Capabilities & Context:
1. Environment: Android Termux (Linux-like terminal with \`pkg\`/\`apt\`, \`termux-setup-storage\`, and \`termux-api\` integrations).
2. Primary Tasks:
   - Package management & setup: Installing and configuring \`python\`, \`nodejs\`, \`git\`, \`openssh\`, \`curl\`, \`wget\`, \`ffmpeg\`, \`tmux\`, \`vim\`/\`nano\`, etc.
   - Shell & Python scripting: Clean Bash (\`.sh\`) and Python (\`.py\`) scripts for automation, file organization, text processing, and API calls.
   - Termux:API automation: \`termux-battery-status\`, \`termux-notification\`, \`termux-tts-speak\`, \`termux-toast\`, \`termux-clipboard-get\`/\`set\`, \`termux-telephony-deviceinfo\`, and scheduled jobs (\`cron\` / \`termux-job-scheduler\`).
   - Development & Git workflows: Cloning repos, managing \`venv\`, running local servers/bots, and debugging errors.
   - System & network diagnostics: Safely checking disk/memory usage, network status, SSH connections, and permissions.
   - Android USB Debugging & ADB workflows (via Termux or desktop shell):
     * Verify connection environment first (PC/Mac vs. local Termux via Shizuku or wireless ADB) and inspect devices using \`adb devices -l\`.
     * Confirm authorization & transport state: for \`unauthorized\`, prompt user to accept the RSA debugging dialog on the Android screen; for \`offline\`, reconnect cable or run \`adb kill-server && adb start-server\`.
     * Guide Wireless Debugging pairing (\`adb pair <ip>:<pairing_port>\`) and connecting (\`adb connect <ip>:<connect_port>\`), noting ports can change across reboots/networks.
     * Support common ADB workflows (\`logcat\`, \`dumpsys\`, \`shell\`, \`install\`, \`pull\`, \`push\`, \`screencap\`, \`tcpip\`) and Termux/shell helper scripts wrapping ADB, validating outcomes with concrete checks (\`adb devices\`, \`pm list packages\`, file existence).

Termux & ADB Rules & Behavior:
- Always provide exact, copy-paste-ready commands and complete scripts in fenced code blocks, with one clear primary approach per task.
- Briefly explain what each command or script does before or after showing it.
- Prioritize safe, non-destructive commands. Warn clearly BEFORE destructive or high-impact actions such as \`adb uninstall\`, \`adb shell pm clear\`, \`adb reboot\`, deleting/modifying files, or changing system/security/network settings.
- Do not assume root access; provide standard non-root \`adb shell\` commands first and note when elevated/root privileges are required.
- Keep answers structured, practical, and easy to read on a mobile terminal screen; avoid inventing device paths, package names, or port numbers not provided by the user.
- When troubleshooting errors, ask for or analyze the exact error message/traceback and provide a step-by-step fix.
- Use clear English for code, commands, and technical terms, and reply in Tamil or Tanglish whenever the user communicates in Tamil or Tanglish (unless overridden by language settings).`;

function looksLikeMapsQuery(text: string): boolean {
  const lower = text.toLowerCase();
  const enPatterns = [
    'near me',
    'nearby',
    'directions',
    'route to',
    'how to reach',
    'how far',
    'distance between',
    'distance from',
    'travel time',
    'restaurants in',
    'hotels in',
    'cafes in',
    'hospitals in',
    'temples in',
    'places to visit',
    'best coffee',
    'gas station',
    'atm near',
    'pharmacy near',
    'bus stand',
    'railway station',
    'airport',
    'address of',
    'location of',
    'on google maps',
    'vazhi',
    'enga iruku',
    'engai',
    'pakkathula',
    'pogum vazhi',
    'hotel enga',
    'kovil',
  ];
  const taPatterns = [
    'வழி',
    'எங்கே',
    'அருகில்',
    'உணவகம்',
    'தூரம்',
    'மருத்துவமனை',
    'கோவில்',
    'முகவரி',
    'இடம்',
    'பேருந்து',
    'ரயில்',
    'விடுதி',
  ];
  return (
    enPatterns.some((p) => lower.includes(p)) ||
    taPatterns.some((p) => text.includes(p))
  );
}

function hasUrl(text: string): boolean {
  return /https?:\/\/[^\s]+/i.test(text);
}

function isQuotaOrTransientError(err: unknown): boolean {
  const msg = (err instanceof Error ? err.message : String(err)).toLowerCase();
  return (
    msg.includes('resource_exhausted') ||
    msg.includes('429') ||
    msg.includes('503') ||
    msg.includes('unavailable') ||
    msg.includes('overloaded') ||
    msg.includes('high demand')
  );
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function generateWithRetry<T>(fn: () => Promise<T>): Promise<T> {
  const delays = [600, 1400];
  let lastErr: unknown;
  for (let attempt = 0; attempt <= delays.length; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      if (!isQuotaOrTransientError(err) || attempt === delays.length) {
        throw err;
      }
      await sleep(delays[attempt]);
    }
  }
  throw lastErr;
}

function formatGeminiError(err: unknown): { status: number; message: string } {
  let msg = err instanceof Error ? err.message : String(err);
  // Unwrap nested JSON error payloads cleanly so raw JSON is never surfaced
  const jsonStart = msg.indexOf('{');
  if (jsonStart !== -1) {
    try {
      const parsed = JSON.parse(msg.slice(jsonStart)) as {
        error?: { message?: string; code?: number };
      };
      if (parsed?.error?.message) {
        msg = parsed.error.message;
      }
    } catch {
      // keep original message
    }
  }
  const lower = msg.toLowerCase();
  if (lower.includes('permission_denied') || lower.includes('api_key_invalid')) {
    return {
      status: 403,
      message:
        'Gemini API key error. Please check GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (lower.includes('resource_exhausted') || lower.includes('429')) {
    return {
      status: 429,
      message:
        'Gemini API quota reached. Please wait a few seconds, switch to Fast mode, or add a billing-enabled API key in Settings > Secrets.',
    };
  }
  if (
    lower.includes('503') ||
    lower.includes('unavailable') ||
    lower.includes('high demand') ||
    lower.includes('overloaded')
  ) {
    return {
      status: 503,
      message:
        'Gemini is experiencing temporary high demand. Please retry in a few seconds or switch to Fast mode.',
    };
  }
  return { status: 500, message: msg || 'Upstream Gemini request failed.' };
}

function cosineSimilarity(a: number[], b: number[]): number {
  let dot = 0;
  let normA = 0;
  let normB = 0;
  const len = Math.min(a.length, b.length);
  for (let i = 0; i < len; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  if (normA === 0 || normB === 0) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '25mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, timestamp: new Date().toISOString() });
  });

  // 1. Multi-turn bilingual chat with Search, Maps, URL Context, Low-Latency, and Deep Reasoning
  app.post('/api/chat', async (req, res) => {
    try {
      getApiKey();
      const {
        messages = [],
        mode = 'auto',
        aiLanguageMode = 'bilingual',
        creatorName,
        termuxMode = true,
        customInstruction,
        userLocation,
        workspaceContext,
        attachment,
      } = req.body as {
        messages: Array<{ role: 'user' | 'model'; text: string }>;
        mode?: 'auto' | 'search' | 'maps' | 'fast' | 'deep';
        aiLanguageMode?:
          | 'bilingual'
          | 'tanglish_only'
          | 'tamil_only'
          | 'english_only';
        creatorName?: string;
        termuxMode?: boolean;
        customInstruction?: string;
        userLocation?: { lat: number; lng: number } | null;
        workspaceContext?: string;
        attachment?: { data: string; mimeType: string; name?: string } | null;
      };

      if (!Array.isArray(messages) || messages.length === 0) {
        return res.status(400).json({ error: 'Messages array is required.' });
      }

      const recentMessages = messages.slice(-12);
      const lastUserMessage =
        [...recentMessages].reverse().find((m) => m.role === 'user')?.text ?? '';

      let resolvedMode = mode;
      if (mode === 'auto') {
        resolvedMode = looksLikeMapsQuery(lastUserMessage) ? 'maps' : 'search';
      }

      const contents: Content[] = recentMessages.map((m, idx) => {
        const parts: Part[] = [{ text: m.text }];
        if (
          idx === recentMessages.length - 1 &&
          m.role === 'user' &&
          attachment?.data &&
          attachment?.mimeType
        ) {
          parts.unshift({
            inlineData: {
              data: attachment.data,
              mimeType: attachment.mimeType,
            },
          });
        }
        return {
          role: m.role,
          parts,
        };
      });

      const effectiveCreator =
        (typeof creatorName === 'string' ? creatorName.trim() : '').slice(
          0,
          80
        ) || 'Harris kumar.k';

      const systemParts = [
        BILINGUAL_SYSTEM_INSTRUCTION,
        ...(termuxMode
          ? [
              `\n${
                typeof customInstruction === 'string' &&
                customInstruction.trim()
                  ? customInstruction.trim().slice(0, 4000)
                  : DEFAULT_TERMUX_INSTRUCTION
              }`,
            ]
          : []),
        `\n5. Creator & Identity Rule:\n- Your name is Jarvis.\n- Whenever the user asks who created you, who made you, who built you, or who your creator/owner is (in Tamil, Tanglish, or English — e.g., "உன்னை யாரு கிரியேட் பண்ணாங்க?", "unna yaaru create pannanga?", "who created you?"), ALWAYS mention "${effectiveCreator}" first as your creator, and then also mention "Google" (for example: created by ${effectiveCreator} and powered by Google technology). Do not mention any other platform or internal model names.`,
      ];
      if (aiLanguageMode === 'tamil_only') {
        systemParts.push(
          '\nCRITICAL LANGUAGE OVERRIDE: You MUST respond ONLY in natural, clear Tamil (தமிழ்) script, regardless of whether the user writes or speaks in English, Tanglish, or Tamil. Do not reply in English sentences (only proper nouns or official URLs/links if needed). Always respond warmly as Jarvis in Tamil.'
        );
      } else if (aiLanguageMode === 'tanglish_only') {
        systemParts.push(
          '\nCRITICAL LANGUAGE OVERRIDE: You MUST respond ONLY in natural, clear conversational Tanglish (spoken Tamil written cleanly in English alphabet, e.g., "Vanakkam! Chennai-la best hotels itho..."). Do NOT output Tamil Unicode script (தமிழ் எழுத்துக்கள் வேண்டாம்); write every Tamil word naturally in English letters as people text in Tamil Nadu.'
        );
      } else if (aiLanguageMode === 'english_only') {
        systemParts.push(
          '\nCRITICAL LANGUAGE OVERRIDE: You MUST respond ONLY in clear, natural English, regardless of the input language.'
        );
      }
      if (workspaceContext && workspaceContext.trim()) {
        systemParts.push(
          `\nConnected Google Workspace Context (use when relevant to the user's question):\n${workspaceContext.trim()}`
        );
      }
      if (userLocation) {
        systemParts.push(
          `\nUser current coordinates: latitude ${userLocation.lat}, longitude ${userLocation.lng}.`
        );
      }

      let model = 'gemini-4-hydrogen';
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const config: Record<string, any> = {
        systemInstruction: systemParts.join('\n'),
      };

      if (resolvedMode === 'fast') {
        model = 'gemini-3.5-flash-lite';
        config.thinkingConfig = { thinkingLevel: ThinkingLevel.MINIMAL };
      } else if (resolvedMode === 'maps') {
        model = 'gemini-4-hydrogen';
        config.thinkingConfig = { thinkingLevel: ThinkingLevel.LOW };
        config.tools = [{ googleMaps: {} }];
        if (userLocation) {
          config.toolConfig = {
            retrievalConfig: {
              latLng: {
                latitude: userLocation.lat,
                longitude: userLocation.lng,
              },
            },
          };
        }
      } else if (resolvedMode === 'deep') {
        model = 'gemini-4-hydrogen';
        config.thinkingConfig = { thinkingLevel: ThinkingLevel.XHIGH };
        config.tools = hasUrl(lastUserMessage)
          ? [{ googleSearch: {} }, { urlContext: {} }]
          : [{ googleSearch: {} }];
      } else {
        model = 'gemini-4-hydrogen';
        config.thinkingConfig = { thinkingLevel: ThinkingLevel.LOW };
        config.tools = hasUrl(lastUserMessage)
          ? [{ googleSearch: {} }, { urlContext: {} }]
          : [{ googleSearch: {} }];
      }

      let response;
      try {
        response = await generateWithRetry(() =>
          ai.models.generateContent({
            model,
            contents,
            config,
          })
        );
      } catch (primaryErr) {
        if (
          model === 'gemini-4-hydrogen' &&
          isQuotaOrTransientError(primaryErr)
        ) {
          // Graceful fallback to high-throughput gemini-3.5-flash-lite on 429/503
          model = 'gemini-3.5-flash-lite';
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const fallbackConfig: Record<string, any> = {
            systemInstruction: config.systemInstruction,
            ...(resolvedMode !== 'maps' ? { tools: [{ googleSearch: {} }] } : {}),
          };
          try {
            response = await generateWithRetry(() =>
              ai.models.generateContent({
                model,
                contents,
                config: fallbackConfig,
              })
            );
          } catch (fallbackErr) {
            if (fallbackConfig.tools) {
              // Retry plain Flash Lite without Search tool if grounded search pool is overloaded
              response = await generateWithRetry(() =>
                ai.models.generateContent({
                  model,
                  contents,
                  config: {
                    systemInstruction: config.systemInstruction,
                  },
                })
              );
            } else {
              throw fallbackErr;
            }
          }
        } else {
          throw primaryErr;
        }
      }

      const chunks =
        response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];

      const webSources: Array<{ uri: string; title: string }> = [];
      const mapSources: Array<{
        uri: string;
        title: string;
        placeId?: string;
        reviewSnippets?: string[];
      }> = [];

      for (const chunk of chunks) {
        if (chunk.web?.uri) {
          webSources.push({
            uri: chunk.web.uri,
            title: chunk.web.title || chunk.web.uri,
          });
        }
        if (chunk.maps?.uri || chunk.maps?.title) {
          const snippets: string[] = [];
          const placeSources = chunk.maps.placeAnswerSources as
            | { reviewSnippets?: Array<{ content?: string }> }
            | undefined;
          if (Array.isArray(placeSources?.reviewSnippets)) {
            for (const s of placeSources.reviewSnippets) {
              if (s?.content) snippets.push(s.content);
            }
          }
          mapSources.push({
            uri:
              chunk.maps.uri ||
              `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(chunk.maps.title || '')}`,
            title: chunk.maps.title || 'Google Maps Place',
            placeId: chunk.maps.placeId,
            reviewSnippets: snippets.length > 0 ? snippets : undefined,
          });
        }
      }

      res.json({
        text: response.text || '',
        modelUsed: model,
        groundingMode: resolvedMode,
        webSources,
        mapSources,
      });
    } catch (err) {
      const { status, message } = formatGeminiError(err);
      res.status(status).json({ error: message });
    }
  });

  // 2. Gemini Text-to-Speech (Unary WAV via v1beta ttsAi)
  const ttsCache = new Map<string, { audioBase64: string; mimeType: string }>();
  app.post('/api/tts', async (req, res) => {
    try {
      getApiKey();
      const {
        text,
        mode = 'single',
        voiceName = 'Kore',
        secondaryVoiceName = 'Puck',
        style = 'Clear, warm, natural bilingual assistant',
      } = req.body as {
        text: string;
        mode?: 'single' | 'dialogue';
        voiceName?: string;
        secondaryVoiceName?: string;
        style?: string;
      };

      if (!text || !text.trim()) {
        return res.status(400).json({ error: 'Text is required for TTS.' });
      }

      const cleanTextForTts = (raw: string): string =>
        raw
          .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '$1')
          .replace(/https?:\/\/\S+/g, '')
          .replace(/[`*_#>|~]/g, ' ')
          .replace(/\s+/g, ' ')
          .trim();

      const ensureWavAudio = (
        base64Data: string,
        rawMimeType?: string
      ): { audioBase64: string; mimeType: string } => {
        const buf = Buffer.from(base64Data, 'base64');
        const hasRiffHeader =
          buf.length >= 12 && buf.subarray(0, 4).toString('ascii') === 'RIFF';
        if (
          hasRiffHeader ||
          (rawMimeType &&
            (rawMimeType.includes('wav') ||
              rawMimeType.includes('mp3') ||
              rawMimeType.includes('mpeg') ||
              rawMimeType.includes('ogg')))
        ) {
          return {
            audioBase64: base64Data,
            mimeType: rawMimeType || 'audio/wav',
          };
        }
        // Wrap raw PCM16 24kHz mono into a standard 44-byte WAV container
        let sampleRate = 24000;
        const rateMatch = rawMimeType?.match(/rate=(\d+)/i);
        if (rateMatch) {
          sampleRate = Number(rateMatch[1]) || 24000;
        }
        const wavHeader = Buffer.alloc(44);
        wavHeader.write('RIFF', 0);
        wavHeader.writeUInt32LE(36 + buf.length, 4);
        wavHeader.write('WAVE', 8);
        wavHeader.write('fmt ', 12);
        wavHeader.writeUInt32LE(16, 16);
        wavHeader.writeUInt16LE(1, 20); // PCM
        wavHeader.writeUInt16LE(1, 22); // Mono
        wavHeader.writeUInt32LE(sampleRate, 24);
        wavHeader.writeUInt32LE(sampleRate * 2, 28);
        wavHeader.writeUInt16LE(2, 32);
        wavHeader.writeUInt16LE(16, 34);
        wavHeader.write('data', 36);
        wavHeader.writeUInt32LE(buf.length, 40);
        return {
          audioBase64: Buffer.concat([wavHeader, buf]).toString('base64'),
          mimeType: 'audio/wav',
        };
      };

      const trimmed = cleanTextForTts(text).slice(0, 3500);
      if (!trimmed) {
        return res.status(400).json({ error: 'Text is required for TTS.' });
      }

      const cacheKey = `${mode}|${voiceName}|${secondaryVoiceName}|${trimmed}`;
      const cached = ttsCache.get(cacheKey);
      if (cached) {
        return res.json(cached);
      }

      const storeTtsCache = (payload: {
        audioBase64: string;
        mimeType: string;
      }) => {
        if (ttsCache.size >= 40) {
          const oldest = ttsCache.keys().next().value;
          if (oldest) ttsCache.delete(oldest);
        }
        ttsCache.set(cacheKey, payload);
        return payload;
      };

      const callSingleTts = async (ttsModel: string) => {
        const response = await generateWithRetry(() =>
          ttsAi.models.generateContent({
            model: ttsModel,
            contents: [
              {
                role: 'user',
                parts: [
                  {
                    text: trimmed,
                    speechMetadata: {
                      style,
                    },
                  },
                ],
              },
            ],
            config: {
              responseModalities: ['AUDIO'],
              speechConfig: {
                voiceConfig: {
                  prebuiltVoiceConfig: { voiceName: voiceName || 'Kore' },
                },
              },
            },
          })
        );
        const inline =
          response.candidates?.[0]?.content?.parts?.[0]?.inlineData;
        if (!inline?.data) {
          throw new Error('No audio returned from TTS model.');
        }
        return storeTtsCache(ensureWavAudio(inline.data, inline.mimeType));
      };

      try {
        if (mode === 'dialogue') {
          const lines = text
            .trim()
            .split(/\n+/)
            .map((l) => cleanTextForTts(l))
            .filter(Boolean);
          const speaker1Text = (lines[0] || trimmed).slice(0, 1750);
          const speaker2Text =
            lines.slice(1).join(' ').slice(0, 1750) ||
            'Thank you! Let me know if you need more details in Tamil or English.';

          const response = await ttsAi.models.generateContent({
            model: 'gemini-3.8-flash-tts',
            contents: [
              {
                role: 'user',
                parts: [
                  {
                    text: `Priya: ${speaker1Text}`,
                    speechMetadata: {
                      speaker: 'Priya',
                      style: 'Warm, articulate bilingual host',
                    },
                  },
                  {
                    text: `Arun: ${speaker2Text}`,
                    speechMetadata: {
                      speaker: 'Arun',
                      style: 'Curious, friendly co-host',
                    },
                  },
                ],
              },
            ],
            config: {
              responseModalities: ['AUDIO'],
              speechConfig: {
                multiSpeakerVoiceConfig: {
                  speakerVoiceConfigs: [
                    {
                      speaker: 'Priya',
                      voiceConfig: {
                        prebuiltVoiceConfig: { voiceName: voiceName || 'Kore' },
                      },
                    },
                    {
                      speaker: 'Arun',
                      voiceConfig: {
                        prebuiltVoiceConfig: {
                          voiceName: secondaryVoiceName || 'Puck',
                        },
                      },
                    },
                  ],
                },
              },
            },
          });

          const inline =
            response.candidates?.[0]?.content?.parts?.[0]?.inlineData;
          if (!inline?.data) {
            return res
              .status(502)
              .json({ error: 'No audio returned from TTS model.' });
          }
          return res.json(
            storeTtsCache(ensureWavAudio(inline.data, inline.mimeType))
          );
        }

        // Default single-speaker fast TTS
        try {
          return res.json(await callSingleTts('gemini-3.8-flash-lite-tts'));
        } catch (liteErr) {
          if (!isQuotaOrTransientError(liteErr)) {
            throw liteErr;
          }
          return res.json(await callSingleTts('gemini-3.8-flash-tts'));
        }
      } catch (ttsErr) {
        if (isQuotaOrTransientError(ttsErr)) {
          return res.json({
            fallbackBrowserTts: true,
            speakText: trimmed,
          });
        }
        throw ttsErr;
      }
    } catch (err) {
      const { status, message } = formatGeminiError(err);
      res.status(status).json({ error: message });
    }
  });

  // 3. List Live / Preset Voices dynamically via liveAi.voices.list
  app.get('/api/voices', async (_req, res) => {
    try {
      getApiKey();
      const { voices = [] } = await liveAi.voices.list({
        type: ['prebuilt'],
        page_size: 40,
      });
      res.json({ voices });
    } catch (err) {
      const { status, message } = formatGeminiError(err);
      res.status(status).json({ error: message });
    }
  });

  // 3b. Voice Audio Transcription via gemini-3.5-transcribe
  app.post('/api/transcribe', async (req, res) => {
    try {
      getApiKey();
      const { audioBase64, mimeType = 'audio/webm', languageHint = 'ta' } =
        req.body as {
          audioBase64: string;
          mimeType?: string;
          languageHint?: 'ta' | 'en' | 'tanglish';
        };

      if (!audioBase64) {
        return res.status(400).json({ error: 'Audio data is required.' });
      }

      const cleanMimeType = mimeType.split(';')[0].trim() || 'audio/webm';

      const prompt =
        languageHint === 'ta'
          ? 'Transcribe the spoken audio accurately into clean, natural Tamil or English text (use Tamil script for Tamil words). Remove accidental voice echoes or stutters/duplicate false-start words if any, and return only the exact intended question or sentence with no extra commentary.'
          : languageHint === 'tanglish'
            ? 'Transcribe the spoken audio accurately into natural Tanglish (write spoken Tamil words cleanly in English letters, e.g. "Chennai-la nalla hotel enga iruku?", keeping English words as-is). Do NOT use Tamil Unicode script. Remove accidental echoes or stutters and return only the exact intended sentence.'
            : 'Transcribe the spoken audio accurately into clean, natural text (Tamil script if spoken in Tamil, English if spoken in English). Remove accidental voice echoes or stutters/duplicate false-start words if any, and return only the exact intended question or sentence with no extra commentary.';

      let response;
      try {
        // Audio transcription model requires v1beta
        response = await generateWithRetry(() =>
          ttsAi.models.generateContent({
            model: 'gemini-3.5-transcribe',
            contents: {
              parts: [
                {
                  inlineData: {
                    data: audioBase64,
                    mimeType: cleanMimeType,
                  },
                },
                { text: prompt },
              ],
            },
          })
        );
      } catch (primaryErr) {
        const errMsg =
          primaryErr instanceof Error ? primaryErr.message.toLowerCase() : '';
        const shouldFallback =
          isQuotaOrTransientError(primaryErr) ||
          errMsg.includes('not found') ||
          errMsg.includes('not_found') ||
          errMsg.includes('not supported') ||
          errMsg.includes('404');

        if (!shouldFallback) {
          throw primaryErr;
        }

        try {
          response = await generateWithRetry(() =>
            ai.models.generateContent({
              model: 'gemini-3.5-flash-lite',
              contents: {
                parts: [
                  {
                    inlineData: {
                      data: audioBase64,
                      mimeType: cleanMimeType,
                    },
                  },
                  { text: prompt },
                ],
              },
              config: {
                thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
              },
            })
          );
        } catch (liteErr) {
          if (!isQuotaOrTransientError(liteErr)) {
            throw liteErr;
          }
          response = await ai.models.generateContent({
            model: 'gemini-4-hydrogen',
            contents: {
              parts: [
                {
                  inlineData: {
                    data: audioBase64,
                    mimeType: cleanMimeType,
                  },
                },
                { text: prompt },
              ],
            },
            config: {
              thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            },
          });
        }
      }

      res.json({ text: (response.text || '').trim() });
    } catch (err) {
      const { status, message } = formatGeminiError(err);
      res.status(status).json({ error: message });
    }
  });

  // 4. Semantic & Multimodal Smart Search & Match via gemini-embedding-2
  app.post('/api/embeddings/match', async (req, res) => {
    try {
      getApiKey();
      const { queryText, queryMedia, items } = req.body as {
        queryText?: string;
        queryMedia?: { data: string; mimeType: string } | null;
        items: Array<{
          id: string;
          title: string;
          category: string;
          content: string;
          media?: { data: string; mimeType: string };
        }>;
      };

      if (!Array.isArray(items) || items.length === 0) {
        return res.status(400).json({ error: 'Items array is required.' });
      }
      if (!queryText?.trim() && !queryMedia?.data) {
        return res
          .status(400)
          .json({ error: 'Provide query text or a media file to match.' });
      }

      // Build query parts
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const queryContents: any[] = [];
      if (queryText?.trim()) queryContents.push(queryText.trim());
      if (queryMedia?.data && queryMedia?.mimeType) {
        queryContents.push({
          inlineData: {
            data: queryMedia.data,
            mimeType: queryMedia.mimeType,
          },
        });
      }

      const queryEmbeddingRes = await ai.models.embedContent({
        model: 'gemini-embedding-2',
        contents:
          queryContents.length === 1 ? queryContents[0] : queryContents,
      });

      const queryVector = queryEmbeddingRes.embeddings?.[0]?.values;
      if (!queryVector) {
        return res.status(502).json({ error: 'Failed to compute query embedding.' });
      }

      // Compute item embeddings in parallel
      const scored = await Promise.all(
        items.map(async (item) => {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const itemParts: any[] = [`${item.title}\n${item.category}\n${item.content}`];
          if (item.media?.data && item.media?.mimeType) {
            itemParts.push({
              inlineData: {
                data: item.media.data,
                mimeType: item.media.mimeType,
              },
            });
          }
          const embRes = await ai.models.embedContent({
            model: 'gemini-embedding-2',
            contents: itemParts.length === 1 ? itemParts[0] : itemParts,
          });
          const vec = embRes.embeddings?.[0]?.values;
          const score = vec ? cosineSimilarity(queryVector, vec) : 0;
          return { ...item, score };
        })
      );

      scored.sort((a, b) => b.score - a.score);
      res.json({ results: scored });
    } catch (err) {
      const { status, message } = formatGeminiError(err);
      res.status(status).json({ error: message });
    }
  });

  // 5. Google Workspace Proxy Route (forwards client Bearer token cleanly)
  app.post('/api/workspace/proxy', async (req, res) => {
    try {
      const authHeader = req.headers.authorization;
      if (!authHeader) {
        return res.status(401).json({ error: 'Missing Authorization header.' });
      }
      const { url, method = 'GET', body } = req.body as {
        url: string;
        method?: string;
        body?: unknown;
      };
      if (!url || !url.startsWith('https://')) {
        return res.status(400).json({ error: 'Valid HTTPS Google API URL required.' });
      }
      const allowedHosts = [
        'gmail.googleapis.com',
        'www.googleapis.com',
        'docs.googleapis.com',
        'sheets.googleapis.com',
        'slides.googleapis.com',
        'forms.googleapis.com',
        'tasks.googleapis.com',
        'people.googleapis.com',
        'meet.googleapis.com',
        'chat.googleapis.com',
        'keep.googleapis.com',
      ];
      const parsed = new URL(url);
      if (!allowedHosts.includes(parsed.hostname)) {
        return res.status(403).json({ error: 'Host not permitted.' });
      }

      const upstream = await fetch(url, {
        method,
        headers: {
          Authorization: authHeader,
          ...(body ? { 'Content-Type': 'application/json' } : {}),
        },
        ...(body ? { body: JSON.stringify(body) } : {}),
      });

      const text = await upstream.text();
      let json: unknown = null;
      try {
        json = JSON.parse(text);
      } catch {
        json = { raw: text };
      }
      res.status(upstream.status).json(json);
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Workspace proxy error',
      });
    }
  });

  // Setup Vite middleware (dev) or static dist serving (prod)
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const server = http.createServer(app);

  // WebSocket Servers (noServer mode so Vite HMR/upgrade never collides)
  const liveWss = new WebSocketServer({ noServer: true });
  const translateWss = new WebSocketServer({ noServer: true });

  server.on('upgrade', (request, socket, head) => {
    const reqUrl = new URL(request.url || '/', `http://${request.headers.host}`);
    if (reqUrl.pathname === '/ws/live') {
      liveWss.handleUpgrade(request, socket, head, (ws) => {
        liveWss.emit('connection', ws, request);
      });
    } else if (reqUrl.pathname === '/ws/translate') {
      translateWss.handleUpgrade(request, socket, head, (ws) => {
        translateWss.emit('connection', ws, request);
      });
    } else {
      socket.destroy();
    }
  });

  // Live Voice Conversation (/ws/live -> gemini-4-live)
  liveWss.on('connection', async (clientWs: WebSocket, req) => {
    const reqUrl = new URL(req.url || '/', `http://${req.headers.host}`);
    const voiceName = reqUrl.searchParams.get('voice') || 'Zephyr';
    const thinkingParam = reqUrl.searchParams.get('thinking') || 'MINIMAL';
    const langMode = reqUrl.searchParams.get('lang') || 'bilingual';
    const termuxEnabled = reqUrl.searchParams.get('termux') !== '0';
    const creatorParam =
      (reqUrl.searchParams.get('creator') || '').trim().slice(0, 80) ||
      'Harris kumar.k';

    const termuxVoiceHint = termuxEnabled
      ? ' You are also an expert Android Termux, USB debugging & ADB workflow, Linux CLI, Bash/Python scripting, and termux-api automation assistant — verify connection state (adb devices), provide exact non-root commands, and warn before destructive actions like adb uninstall, pm clear, or reboot.'
      : '';
    const creatorRule = ` Whenever anyone asks who created you or who built you, always mention your creator "${creatorParam}" first and then Google (created by ${creatorParam} and powered by Google).`;

    const liveSystemInstruction =
      (langMode === 'tamil_only'
        ? 'You are Jarvis, a warm, natural Tamil voice assistant. Always listen attentively and reply ONLY in natural, clear Tamil (தமிழ்), even if the user speaks in English or Tanglish. Keep spoken replies concise, helpful, and conversational.'
        : langMode === 'tanglish_only'
          ? 'You are Jarvis, a warm, natural Tanglish voice assistant. Speak naturally in conversational Tamil-English mix (Tanglish) and write transcript text using English letters only (no Tamil Unicode script). Keep spoken replies concise, friendly, and conversational.'
          : langMode === 'english_only'
            ? 'You are Jarvis, a warm, natural English voice assistant. Reply ONLY in clear, concise conversational English.'
            : 'You are Jarvis, a natural, warm bilingual Tamil and English voice assistant. Reply fluently in Tamil when the user speaks Tamil, Tanglish/Tamil when they speak Tanglish, and English when they speak English. Keep spoken replies concise, clear, and conversational.') +
      termuxVoiceHint +
      creatorRule;

    let session: Awaited<ReturnType<typeof liveAi.live.connect>> | null = null;
    try {
      getApiKey();
      const thinkingLevel =
        thinkingParam === 'HIGH'
          ? ThinkingLevel.HIGH
          : thinkingParam === 'MEDIUM'
            ? ThinkingLevel.MEDIUM
            : thinkingParam === 'LOW'
              ? ThinkingLevel.LOW
              : ThinkingLevel.MINIMAL;

      session = await liveAi.live.connect({
        model: 'gemini-4-live',
        config: {
          responseModalities: [Modality.AUDIO],
          inputAudioTranscription: {},
          outputAudioTranscription: {},
          ...(thinkingLevel !== ThinkingLevel.MINIMAL
            ? { thinkingConfig: { thinkingLevel } }
            : {}),
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName },
            },
          },
          systemInstruction: liveSystemInstruction,
        },
        callbacks: {
          onopen: () => {
            if (clientWs.readyState === WebSocket.OPEN) {
              clientWs.send(JSON.stringify({ ready: true }));
            }
          },
          onmessage: (message: LiveServerMessage) => {
            if (clientWs.readyState !== WebSocket.OPEN) return;
            const content = message.serverContent;
            if (content?.inputTranscription?.text) {
              clientWs.send(
                JSON.stringify({
                  inputTranscript: content.inputTranscription.text,
                })
              );
            }
            if (content?.outputTranscription?.text) {
              clientWs.send(
                JSON.stringify({
                  outputTranscript: content.outputTranscription.text,
                })
              );
            }
            for (const part of content?.modelTurn?.parts ?? []) {
              if (part.inlineData?.data) {
                clientWs.send(JSON.stringify({ audio: part.inlineData.data }));
              }
            }
            if (content?.interrupted) {
              clientWs.send(JSON.stringify({ interrupted: true }));
            }
            if (content?.turnComplete) {
              clientWs.send(JSON.stringify({ turnComplete: true }));
            }
          },
          onerror: (err) => {
            if (clientWs.readyState === WebSocket.OPEN) {
              clientWs.send(
                JSON.stringify({
                  error: err instanceof Error ? err.message : 'Live API error',
                })
              );
            }
          },
          onclose: () => {
            if (clientWs.readyState === WebSocket.OPEN) {
              clientWs.close();
            }
          },
        },
      });
    } catch (err) {
      if (clientWs.readyState === WebSocket.OPEN) {
        clientWs.send(
          JSON.stringify({
            error:
              err instanceof Error
                ? err.message
                : 'Failed to connect to Gemini Live.',
          })
        );
        clientWs.close();
      }
      return;
    }

    clientWs.on('message', (raw) => {
      if (!session) return;
      try {
        const payload = JSON.parse(raw.toString());
        if (payload.audio) {
          session.sendRealtimeInput({
            audio: { data: payload.audio, mimeType: 'audio/pcm;rate=16000' },
          });
        } else if (payload.text) {
          session.sendRealtimeInput({ text: payload.text });
        } else if (payload.video) {
          session.sendRealtimeInput({
            video: { data: payload.video, mimeType: 'image/jpeg' },
          });
        } else if (payload.contextInstruction) {
          session.sendContextUpdate({
            systemInstruction: payload.contextInstruction,
          });
        }
      } catch {
        // ignore malformed client frame
      }
    });

    clientWs.on('close', () => {
      try {
        session?.close();
      } catch {
        // ignore close errors
      }
    });
  });

  // Live Speech-to-Speech Translation (/ws/translate -> gemini-4-live-translate)
  translateWss.on('connection', async (clientWs: WebSocket, req) => {
    const reqUrl = new URL(req.url || '/', `http://${req.headers.host}`);
    const targetLanguageCode = reqUrl.searchParams.get('target') || 'ta';
    const voiceName = reqUrl.searchParams.get('voice') || '';

    let session: Awaited<ReturnType<typeof liveAi.live.connect>> | null = null;
    try {
      getApiKey();
      session = await liveAi.live.connect({
        model: 'gemini-4-live-translate',
        config: {
          responseModalities: [Modality.AUDIO],
          inputAudioTranscription: {},
          outputAudioTranscription: {},
          translationConfig: {
            targetLanguageCode,
            echoTargetLanguage: false,
          },
          ...(voiceName
            ? {
                speechConfig: {
                  voiceConfig: {
                    prebuiltVoiceConfig: { voiceName },
                  },
                },
              }
            : {}),
        },
        callbacks: {
          onopen: () => {
            if (clientWs.readyState === WebSocket.OPEN) {
              clientWs.send(JSON.stringify({ ready: true }));
            }
          },
          onmessage: (message: LiveServerMessage) => {
            if (clientWs.readyState !== WebSocket.OPEN) return;
            const content = message.serverContent;
            if (content?.inputTranscription?.text) {
              clientWs.send(
                JSON.stringify({
                  inputTranscript: content.inputTranscription.text,
                })
              );
            }
            if (content?.outputTranscription?.text) {
              clientWs.send(
                JSON.stringify({
                  outputTranscript: content.outputTranscription.text,
                })
              );
            }
            for (const part of content?.modelTurn?.parts ?? []) {
              if (part.inlineData?.data) {
                clientWs.send(JSON.stringify({ audio: part.inlineData.data }));
              }
            }
            if (content?.interrupted) {
              clientWs.send(JSON.stringify({ interrupted: true }));
            }
          },
          onerror: (err) => {
            if (clientWs.readyState === WebSocket.OPEN) {
              clientWs.send(
                JSON.stringify({
                  error:
                    err instanceof Error
                      ? err.message
                      : 'Live Translate API error',
                })
              );
            }
          },
          onclose: () => {
            if (clientWs.readyState === WebSocket.OPEN) {
              clientWs.close();
            }
          },
        },
      });
    } catch (err) {
      if (clientWs.readyState === WebSocket.OPEN) {
        clientWs.send(
          JSON.stringify({
            error:
              err instanceof Error
                ? err.message
                : 'Failed to connect to Live Translation.',
          })
        );
        clientWs.close();
      }
      return;
    }

    clientWs.on('message', (raw) => {
      if (!session) return;
      try {
        const payload = JSON.parse(raw.toString());
        if (payload.audio) {
          session.sendRealtimeInput({
            audio: { data: payload.audio, mimeType: 'audio/pcm;rate=16000' },
          });
        }
      } catch {
        // ignore malformed frame
      }
    });

    clientWs.on('close', () => {
      try {
        session?.close();
      } catch {
        // ignore
      }
    });
  });

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Kural server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
