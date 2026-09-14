import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Share, X, Plus, Smartphone } from 'lucide-react';

/**
 * Предложение сохранить сайт на экран телефона.
 *
 * Способ установки у систем разный, поэтому и подсказка разная:
 * Android умеет показывать своё окно установки (браузер сам сообщает
 * о такой возможности), а iPhone — нет, там нужно провести человека
 * по шагам «Поделиться → На экран Домой».
 *
 * Показываем не сразу: сначала пусть посмотрит сайт. И только один раз —
 * отказ запоминаем, чтобы не надоедать при каждом заходе.
 */

const DISMISSED_KEY = 'install_hint_dismissed';
const SHOW_AFTER_MS = 20_000;

type Prompt = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

function isStandalone() {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    // у Safari своё, нестандартное свойство
    (window.navigator as unknown as { standalone?: boolean }).standalone === true
  );
}

function isIos() {
  return /iphone|ipad|ipod/i.test(window.navigator.userAgent);
}

function InstallHint() {
  const [visible, setVisible] = useState(false);
  const [prompt, setPrompt] = useState<Prompt | null>(null);

  useEffect(() => {
    // Уже открыто как приложение или человек отказался — молчим
    if (isStandalone() || localStorage.getItem(DISMISSED_KEY)) return;
    if (!window.matchMedia('(max-width: 767px)').matches) return;

    const onPrompt = (event: Event) => {
      // Иначе Chrome покажет своё окно тогда, когда сочтёт нужным
      event.preventDefault();
      setPrompt(event as Prompt);
    };
    window.addEventListener('beforeinstallprompt', onPrompt);

    const timer = window.setTimeout(() => setVisible(true), SHOW_AFTER_MS);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.clearTimeout(timer);
    };
  }, []);

  const close = () => {
    localStorage.setItem(DISMISSED_KEY, '1');
    setVisible(false);
  };

  const install = async () => {
    if (!prompt) return;
    await prompt.prompt();
    await prompt.userChoice;
    close();
  };

  if (!visible) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ y: 80, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 80, opacity: 0 }}
        transition={{ duration: 0.3, ease: 'easeOut' }}
        className="md:hidden fixed inset-x-3 z-[80] bottom-[calc(64px+env(safe-area-inset-bottom))]
                   rounded-2xl bg-white shadow-xl border border-gray-200 p-4"
        role="dialog"
        aria-label="Установка приложения"
      >
        <button
          type="button"
          onClick={close}
          aria-label="Закрыть"
          className="absolute top-2 right-2 p-2 text-gray-400 active:text-gray-600"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-start gap-3">
          <div className="w-10 h-10 shrink-0 rounded-xl bg-sky-500/10 flex items-center justify-center">
            <Smartphone className="w-5 h-5 text-sky-600" />
          </div>
          <div className="min-w-0">
            <p className="font-semibold text-gray-800">Держите нас под рукой</p>

            {prompt ? (
              <>
                <p className="text-sm text-gray-600 mt-0.5">
                  Добавим значок на экран телефона — заказывать воду будет в одно касание.
                </p>
                <button
                  type="button"
                  onClick={install}
                  className="mt-3 w-full min-h-[44px] rounded-xl bg-sky-600 text-white font-medium active:bg-sky-700"
                >
                  Добавить на экран
                </button>
              </>
            ) : isIos() ? (
              <>
                <p className="text-sm text-gray-600 mt-0.5">
                  Сохраните сайт на экран «Домой» — откроется как приложение, без адресной строки:
                </p>
                <ol className="text-sm text-gray-600 mt-2 space-y-1.5">
                  <li className="flex items-center gap-2">
                    <Share className="w-4 h-4 text-sky-600 shrink-0" />
                    нажмите «Поделиться» внизу Safari
                  </li>
                  <li className="flex items-center gap-2">
                    <Plus className="w-4 h-4 text-sky-600 shrink-0" />
                    выберите «На экран „Домой“»
                  </li>
                </ol>
              </>
            ) : (
              <p className="text-sm text-gray-600 mt-0.5">
                Откройте меню браузера и выберите «Добавить на главный экран» —
                сайт появится значком рядом с приложениями.
              </p>
            )}
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}

export default InstallHint;
