'use client';

import {
  faComments,
  faPaperPlane,
  faRotateRight,
  faSpinner,
  faXmark,
} from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import Link from 'next/link';
import { FormEvent, useEffect, useRef, useState } from 'react';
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

interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  recommendedListings?: RecommendedListing[];
  isError?: boolean;
}

interface AiChatResponse {
  reply: string;
  recommendedListings: RecommendedListing[];
}

const WELCOME_MESSAGE: ChatMessage = {
  id: 'welcome',
  role: 'model',
  text: 'Hi! I am Bechedaw Assistant. Ask me to find pre-owned items by budget or category, explain item conditions, or guide you through buying and selling.',
};

const QUICK_PROMPTS = [
  'How does buying work?',
  'How do I become a seller?',
  'Explain item conditions',
];

export function BechedawAssistant() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([WELCOME_MESSAGE]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (open) {
      endRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, open, sending]);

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
        body: JSON.stringify({ message: text, history }),
      });

      const assistantMsg: ChatMessage = {
        id: `m-${Date.now()}`,
        role: 'model',
        text: res.data?.reply || 'I could not generate a response right now. Please try again.',
        recommendedListings: res.data?.recommendedListings || [],
      };
      setMessages((prev) => [...prev, assistantMsg]);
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
  }

  return (
    <div className="fixed bottom-5 right-5 z-40 print:hidden">
      {open && (
        <section
          aria-label="Bechedaw Assistant chat"
          className="mb-3 flex h-[500px] max-h-[75vh] w-[calc(100vw-2.5rem)] max-w-[360px] flex-col border border-border-dark bg-surface shadow-lg"
        >
          <header className="flex items-center justify-between border-b border-border bg-ink px-4 py-3 text-white">
            <div className="min-w-0">
              <h2 className="truncate text-sm font-medium tracking-wide">Bechedaw Assistant</h2>
              <p className="text-[10px] uppercase tracking-widest text-white/70">
                AI Shopping Guide
              </p>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleReset}
                aria-label="Reset conversation"
                title="Reset conversation"
                className="flex h-8 w-8 items-center justify-center text-white/80 transition-colors hover:text-white"
              >
                <FontAwesomeIcon icon={faRotateRight} className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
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
                  'flex flex-col gap-2',
                  msg.role === 'user' ? 'items-end' : 'items-start',
                )}
              >
                <div
                  className={cn(
                    'max-w-[88%] whitespace-pre-wrap rounded-[2px] px-3.5 py-2.5 text-xs leading-relaxed',
                    msg.role === 'user'
                      ? 'bg-brand text-white'
                      : msg.isError
                        ? 'border border-red-200 bg-red-50 text-red-700'
                        : 'border border-border bg-surface text-ink',
                  )}
                >
                  {msg.text}
                </div>

                {msg.recommendedListings && msg.recommendedListings.length > 0 && (
                  <div className="w-full max-w-[92%] space-y-1.5">
                    {msg.recommendedListings.map((item) => (
                      <Link
                        key={item.id}
                        href={`/listings/${item.id}`}
                        onClick={() => setOpen(false)}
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
            ))}

            {messages.length === 1 && !sending && (
              <div className="flex flex-wrap gap-1.5 pt-1">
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
              <div className="flex items-center gap-2 text-xs text-muted">
                <FontAwesomeIcon icon={faSpinner} className="h-3.5 w-3.5 animate-spin text-brand" />
                Thinking...
              </div>
            )}

            <div ref={endRef} />
          </div>

          <form onSubmit={handleSubmit} className="flex items-center gap-2 border-t border-border bg-surface p-2.5">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              maxLength={1000}
              placeholder="Ask about items, prices, or selling..."
              className="h-9 min-w-0 flex-1 rounded-[2px] border border-border px-3 text-xs text-ink outline-none focus:border-brand"
            />
            <button
              type="submit"
              disabled={!input.trim() || sending}
              aria-label="Send message"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[2px] bg-brand text-white transition-colors hover:bg-brand-hover disabled:opacity-45"
            >
              <FontAwesomeIcon icon={faPaperPlane} className="h-3.5 w-3.5" />
            </button>
          </form>
        </section>
      )}

      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={open ? 'Close Bechedaw Assistant' : 'Open Bechedaw Assistant'}
        className="ml-auto flex h-12 items-center gap-2 rounded-[2px] bg-brand px-4 text-xs font-medium uppercase tracking-wider text-white shadow-md transition-colors hover:bg-brand-hover"
      >
        <FontAwesomeIcon icon={open ? faXmark : faComments} className="h-4 w-4" />
        <span className="hidden sm:inline">{open ? 'Close' : 'Assistant'}</span>
      </button>
    </div>
  );
}
