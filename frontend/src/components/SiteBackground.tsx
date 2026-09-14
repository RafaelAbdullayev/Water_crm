import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';

/**
 * Картинка фона сайта, загруженная через админку.
 *
 * Пока картинки нет, компонент ничего не рисует и сайт выглядит как
 * прежде — фоном служит градиент из CSS. Как только картинка задана,
 * градиент отключается (класс на <html>), а под содержимым появляется
 * этот слой.
 *
 * Поверх картинки лежит белая вуаль: без неё текст на пёстром фоне
 * читается плохо. Её плотность задаётся в админке.
 */

type Background = {
  image: string;
  mode: string;
  dim: number;
};

function SiteBackground() {
  const { pathname } = useLocation();
  const [bg, setBg] = useState<Background | null>(null);

  useEffect(() => {
    let cancelled = false;

    fetch('/api/admin/settings/public')
      .then((response) => (response.ok ? response.json() : null))
      .then((data) => {
        if (cancelled || !data) return;
        setBg({
          image: (data.background_image || '').trim(),
          mode: data.background_mode || 'hero',
          dim: Number(data.background_dim ?? 55),
        });
      })
      .catch(() => {
        /* фон — украшение: если настройки не пришли, просто остаётся градиент */
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // В админке своё оформление, картинка клиента там только мешает.
  // Режим «первый экран» рисует не этот слой, а сама главная страница.
  const active =
    Boolean(bg?.image) && bg?.mode !== 'hero' && !pathname.startsWith('/admin');

  useEffect(() => {
    document.documentElement.classList.toggle('has-bg-image', active);
    return () => document.documentElement.classList.remove('has-bg-image');
  }, [active]);

  if (!active || !bg) return null;

  const veil = Math.min(95, Math.max(0, Number.isFinite(bg.dim) ? bg.dim : 55)) / 100;
  const contained = bg.mode === 'corner';

  return (
    <div className="site-bg" aria-hidden="true">
      <div
        className="absolute inset-0"
        style={{
          backgroundImage: `url(${bg.image})`,
          // «В углу» не обрезает картинку: предмет целиком виден,
          // а «на весь экран» заполняет площадь и подрезает края.
          backgroundSize: contained ? 'contain' : 'cover',
          backgroundPosition: contained ? 'right bottom' : 'center',
          backgroundRepeat: 'no-repeat',
        }}
      />
      <div className="absolute inset-0" style={{ background: `rgba(255, 255, 255, ${veil})` }} />
    </div>
  );
}

export default SiteBackground;
