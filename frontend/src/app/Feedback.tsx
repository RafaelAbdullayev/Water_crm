import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Send, Phone, Mail, CheckCircle2 } from 'lucide-react';
import AppShell from './AppShell';
import { Button, Card, Field, inputClass } from './ui';
import { useSettings, telHref } from './settings';

/**
 * Обратная связь: короткая форма и запасные способы связи.
 *
 * После отправки не сбрасываем экран в исходное состояние, а показываем
 * подтверждение: иначе человек не понимает, ушло сообщение или нет,
 * и отправляет его второй раз.
 */

const MAX_TEXT = 2000;

function Feedback() {
  const settings = useSettings();
  const [form, setForm] = useState({ name: '', phone: '', text: '' });
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem('user');
    if (!saved) return;
    try {
      const user = JSON.parse(saved);
      setForm((current) => ({
        ...current,
        name: user.full_name || user.username || current.name,
        phone: user.phone || current.phone,
      }));
    } catch {
      /* испорченная запись о пользователе не должна ломать форму */
    }
  }, []);

  const submit = async () => {
    const text = form.text.trim();
    if (!text) {
      toast.error('Напишите сообщение');
      return;
    }

    setSending(true);
    try {
      const token = localStorage.getItem('access_token');
      const response = await fetch('/api/feedback', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          text,
          name: form.name.trim() || undefined,
          phone: form.phone.trim() || undefined,
        }),
      });

      if (!response.ok) {
        const problem = await response.json().catch(() => null);
        toast.error(problem?.detail || 'Не удалось отправить сообщение');
        return;
      }

      setSent(true);
      setForm((current) => ({ ...current, text: '' }));
    } catch {
      toast.error('Сервер не отвечает. Попробуйте ещё раз или позвоните нам.');
    } finally {
      setSending(false);
    }
  };

  return (
    <AppShell title="Обратная связь">
      <div className="px-4 py-4 space-y-4">
        {sent ? (
          <Card className="p-6 text-center">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-emerald-50 flex items-center justify-center">
              <CheckCircle2 className="w-7 h-7 text-emerald-500" />
            </div>
            <p className="mt-4 font-semibold text-ink">Сообщение отправлено</p>
            <p className="mt-1 text-sm text-ink-muted leading-relaxed">
              Мы прочитаем его и ответим в рабочее время
              {settings.work_hours ? ` (${settings.work_hours.toLowerCase()})` : ''}.
            </p>
            <Button tone="soft" className="mt-5" onClick={() => setSent(false)}>
              Написать ещё
            </Button>
          </Card>
        ) : (
          <Card className="p-4 space-y-3">
            <p className="text-sm text-ink-muted leading-relaxed">
              Вопрос, пожелание или замечание — напишите, мы читаем всё.
            </p>

            <Field label="Ваше имя">
              <input
                className={inputClass}
                value={form.name}
                autoComplete="name"
                onChange={(event) => setForm({ ...form, name: event.target.value })}
                placeholder="Как к вам обращаться"
              />
            </Field>

            <Field label="Телефон" hint="Чтобы мы могли перезвонить">
              <input
                className={inputClass}
                value={form.phone}
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                onChange={(event) => setForm({ ...form, phone: event.target.value })}
                placeholder="+7 900 000-00-00"
              />
            </Field>

            <Field label="Сообщение" hint={`${form.text.length} из ${MAX_TEXT} символов`}>
              <textarea
                className={`${inputClass} min-h-[140px] py-3 resize-y`}
                value={form.text}
                maxLength={MAX_TEXT}
                onChange={(event) => setForm({ ...form, text: event.target.value })}
                placeholder="Расскажите, что случилось или что хотелось бы улучшить"
              />
            </Field>

            <Button size="lg" full onClick={submit} disabled={sending}>
              <Send className="w-4 h-4" />
              {sending ? 'Отправляю…' : 'Отправить'}
            </Button>
          </Card>
        )}

        {/* Быстрые способы связи — кому-то проще голосом */}
        <div className="grid grid-cols-2 gap-3">
          {settings.phone_main && (
            <a href={telHref(settings.phone_main)}>
              <Card className="p-4 h-full flex flex-col gap-2">
                <div className="w-10 h-10 rounded-xl bg-brand-50 flex items-center justify-center">
                  <Phone className="w-5 h-5 text-brand-600" />
                </div>
                <p className="text-sm font-semibold text-ink">Позвонить</p>
                <p className="text-xs text-ink-muted break-all">{settings.phone_main}</p>
              </Card>
            </a>
          )}
          {settings.email && (
            <a href={`mailto:${settings.email}`}>
              <Card className="p-4 h-full flex flex-col gap-2">
                <div className="w-10 h-10 rounded-xl bg-brand-50 flex items-center justify-center">
                  <Mail className="w-5 h-5 text-brand-600" />
                </div>
                <p className="text-sm font-semibold text-ink">Написать письмо</p>
                <p className="text-xs text-ink-muted break-all leading-snug">{settings.email}</p>
              </Card>
            </a>
          )}
        </div>
      </div>
    </AppShell>
  );
}

export default Feedback;
