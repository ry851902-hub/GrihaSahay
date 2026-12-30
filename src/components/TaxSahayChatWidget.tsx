import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Bot,
  Loader2,
  Mic,
  Send,
  ShieldAlert,
  Square,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { useChat } from '../contexts/ChatContext';
import { useLanguage } from '../contexts/LanguageContext';
import type { SupportedLanguage } from '../types/models';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  language: SupportedLanguage;
}

const MAX_RECORD_MS = 30_000;

function renderInlineSegments(text: string, keyPrefix: string) {
  const tokenRegex =
    /(https?:\/\/bbmptax\.karnataka\.gov\.in[^\s),.*]*|bbmptax\.karnataka\.gov\.in|\*\*[^*\n]+\*\*|\*[^*\n]+\*)/gi;
  const parts = text.split(tokenRegex);

  return parts.map((part, idx) => {
    if (!part) return null;
    if (/bbmptax\.karnataka\.gov\.in/i.test(part)) {
      const cleaned = part.replace(/^\*+|\*+$/g, '');
      const href = cleaned.startsWith('http') ? cleaned : `https://${cleaned}`;
      return (
        <a
          key={`${keyPrefix}-link-${idx}`}
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="font-semibold underline decoration-1 underline-offset-2 hover:opacity-80"
        >
          {cleaned}
        </a>
      );
    }
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={`${keyPrefix}-b-${idx}`} className="font-semibold">
          {renderInlineSegments(part.slice(2, -2), `${keyPrefix}-b-${idx}`)}
        </strong>
      );
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return (
        <em key={`${keyPrefix}-i-${idx}`} className="italic">
          {renderInlineSegments(part.slice(1, -1), `${keyPrefix}-i-${idx}`)}
        </em>
      );
    }
    return <span key={`${keyPrefix}-t-${idx}`}>{part}</span>;
  });
}

function renderMessageText(text: string) {
  const lines = text.split('\n');
  return (
    <div className="space-y-1.5">
      {lines.map((line, lineIdx) => {
        const trimmed = line.trim();
        if (!trimmed) {
          return <div key={`sp-${lineIdx}`} className="h-0.5" />;
        }
        const bulletMatch = trimmed.match(/^[-*•]\s+(.*)$/);
        if (bulletMatch) {
          return (
            <div key={`bl-${lineIdx}`} className="flex items-start gap-2 pl-1">
              <span
                className="mt-2.5 h-1 w-1 shrink-0 bg-current"
                aria-hidden="true"
              />
              <span className="min-w-0 flex-1">
                {renderInlineSegments(bulletMatch[1], `bl-${lineIdx}`)}
              </span>
            </div>
          );
        }
        return <p key={`p-${lineIdx}`}>{renderInlineSegments(trimmed, `p-${lineIdx}`)}</p>;
      })}
    </div>
  );
}

function pickAudioMimeType(): string {
  if (typeof MediaRecorder === 'undefined') return 'audio/webm';
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/mp4',
    'audio/ogg;codecs=opus',
    'audio/ogg',
  ];
  for (const candidate of candidates) {
    if (
      typeof MediaRecorder.isTypeSupported === 'function' &&
      MediaRecorder.isTypeSupported(candidate)
    ) {
      return candidate;
    }
  }
  return 'audio/webm';
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Failed to read audio clip.'));
      }
    };
    reader.onerror = () => reject(reader.error ?? new Error('Audio read error.'));
    reader.readAsDataURL(blob);
  });
}

export function TaxSahayChatWidget() {
  const { language, t } = useLanguage();
  const { isOpen, pendingPrompt, openChat, closeChat, clearPendingPrompt } = useChat();
  const location = useLocation();
  const isAdminRoute = location.pathname.startsWith('/admin');

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [autoSpeak, setAutoSpeak] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [activeAudioId, setActiveAudioId] = useState<string | null>(null);
  const [loadingAudioId, setLoadingAudioId] = useState<string | null>(null);
  const [drawerMounted, setDrawerMounted] = useState(isOpen);
  const [drawerClosing, setDrawerClosing] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setDrawerMounted(true);
      setDrawerClosing(false);
    } else if (drawerMounted) {
      setDrawerClosing(true);
      const timer = window.setTimeout(() => {
        setDrawerMounted(false);
        setDrawerClosing(false);
      }, 170);
      return () => window.clearTimeout(timer);
    }
  }, [isOpen, drawerMounted]);

  const scrollEndRef = useRef<HTMLDivElement | null>(null);
  const messagesContainerRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const launcherRef = useRef<HTMLButtonElement | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recordTimerRef = useRef<number | null>(null);
  const audioPlayerRef = useRef<HTMLAudioElement | null>(null);

  const stopAudioPlayback = useCallback(() => {
    if (audioPlayerRef.current) {
      audioPlayerRef.current.pause();
      audioPlayerRef.current.src = '';
      audioPlayerRef.current = null;
    }
    setActiveAudioId(null);
    setLoadingAudioId(null);
  }, []);

  const stopMediaTracks = useCallback(() => {
    if (recordTimerRef.current !== null) {
      window.clearTimeout(recordTimerRef.current);
      recordTimerRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
  }, []);

  const closeWidget = useCallback(() => {
    closeChat();
    window.setTimeout(() => launcherRef.current?.focus(), 0);
  }, [closeChat]);

  useEffect(() => {
    if (!isOpen) return;
    if (messages.length === 0 && !isSending && !isTranscribing && !isRecording) {
      if (messagesContainerRef.current) {
        messagesContainerRef.current.scrollTop = 0;
      }
      return;
    }
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, isSending, isTranscribing, isRecording, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const timer = window.setTimeout(() => inputRef.current?.focus(), 60);
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        closeWidget();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, closeWidget]);

  useEffect(() => {
    return () => {
      stopAudioPlayback();
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        try {
          mediaRecorderRef.current.stop();
        } catch {
          // Ignore cleanup stop errors
        }
      }
      stopMediaTracks();
    };
  }, [stopAudioPlayback, stopMediaTracks]);

  const playTtsForMessage = useCallback(
    async (msgId: string, text: string, lang: SupportedLanguage) => {
      if (activeAudioId === msgId) {
        stopAudioPlayback();
        return;
      }

      stopAudioPlayback();
      setErrorMsg(null);
      setLoadingAudioId(msgId);

      try {
        const response = await fetch('/api/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text, language: lang }),
        });

        const data = (await response.json().catch(() => ({}))) as {
          audioBase64?: string;
          mimeType?: string;
          error?: string;
        };

        if (!response.ok || !data.audioBase64) {
          throw new Error(data.error || t.chat.errorTts);
        }

        const audio = new Audio(`data:${data.mimeType || 'audio/wav'};base64,${data.audioBase64}`);
        audioPlayerRef.current = audio;

        audio.onended = () => {
          setActiveAudioId(null);
          audioPlayerRef.current = null;
        };
        audio.onerror = () => {
          setActiveAudioId(null);
          audioPlayerRef.current = null;
          setErrorMsg(t.chat.errorTts);
        };

        setLoadingAudioId(null);
        setActiveAudioId(msgId);
        await audio.play();
      } catch (err) {
        setLoadingAudioId(null);
        setActiveAudioId(null);
        const msg = err instanceof Error ? err.message : t.chat.errorTts;
        setErrorMsg(msg || t.chat.errorTts);
      }
    },
    [activeAudioId, stopAudioPlayback, t.chat.errorTts]
  );

  const sendMessage = useCallback(
    async (rawText: string) => {
      const trimmed = rawText.trim();
      if (!trimmed || isSending) return;

      setErrorMsg(null);
      setInputValue('');

      const userMsg: ChatMessage = {
        id: `u-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        role: 'user',
        text: trimmed,
        language,
      };

      const historyPayload = messages.slice(-8).map((item) => ({
        role: item.role,
        text: item.text,
      }));

      setMessages((prev) => [...prev, userMsg]);
      setIsSending(true);

      try {
        const response = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: trimmed,
            language,
            history: historyPayload,
          }),
        });

        const data = (await response.json().catch(() => ({}))) as {
          reply?: string;
          error?: string;
        };

        if (!response.ok || !data.reply) {
          throw new Error(data.error || t.chat.errorGeneric);
        }

        const assistantMsg: ChatMessage = {
          id: `a-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          role: 'assistant',
          text: data.reply,
          language,
        };

        setMessages((prev) => [...prev, assistantMsg]);

        if (autoSpeak) {
          void playTtsForMessage(assistantMsg.id, assistantMsg.text, language);
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : t.chat.errorGeneric;
        setErrorMsg(msg || t.chat.errorGeneric);
      } finally {
        setIsSending(false);
      }
    },
    [autoSpeak, isSending, language, messages, playTtsForMessage, t.chat.errorGeneric]
  );

  useEffect(() => {
    if (!isOpen || !pendingPrompt || isSending || isRecording || isTranscribing) return;
    const promptToSend = pendingPrompt;
    clearPendingPrompt();
    void sendMessage(promptToSend);
  }, [isOpen, pendingPrompt, isSending, isRecording, isTranscribing, clearPendingPrompt, sendMessage]);

  const transcribeAndSend = useCallback(
    async (blob: Blob, mimeType: string) => {
      setIsTranscribing(true);
      setErrorMsg(null);
      try {
        const dataUrl = await blobToDataUrl(blob);
        const response = await fetch('/api/transcribe', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            audioBase64: dataUrl,
            mimeType: mimeType.split(';')[0] || 'audio/webm',
            language,
          }),
        });

        const data = (await response.json().catch(() => ({}))) as {
          transcript?: string;
          error?: string;
        };

        if (!response.ok || !data.transcript) {
          throw new Error(data.error || t.chat.errorTranscribe);
        }

        setIsTranscribing(false);
        await sendMessage(data.transcript);
      } catch (err) {
        setIsTranscribing(false);
        const msg = err instanceof Error ? err.message : t.chat.errorTranscribe;
        setErrorMsg(msg || t.chat.errorTranscribe);
      }
    },
    [language, sendMessage, t.chat.errorTranscribe]
  );

  const stopRecording = useCallback(() => {
    if (recordTimerRef.current !== null) {
      window.clearTimeout(recordTimerRef.current);
      recordTimerRef.current = null;
    }
    const recorder = mediaRecorderRef.current;
    if (recorder && recorder.state !== 'inactive') {
      recorder.stop();
    }
    setIsRecording(false);
  }, []);

  const startRecording = useCallback(async () => {
    setErrorMsg(null);
    stopAudioPlayback();

    if (
      typeof window === 'undefined' ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === 'undefined'
    ) {
      setErrorMsg(t.chat.errorMicUnsupported);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;
      const mimeType = pickAudioMimeType();
      const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
      mediaRecorderRef.current = recorder;
      audioChunksRef.current = [];

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      recorder.onstop = () => {
        stopMediaTracks();
        const finalMime = recorder.mimeType || mimeType || 'audio/webm';
        const blob = new Blob(audioChunksRef.current, { type: finalMime });
        audioChunksRef.current = [];
        mediaRecorderRef.current = null;
        if (blob.size > 200) {
          void transcribeAndSend(blob, finalMime);
        }
      };

      recorder.start();
      setIsRecording(true);
      recordTimerRef.current = window.setTimeout(() => {
        stopRecording();
      }, MAX_RECORD_MS);
    } catch {
      stopMediaTracks();
      setIsRecording(false);
      setErrorMsg(t.chat.errorMicDenied);
    }
  }, [
    stopAudioPlayback,
    stopMediaTracks,
    stopRecording,
    t.chat.errorMicDenied,
    t.chat.errorMicUnsupported,
    transcribeAndSend,
  ]);

  const handleClear = () => {
    stopAudioPlayback();
    setMessages([]);
    setErrorMsg(null);
    inputRef.current?.focus();
  };

  if (isAdminRoute) {
    return null;
  }

  return (
    <div className="print:hidden">
      {!isOpen && (
        <button
          ref={launcherRef}
          type="button"
          onClick={() => openChat()}
          aria-label={t.chat.launcherAria}
          className="fixed bottom-4 right-4 z-40 inline-flex min-h-[46px] items-center gap-2 rounded-full border border-[#0F2744] bg-[#0F2744] px-4 py-2 text-sm font-semibold text-white shadow-[0_8px_24px_-10px_rgba(15,39,68,0.45)] transition-all duration-150 hover:-translate-y-0.5 hover:bg-[#16365C] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2744] focus-visible:ring-offset-2 sm:bottom-6 sm:right-6 sm:px-4.5"
        >
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/15 text-white">
            <Bot className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
          <span>{t.chat.launcherLabel}</span>
          <span className="h-3.5 w-px bg-white/25" aria-hidden="true" />
          <Mic className="h-3.5 w-3.5 text-white/85" aria-hidden="true" />
        </button>
      )}

      {drawerMounted && (
        <section
          role="dialog"
          aria-label={t.chat.title}
          aria-modal="false"
          className={`${drawerClosing ? 'animate-chat-exit pointer-events-none' : 'animate-chat-enter'} fixed inset-x-3 bottom-3 z-50 flex h-[86dvh] max-h-[min(680px,calc(100dvh-2rem))] flex-col overflow-hidden rounded-xl border border-[#D1CCC2] bg-white shadow-[0_24px_56px_-18px_rgba(15,39,68,0.28)] sm:inset-x-auto sm:bottom-6 sm:right-6 sm:h-[640px] sm:w-[408px]`}
        >
          {/* Header */}
          <div className="flex items-center justify-between gap-2 bg-[#0F2744] px-4 py-3.5 text-white">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/12 text-white">
                <Bot className="h-4.5 w-4.5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <h2 className="truncate font-display text-sm font-semibold leading-tight tracking-[-0.01em] text-white">
                  {t.chat.title}
                </h2>
                <p className="truncate text-[11px] text-white/75">
                  {t.chat.subtitle}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  const next = !autoSpeak;
                  setAutoSpeak(next);
                  if (!next) stopAudioPlayback();
                }}
                title={`${t.chat.autoSpeakLabel}: ${autoSpeak ? t.chat.autoSpeakOn : t.chat.autoSpeakOff}`}
                aria-label={`${t.chat.autoSpeakLabel}: ${autoSpeak ? t.chat.autoSpeakOn : t.chat.autoSpeakOff}`}
                aria-pressed={autoSpeak}
                className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                  autoSpeak
                    ? 'border-[#1B6B50] bg-[#1B6B50] text-white'
                    : 'border-white/20 bg-white/10 text-white hover:bg-white/20'
                }`}
              >
                {autoSpeak ? (
                  <Volume2 className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <VolumeX className="h-4 w-4" aria-hidden="true" />
                )}
              </button>

              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={handleClear}
                  aria-label={t.chat.clearAria}
                  title={t.chat.clearAria}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/20 bg-white/10 text-white transition-colors hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}

              <button
                type="button"
                onClick={closeWidget}
                aria-label={t.chat.closeAria}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/20 bg-white/10 text-white transition-colors hover:bg-white/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Calm disclaimer strip */}
          <div className="flex items-start gap-2 border-b border-[#E5E2DC] bg-[#FAF9F6] px-4 py-2 text-[11px] leading-snug text-[#4E545E]">
            <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#8C5A16]" aria-hidden="true" />
            <span>{t.chat.disclaimer}</span>
          </div>

          {/* Messages */}
          <div
            ref={messagesContainerRef}
            className="flex-1 space-y-3.5 overflow-y-auto bg-[#F5F3EE] px-4 py-3.5"
          >
            {messages.length === 0 && (
              <div className="space-y-3">
                <div className="rounded-xl border border-[#E5E2DC] bg-white p-4">
                  <p className="font-sans text-[11px] font-semibold text-[#1B6B50]">EN · हिंदी · ಕನ್ನಡ</p>
                  <h3 className="mt-1 font-display text-sm font-semibold text-[#1C1F24]">
                    {t.chat.welcomeTitle}
                  </h3>
                  <p className="mt-1 text-xs leading-[1.6] text-[#4E545E]">
                    {t.chat.welcomeBody}
                  </p>
                </div>

                <div className="space-y-1.5">
                  {t.chat.starterPrompts.map((prompt, idx) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => void sendMessage(prompt)}
                      disabled={isSending || isRecording || isTranscribing}
                      className="swiss-tap flex min-h-[42px] w-full items-center gap-3 rounded-lg border border-[#E5E2DC] bg-white px-3.5 py-2.5 text-left text-xs font-medium leading-snug text-[#1C1F24] hover:border-[#C5D0DC] hover:bg-[#EEF2F6] hover:text-[#0F2744] disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2744]"
                    >
                      <span className="shrink-0 font-sans text-[11px] font-semibold text-[#6B727C] tabular-nums">
                        0{idx + 1}
                      </span>
                      <span className="flex-1">{prompt}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((msg) => {
              const isUser = msg.role === 'user';
              const isPlaying = activeAudioId === msg.id;
              const isLoadingAudio = loadingAudioId === msg.id;

              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                >
                  <span className="mb-1 px-1 text-[10px] font-medium text-[#6B727C]">
                    {isUser ? t.chat.userLabel : t.chat.assistantLabel}
                  </span>
                  <div
                    className={`max-w-[90%] break-words rounded-xl px-4 py-2.5 text-sm leading-[1.6] shadow-xs ${
                      isUser
                        ? 'rounded-br-sm bg-[#0F2744] text-white'
                        : 'rounded-bl-sm border border-[#E5E2DC] bg-white text-[#1C1F24]'
                    }`}
                  >
                    {renderMessageText(msg.text)}
                  </div>

                  {!isUser && (
                    <button
                      type="button"
                      onClick={() => void playTtsForMessage(msg.id, msg.text, msg.language)}
                      disabled={isLoadingAudio}
                      className={`mt-1.5 inline-flex min-h-[30px] items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2744] ${
                        isPlaying
                          ? 'border-[#A63A32] bg-[#A63A32] text-white'
                          : 'border-[#E5E2DC] bg-white text-[#3C4149] hover:border-[#D1CCC2] hover:text-[#1C1F24]'
                      }`}
                    >
                      {isLoadingAudio ? (
                        <>
                          <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                          <span>{t.chat.loadingAudioButton}</span>
                        </>
                      ) : isPlaying ? (
                        <>
                          <Square className="h-2.5 w-2.5 fill-current" aria-hidden="true" />
                          <span>{t.chat.stopAudioButton}</span>
                        </>
                      ) : (
                        <>
                          <Volume2 className="h-3 w-3" aria-hidden="true" />
                          <span>{t.chat.listenButton}</span>
                        </>
                      )}
                    </button>
                  )}
                </div>
              );
            })}

            {(isSending || isTranscribing || isRecording) && (
              <div className="flex items-start">
                <div
                  className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-medium shadow-xs ${
                    isRecording
                      ? 'border-[#E6C3C0] bg-[#FBF2F1] text-[#7A2721]'
                      : 'border-[#E5E2DC] bg-white text-[#4E545E]'
                  }`}
                >
                  {isRecording ? (
                    <span className="h-2 w-2 animate-pulse rounded-full bg-[#A63A32]" />
                  ) : (
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-[#0F2744]" aria-hidden="true" />
                  )}
                  <span>
                    {isRecording
                      ? t.chat.micRecordingLabel
                      : isTranscribing
                        ? t.chat.micTranscribingLabel
                        : t.chat.thinkingLabel}
                  </span>
                </div>
              </div>
            )}

            {errorMsg && (
              <div
                role="alert"
                className="rounded-xl border border-[#E6C3C0] bg-[#FBF2F1] px-3.5 py-2.5 text-xs font-medium leading-snug text-[#7A2721]"
              >
                {errorMsg}
              </div>
            )}

            <div ref={scrollEndRef} />
          </div>

          {/* Composer */}
          <form
            onSubmit={(event) => {
              event.preventDefault();
              void sendMessage(inputValue);
            }}
            className="border-t border-[#E5E2DC] bg-white p-3"
          >
            <div className="flex items-end gap-2">
              <button
                type="button"
                onClick={() => (isRecording ? stopRecording() : void startRecording())}
                disabled={isSending || isTranscribing}
                aria-label={isRecording ? t.chat.micStopAria : t.chat.micStartAria}
                aria-pressed={isRecording}
                className={`swiss-tap inline-flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-lg border disabled:opacity-45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2744] ${
                  isRecording
                    ? 'border-[#A63A32] bg-[#A63A32] text-white shadow-sm'
                    : 'border-[#E5E2DC] bg-[#FAF9F6] text-[#1C1F24] hover:border-[#D1CCC2] hover:bg-[#F3F1EC]'
                }`}
              >
                {isRecording ? (
                  <Square className="h-4 w-4 fill-current" aria-hidden="true" />
                ) : (
                  <Mic className="h-4.5 w-4.5" aria-hidden="true" />
                )}
              </button>

              <textarea
                ref={inputRef}
                value={inputValue}
                onChange={(event) => setInputValue(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && !event.shiftKey) {
                    event.preventDefault();
                    void sendMessage(inputValue);
                  }
                }}
                rows={1}
                maxLength={1500}
                disabled={isRecording || isTranscribing}
                placeholder={t.chat.inputPlaceholder}
                aria-label={t.chat.inputAria}
                className="swiss-input min-h-[44px] max-h-28 flex-1 resize-none px-3.5 py-2.5 text-sm text-[#1C1F24] placeholder:text-[#8A857C]"
              />

              <button
                type="submit"
                disabled={!inputValue.trim() || isSending || isRecording || isTranscribing}
                aria-label={t.chat.sendAria}
                className="swiss-btn-primary inline-flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2744]"
              >
                {isSending ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Send className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </form>
        </section>
      )}
    </div>
  );
}
