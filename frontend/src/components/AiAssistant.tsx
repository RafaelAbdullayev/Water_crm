import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { X, Send, RotateCcw } from 'lucide-react';
import RobotIcon from './RobotIcon';
import WalkingRobot from './WalkingRobot';

/**
 * Чат с помощником.
 *
 * Ответы приходят с сервера. Перед показом ответа держим индикатор
 * набора текста — без паузы мгновенный ответ выглядит как автомат,
 * а с паузой переписка воспринимается живой.
 */

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

const STORAGE_KEY = 'assistant_chat';
const MAX_STORED = 30;

const GREETING: Message = {
  role: 'assistant',
  content: 'Здравствуйте! Подскажу по ценам, доставке, оплате и заказу. О чём рассказать?',
};

function AiAssistant() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([GREETING]);
  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [hint, setHint] = useState(false);

  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  // точка на экране, из которой раскрывается окно, — голова робота
  const [origin, setOrigin] = useState<{ x: number; y: number } | null>(null);

  /**
   * Ставим точку роста окна в голову робота.
   *
   * transform-origin задаётся относительно самого окна, а не экрана,
   * поэтому координаты головы нужно перевести в систему окна.
   *
   * Измеряем до анимации и только потом её включаем: пока окно сжато
   * до 0.18, getBoundingClientRect возвращает размеры уже сжатой
   * коробки, и точка роста уезжала на середину экрана.
   */
  useLayoutEffect(() => {
    const panel = panelRef.current;
    if (!open || !panel) return;

    panel.classList.remove('chat-grow');

    if (origin) {
      const box = panel.getBoundingClientRect();
      panel.style.transformOrigin = `${(origin.x - box.left).toFixed(0)}px ${(origin.y - box.top).toFixed(0)}px`;
    }

    void panel.offsetWidth; // перезапуск анимации после измерения
    panel.classList.add('chat-grow');
  }, [open, origin]);

  // восстановление переписки
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length) setMessages(parsed);
      }
    } catch {
      // повреждённая запись — начинаем с приветствия
    }

    fetch('/api/assistant/suggestions')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d?.suggestions && setSuggestions(d.suggestions))
      .catch(() => {
        // подсказки не обязательны
      });
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-MAX_STORED)));
    } catch {
      // переполнение хранилища не должно ломать чат
    }
  }, [messages]);

  // всплывающая подсказка у кнопки — один раз за посещение
  useEffect(() => {
    if (sessionStorage.getItem('assistant_hint')) return;
    const timer = setTimeout(() => {
      setHint(true);
      sessionStorage.setItem('assistant_hint', '1');
      setTimeout(() => setHint(false), 7000);
    }, 4000);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, typing, open]);

  // закрытие по Esc и запрет прокрутки страницы под окном на телефоне
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    const narrow = window.matchMedia('(max-width: 639px)').matches;
    const prev = document.body.style.overflow;
    if (narrow) document.body.style.overflow = 'hidden';
    setTimeout(() => inputRef.current?.focus(), 250);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [open]);

  const send = async (text: string) => {
    const question = text.trim();
    if (!question || typing) return;

    const next = [...messages, { role: 'user' as const, content: question }];
    setMessages(next);
    setInput('');
    setTyping(true);

    const startedAt = Date.now();

    let answer = '';
    try {
      const response = await fetch('/api/assistant/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: question,
          history: next.slice(-10).map((m) => ({ role: m.role, content: m.content })),
        }),
      });

      if (response.ok) {
        answer = (await response.json()).answer;
      } else if (response.status === 429) {
        answer = 'Слишком много сообщений подряд — подождите минуту, пожалуйста.';
      } else {
        answer = 'Не получилось получить ответ. Попробуйте ещё раз или позвоните нам.';
      }
    } catch {
      answer = 'Похоже, пропала связь. Проверьте интернет и напишите ещё раз.';
    }

    // пауза «оператор печатает»: чем длиннее ответ, тем дольше,
    // но не дольше полутора секунд, чтобы не раздражать ожиданием
    const thinking = Math.min(1500, 400 + answer.length * 6);
    const passed = Date.now() - startedAt;
    if (passed < thinking) {
      await new Promise((resolve) => setTimeout(resolve, thinking - passed));
    }

    setTyping(false);
    setMessages((prev) => [...prev, { role: 'assistant', content: answer }]);
  };

  const reset = () => {
    setMessages([GREETING]);
    localStorage.removeItem(STORAGE_KEY);
  };

  const showSuggestions = messages.length <= 1 && suggestions.length > 0;

  return (
    <>
      {/* ===== РОБОТ ХОДИТ ПО НИЗУ СТРАНИЦЫ ===== */}
      {!open && (
        <WalkingRobot
          onOpen={(from) => {
            setOrigin(from);
            setOpen(true);
          }}
          hint={hint ? 'Здравствуйте! Задайте вопрос — отвечу сразу.' : undefined}
        />
      )}

      {/* ===== ОКНО ЧАТА ===== */}
      {open && (
        <div className="fixed inset-0 z-[70] sm:inset-auto sm:right-6 sm:bottom-6">
          {/* затемнение только на телефоне: на компьютере страница остаётся видимой */}
          <div className="absolute inset-0 bg-black/40 sm:hidden" onClick={() => setOpen(false)} />

          <style>{`
            @keyframes chat-grow {
              from { transform: scale(.18); opacity: 0; }
              to   { transform: scale(1);   opacity: 1; }
            }
            .chat-grow { animation: chat-grow .3s cubic-bezier(.2,.9,.3,1.1) both; }
            @media (prefers-reduced-motion: reduce) {
              .chat-grow { animation: none; }
            }
          `}</style>

          <div
            ref={panelRef}
            /* класс chat-grow добавляется в коде после замера — см. useLayoutEffect выше */
            className="absolute inset-x-0 bottom-0 top-0 flex flex-col bg-white shadow-2xl
              sm:relative sm:h-[560px] sm:max-h-[calc(100vh-6rem)] sm:w-[380px] sm:rounded-3xl sm:border sm:border-gray-200"
          >
            {/* шапка */}
            <div className="flex shrink-0 items-center gap-3 rounded-t-none bg-gradient-to-r from-blue-600 to-cyan-500 px-4 py-3 text-white sm:rounded-t-3xl">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/20">
                <RobotIcon className="h-8 w-8" pose="idle" />
              </div>

              <div className="min-w-0 grow">
                <div className="font-semibold leading-tight">Помощник</div>
                <div className="flex items-center gap-1.5 text-xs text-white/85">
                  <span className="h-2 w-2 rounded-full bg-green-300" />
                  Отвечает сразу
                </div>
              </div>

              <button
                onClick={reset}
                aria-label="Очистить переписку"
                title="Очистить переписку"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition hover:bg-white/15 active:scale-95"
              >
                <RotateCcw className="h-5 w-5" />
              </button>
              <button
                onClick={() => setOpen(false)}
                aria-label="Закрыть чат"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition hover:bg-white/15 active:scale-95"
              >
                <X className="h-6 w-6" />
              </button>
            </div>

            {/* переписка */}
            <div className="grow space-y-3 overflow-y-auto bg-gray-50 px-4 py-4">
              {messages.map((message, index) => (
                <div key={index} className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  {message.role === 'assistant' && (
                    <div className="mr-2 mt-auto flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-cyan-500 text-white">
                      <RobotIcon className="h-6 w-6" pose="idle" />
                    </div>
                  )}

                  <div
                    className={`max-w-[78%] whitespace-pre-line rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                      message.role === 'user'
                        ? 'rounded-br-md bg-blue-600 text-white'
                        : 'rounded-bl-md border border-gray-200 bg-white text-gray-800'
                    }`}
                  >
                    {message.content}
                  </div>
                </div>
              ))}

              {typing && (
                <div className="flex justify-start">
                  <div className="mr-2 mt-auto flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-cyan-500 text-white">
                    {/* пока помощник печатает, показываем, что он пьёт воду */}
                    <RobotIcon className="h-6 w-6" pose="drink" />
                  </div>
                  <div className="rounded-2xl rounded-bl-md border border-gray-200 bg-white px-4 py-3">
                    <div className="flex gap-1">
                      {[0, 1, 2].map((i) => (
                        <span
                          key={i}
                          className="h-2 w-2 animate-bounce rounded-full bg-gray-400 motion-reduce:animate-none"
                          style={{ animationDelay: `${i * 0.15}s` }}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {showSuggestions && (
                <div className="space-y-2 pt-2">
                  <div className="text-xs text-gray-400">Частые вопросы:</div>
                  {suggestions.map((s) => (
                    <button
                      key={s}
                      onClick={() => send(s)}
                      className="block w-full min-h-[44px] rounded-2xl border border-blue-200 bg-white px-4 text-left text-sm
                        text-blue-600 transition hover:bg-blue-50 active:scale-[0.98]"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              )}

              <div ref={bottomRef} />
            </div>

            {/* поле ввода */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                send(input);
              }}
              className="flex shrink-0 items-center gap-2 border-t border-gray-200 bg-white px-3 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:rounded-b-3xl"
            >
              <input
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Напишите вопрос…"
                maxLength={1000}
                enterKeyHint="send"
                className="min-h-[44px] grow rounded-full border border-gray-300 px-4 text-sm outline-none
                  focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
              />
              <button
                type="submit"
                disabled={!input.trim() || typing}
                aria-label="Отправить"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-blue-600 text-white
                  transition hover:bg-blue-700 active:scale-95 disabled:opacity-40"
              >
                <Send className="h-5 w-5" />
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export default AiAssistant;
