'use client';

import {
  faDownLeftAndUpRightToCenter,
  faPaperPlane,
  faPlay,
  faRotateRight,
  faSpinner,
  faUpRightAndDownLeftFromCenter,
  faVolumeHigh,
  faVolumeXmark,
  faXmark,
} from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { FormEvent, useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { AssistantIntroOverlay } from '@/components/ai/AssistantIntroOverlay';
import { apiRequest } from '@/lib/api';
import { formatPrice } from '@/lib/format';
import { cn } from '@/lib/utils';

interface RecommendedListing {
  id: string;
  title: string;
  price: number;
  condition: string;
  location: string;
  category: string;
}

interface AiAction {
  type: 'navigate';
  path: string;
  label: string;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  recommendedListings?: RecommendedListing[];
  action?: AiAction;
  isError?: boolean;
}

interface AiChatResponse {
  reply: string;
  recommendedListings: RecommendedListing[];
  action?: AiAction;
}

const AVATAR_SRC = '/images/assistant-avatar.jpg';
const INTRO_SKIP_KEY = 'bechedaw_assistant_intro_skip_until';
const VOICE_MUTE_KEY = 'bechedaw_assistant_voice_muted';
const WELCOME_SPEECH = 'Dear, welcome to Bechedaw.com. Can I help you?';

const WELCOME_MESSAGE: ChatMessage = {
  id: 'welcome',
  role: 'model',
  text: 'Dear, welcome to Bechedaw.com! Can I help you? Ask me to find pre-owned items by budget or category, explain item conditions, or guide you through buying and selling.',
};

const QUICK_PROMPTS = [
  'How does buying work?',
  'How do I become a seller?',
  'Explain item conditions',
];

function shouldSkipIntro(): boolean {
  try {
    const raw = window.localStorage.getItem(INTRO_SKIP_KEY);
    if (!raw) return false;
    return Date.now() < Number(raw);
  } catch {
    return false;
  }
}

export function BechedawAssistant() {
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [showIntro, setShowIntro] = useState(false);
  const [hasPlayedIntro, setHasPlayedIntro] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [voiceMuted, setVoiceMuted] = useState(false);

  const [messages, setMessages] = useState<ChatMessage[]>([WELCOME_MESSAGE]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    try {
      setVoiceMuted(window.localStorage.getItem(VOICE_MUTE_KEY) === 'true');
    } catch {
      // Ignore storage errors
    }
  }, []);

  useEffect(() => {
    if (open) {
      endRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, open, sending]);

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const speakGreeting = useCallback(
    (forceMuteState?: boolean) => {
      const muted = forceMuteState ?? voiceMuted;
      if (muted) return;
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
      try {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(WELCOME_SPEECH);
        utterance.rate = 0.96;
        utterance.pitch = 1.0;
        utterance.lang = 'en-US';
        window.speechSynthesis.speak(utterance);
      } catch {
        // Ignore synthesis restrictions
      }
    },
    [voiceMuted],
  );

  const finishIntroAndOpenChat = useCallback(() => {
    setHasPlayedIntro(true);
    setShowIntro(false);
    setOpen(true);
    speakGreeting();
  }, [speakGreeting]);

  function handleLauncherClick() {
    if (open) {
      setOpen(false);
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      return;
    }

    if (hasPlayedIntro || shouldSkipIntro()) {
      setOpen(true);
      if (!hasPlayedIntro) {
        setHasPlayedIntro(true);
        speakGreeting();
      }
      return;
    }

    setShowIntro(true);
  }

  function handleSkipForDays(days: number) {
    try {
      const skipUntil = Date.now() + days * 24 * 60 * 60 * 1000;
      window.localStorage.setItem(INTRO_SKIP_KEY, String(skipUntil));
      toast.success(`Intro animation skipped for ${days} day${days === 1 ? '' : 's'}.`);
    } catch {
      // Ignore storage errors
    }
    finishIntroAndOpenChat();
  }

  function handleReplayIntro() {
    setOpen(false);
    setShowIntro(true);
  }

  function handleToggleMute() {
    setVoiceMuted((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(VOICE_MUTE_KEY, String(next));
      } catch {
        // Ignore storage errors
      }
      if (next && typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      return next;
    });
  }

  async function sendMessage(rawText: string) {
    const text = rawText.trim();
    if (!text || sending) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text,
    };

    const history = messages
      .filter((msg) => msg.id !== 'welcome' && !msg.isError)
      .slice(-12)
      .map((msg) => ({ role: msg.role, text: msg.text }));

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setSending(true);

    try {
      const res = await apiRequest<AiChatResponse>('/ai/chat', {
        method: 'POST',
        body: JSON.stringify({ message: text, history, currentPath: pathname || '/' }),
      });

      const action = res.data?.action;
      const assistantMsg: ChatMessage = {
        id: `m-${Date.now()}`,
        role: 'model',
        text: res.data?.reply || 'I could not generate a response right now. Please try again.',
        recommendedListings: res.data?.recommendedListings || [],
        action,
      };
      setMessages((prev) => [...prev, assistantMsg]);

      if (action?.type === 'navigate' && action.path) {
        const cleanPath = action.path.split('?')[0].split('#')[0];
        const isSafePublic =
          cleanPath === '/' ||
          cleanPath === '/listings' ||
          cleanPath === '/categories' ||
          cleanPath === '/wishlist' ||
          cleanPath === '/about' ||
          cleanPath === '/contact' ||
          cleanPath === '/become-seller' ||
          cleanPath === '/checkout' ||
          /^\/listings\/[a-f0-9]{24}$/i.test(cleanPath) ||
          /^\/categories\/[a-f0-9]{24}$/i.test(cleanPath);

        if (isSafePublic) {
          router.push(action.path);
        }
      }
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: 'model',
          text:
            err instanceof Error
              ? err.message
              : 'Unable to reach Bechedaw Assistant right now. Please try again.',
          isError: true,
        },
      ]);
    } finally {
      setSending(false);
    }
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    void sendMessage(input);
  }

  function handleReset() {
    if (sending) return;
    setMessages([WELCOME_MESSAGE]);
    setInput('');
    setHasPlayedIntro(false);
    if (!shouldSkipIntro()) {
      setOpen(false);
      setShowIntro(true);
    } else {
      setHasPlayedIntro(true);
      speakGreeting();
    }
  }

  return (
    <>
      {showIntro && (
        <AssistantIntroOverlay
          avatarSrc={AVATAR_SRC}
          onComplete={finishIntroAndOpenChat}
          onSkipForDays={handleSkipForDays}
        />
      )}

      <div className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] right-4 z-40 print:hidden sm:bottom-5 sm:right-5">
        {open && (
          <section
            aria-label="Bechedaw Assistant chat"
            className={cn(
              'fixed inset-x-3 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] flex flex-col border border-border-dark bg-surface shadow-2xl transition-all duration-300 sm:static sm:inset-auto sm:mb-3',
              expanded
                ? 'h-[72dvh] sm:h-[78dvh] sm:w-[min(680px,calc(100vw-2.5rem))]'
                : 'h-[min(480px,68dvh)] sm:h-[min(500px,75dvh)] sm:w-[370px]',
            )}
          >
            <header className="flex items-center justify-between gap-2 border-b border-border bg-surface-dark px-3.5 py-2.5 text-white">
              <div className="flex min-w-0 items-center gap-2.5">
                <img
                  src={AVATAR_SRC}
                  alt="Bechedaw Assistant"
                  className="h-9 w-9 shrink-0 rounded-full object-cover object-top ring-2 ring-brand"
                />
                <div className="min-w-0">
                  <h2 className="truncate text-sm font-medium tracking-wide">
                    Bechedaw Assistant
                  </h2>
                  <p className="text-[10px] uppercase tracking-widest text-white/70">
                    Online · AI Guide
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-0.5">
                <button
                  type="button"
                  onClick={handleToggleMute}
                  aria-label={voiceMuted ? 'Unmute voice greeting' : 'Mute voice greeting'}
                  title={voiceMuted ? 'Unmute voice' : 'Mute voice'}
                  className="flex h-8 w-8 items-center justify-center text-white/80 transition-colors hover:text-white"
                >
                  <FontAwesomeIcon
                    icon={voiceMuted ? faVolumeXmark : faVolumeHigh}
                    className="h-3.5 w-3.5"
                  />
                </button>
                <button
                  type="button"
                  onClick={handleReplayIntro}
                  aria-label="Replay intro animation"
                  title="Replay intro"
                  className="flex h-8 w-8 items-center justify-center text-white/80 transition-colors hover:text-white"
                >
                  <FontAwesomeIcon icon={faPlay} className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  onClick={() => setExpanded((prev) => !prev)}
                  aria-label={expanded ? 'Shrink chat window' : 'Expand chat window'}
                  title={expanded ? 'Compact view' : 'Expand view'}
                  className="flex h-8 w-8 items-center justify-center text-white/80 transition-colors hover:text-white"
                >
                  <FontAwesomeIcon
                    icon={
                      expanded
                        ? faDownLeftAndUpRightToCenter
                        : faUpRightAndDownLeftFromCenter
                    }
                    className="h-3.5 w-3.5"
                  />
                </button>
                <button
                  type="button"
                  onClick={handleReset}
                  aria-label="Reset conversation"
                  title="Reset chat"
                  className="flex h-8 w-8 items-center justify-center text-white/80 transition-colors hover:text-white"
                >
                  <FontAwesomeIcon icon={faRotateRight} className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={handleLauncherClick}
                  aria-label="Close assistant"
                  className="flex h-8 w-8 items-center justify-center text-white/80 transition-colors hover:text-white"
                >
                  <FontAwesomeIcon icon={faXmark} className="h-4 w-4" />
                </button>
              </div>
            </header>

            <div className="flex-1 space-y-3 overflow-y-auto bg-surface-gray/35 p-4">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={cn(
                    'flex gap-2',
                    msg.role === 'user' ? 'justify-end' : 'items-start justify-start',
                  )}
                >
                  {msg.role === 'model' && (
                    <img
                      src={AVATAR_SRC}
                      alt="Assistant"
                      className="mt-0.5 h-7 w-7 shrink-0 rounded-full object-cover object-top ring-1 ring-border"
                    />
                  )}

                  <div
                    className={cn(
                      'flex max-w-[85%] flex-col gap-2',
                      msg.role === 'user' ? 'items-end' : 'items-start',
                    )}
                  >
                    <div
                      className={cn(
                        'whitespace-pre-wrap rounded-[2px] px-3.5 py-2.5 text-xs leading-relaxed sm:text-[13px]',
                        msg.role === 'user'
                          ? 'bg-brand text-white'
                          : msg.isError
                            ? 'border border-red-200 bg-red-50 text-red-700 dark:border-red-800/60 dark:bg-red-950/50 dark:text-red-300'
                            : 'border border-border bg-surface text-ink',
                      )}
                    >
                      {msg.text}
                    </div>

                    {msg.action && (
                      <Link
                        href={msg.action.path}
                        className="inline-flex items-center gap-1.5 rounded-[2px] border border-brand/30 bg-brand-soft px-2.5 py-1 text-[11px] font-medium text-brand hover:bg-brand hover:text-white"
                      >
                        {msg.action.label} →
                      </Link>
                    )}

                    {msg.recommendedListings && msg.recommendedListings.length > 0 && (
                      <div className="w-full space-y-1.5">
                        {msg.recommendedListings.map((item) => (
                          <Link
                            key={item.id}
                            href={`/listings/${item.id}`}
                            className="block rounded-[2px] border border-border bg-surface px-3 py-2 transition-colors hover:border-brand"
                          >
                            <p className="truncate text-xs font-medium text-ink">{item.title}</p>
                            <div className="mt-1 flex items-center justify-between gap-2 text-[11px]">
                              <span className="font-semibold text-brand">
                                {formatPrice(item.price)}
                              </span>
                              <span className="truncate capitalize text-muted">
                                {item.condition.replace('-', ' ')} · {item.location}
                              </span>
                            </div>
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}

              {messages.length === 1 && !sending && (
                <div className="flex flex-wrap gap-1.5 pl-9 pt-1">
                  {QUICK_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => void sendMessage(prompt)}
                      className="rounded-[2px] border border-border bg-surface px-2.5 py-1.5 text-[11px] text-ink-soft transition-colors hover:border-brand hover:text-brand"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              )}

              {sending && (
                <div className="flex items-center gap-2 pl-9 text-xs text-muted">
                  <FontAwesomeIcon
                    icon={faSpinner}
                    className="h-3.5 w-3.5 animate-spin text-brand"
                  />
                  Thinking...
                </div>
              )}

              <div ref={endRef} />
            </div>

            <form
              onSubmit={handleSubmit}
              className="flex items-center gap-2 border-t border-border bg-surface p-2.5"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                maxLength={1000}
                placeholder="Ask about items, prices, or selling..."
                className="h-10 min-w-0 flex-1 rounded-[2px] border border-border px-3 text-xs text-ink outline-none focus:border-brand"
              />
              <button
                type="submit"
                disabled={!input.trim() || sending}
                aria-label="Send message"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[2px] bg-brand text-white transition-colors hover:bg-brand-hover disabled:opacity-45"
              >
                <FontAwesomeIcon icon={faPaperPlane} className="h-3.5 w-3.5" />
              </button>
            </form>
          </section>
        )}

        <button
          type="button"
          onClick={handleLauncherClick}
          aria-label={open ? 'Close Bechedaw Assistant' : 'Open Bechedaw Assistant'}
          className="ml-auto flex items-center gap-2 rounded-full border-2 border-brand bg-surface-dark p-0.5 text-xs font-medium uppercase tracking-wider text-white shadow-lg transition-transform hover:scale-[1.03] sm:py-1 sm:pl-1 sm:pr-4"
        >
          <span className="relative flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full">
            <img
              src={AVATAR_SRC}
              alt="Assistant"
              className="relative h-full w-full rounded-full object-cover object-top"
            />
          </span>
          <span className="hidden sm:inline">{open ? 'Close' : 'Assistant'}</span>
        </button>
      </div>
    </>
  );
}
