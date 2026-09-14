import { useEffect, useState } from 'react';
import { Droplet, Package, Wrench, Beaker, Coffee, Boxes } from 'lucide-react';
import { addToCart, setQuantity, useCart } from './cart';
import { Card, RoundButton, money } from './ui';

/**
 * Товары: тип, загрузка и строка каталога.
 *
 * Строка вынесена сюда, потому что встречается на двух экранах — на главной
 * (популярное) и в каталоге. Иметь две почти одинаковые вёрстки, которые
 * разъезжаются при первой же правке, не хочется.
 */

export type Product = {
  id: number;
  name: string;
  description?: string | null;
  volume_liters: number;
  price: number;
  stock_quantity: number;
  image_url?: string | null;
  category?: string | null;
  /** Оптовая цена и количество, с которого она действует */
  wholesale_price?: number | null;
  wholesale_min_qty?: number | null;
};

/**
 * Цена за штуку с учётом оптовой.
 *
 * Ровно то же правило, что и на сервере: если набрано нужное количество,
 * цена меняется сама. Иначе в корзине была бы одна сумма, а в заказе
 * другая — и объясняться пришлось бы по телефону.
 */
export function unitPrice(
  product: { price: number; wholesale_price?: number | null; wholesale_min_qty?: number | null },
  quantity: number,
): number {
  const wholesale = Number(product.wholesale_price || 0);
  const minQty = Number(product.wholesale_min_qty || 0);
  if (wholesale > 0 && minQty > 0 && quantity >= minQty) return wholesale;
  return product.price;
}

export const DEFAULT_CATEGORY = 'Вода';

/** Запасная картинка: пустое место в строке товара выглядит как поломка */
export const FALLBACK_IMAGE = '/bottle-bg.png';

export function categoryOf(product: Product): string {
  return (product.category || '').trim() || DEFAULT_CATEGORY;
}

/** Иконка плитки раздела. Подбираем по слову в названии, чтобы админ
 *  мог придумать свой раздел и получить осмысленный значок. */
export function categoryIcon(name: string) {
  const key = name.toLowerCase();
  if (key.includes('вод')) return Droplet;
  if (key.includes('оборуд') || key.includes('кулер') || key.includes('помп')) return Wrench;
  if (key.includes('тар') || key.includes('бутыл')) return Package;
  if (key.includes('чай') || key.includes('кофе') || key.includes('напит')) return Coffee;
  if (key.includes('услуг') || key.includes('анализ')) return Beaker;
  return Boxes;
}

export function useProducts(): { products: Product[] | null; reload: () => void } {
  const [products, setProducts] = useState<Product[] | null>(null);

  const reload = () => {
    fetch('/api/products')
      .then((response) => (response.ok ? response.json() : []))
      .then((data) => setProducts(Array.isArray(data) ? data : []))
      .catch(() => setProducts([]));
  };

  useEffect(reload, []);

  return { products, reload };
}

/**
 * Строка товара: фото, название, короткое описание, цена и круглая «+».
 *
 * Если товар уже в корзине, вместо «+» показываем количество и минус —
 * так видно, что нажатие сработало, и не нужно уходить в корзину,
 * чтобы убрать лишнюю бутыль.
 */
export function ProductRow({ product }: { product: Product }) {
  const lines = useCart();
  const inCart = lines.find((line) => line.id === product.id);

  const add = () => {
    addToCart({
      id: product.id,
      name: product.name,
      price: product.price,
      volume_liters: product.volume_liters,
      image_url: product.image_url,
      wholesale_price: product.wholesale_price,
      wholesale_min_qty: product.wholesale_min_qty,
    });
  };

  // Убавляем через setQuantity: он же удаляет строку, когда дошли до нуля
  const drop = () => setQuantity(product.id, (inCart?.quantity || 1) - 1);

  const out = (product.stock_quantity || 0) <= 0;
  const shown = unitPrice(product, inCart?.quantity || 1);
  const hasWholesale =
    Number(product.wholesale_price || 0) > 0 && Number(product.wholesale_min_qty || 0) > 0;

  return (
    <Card className="p-3 flex gap-3 items-center">
      <div className="w-16 h-20 shrink-0 rounded-xl bg-brand-50 overflow-hidden flex items-center justify-center">
        <img
          src={product.image_url || FALLBACK_IMAGE}
          alt=""
          className="w-full h-full object-contain"
          loading="lazy"
          onError={(event) => {
            (event.currentTarget as HTMLImageElement).src = FALLBACK_IMAGE;
          }}
        />
      </div>

      <div className="min-w-0 flex-1">
        <p className="font-semibold text-ink leading-snug">{product.name}</p>
        {product.description ? (
          <p className="text-xs text-ink-muted leading-snug mt-0.5 line-clamp-2">{product.description}</p>
        ) : (
          <p className="text-xs text-ink-muted mt-0.5">{product.volume_liters} л</p>
        )}
        <p className="mt-1.5 text-[15px] font-bold text-ink">
          Цена: {money(shown)}
          {shown < product.price && (
            <span className="ml-2 text-xs font-medium text-ink-muted line-through">
              {money(product.price)}
            </span>
          )}
        </p>
        {/* Про опт говорим заранее: клиент сам решит, добрать ли до скидки */}
        {hasWholesale && (
          <p className="text-[11px] font-semibold text-emerald-600 mt-0.5">
            от {product.wholesale_min_qty} шт — {money(Number(product.wholesale_price))} за штуку
          </p>
        )}
        {/* Заказ товара, которого нет на складе, сервер отклоняет — честнее
            сказать об этом сразу и предложить позвонить */}
        {out && <p className="text-[11px] text-amber-600 mt-0.5">Нет в наличии — уточните по телефону</p>}
      </div>

      {out ? (
        <span className="shrink-0 text-[11px] font-semibold text-ink-muted text-center w-11 leading-tight">
          нет
        </span>
      ) : inCart ? (
        <div className="flex items-center gap-1 shrink-0">
          <RoundButton compact label="Убрать одну" onClick={drop}>
            <span className="text-lg leading-none font-bold">−</span>
          </RoundButton>
          <span className="w-5 text-center font-bold tabular-nums text-ink">{inCart.quantity}</span>
          {/* Больше, чем есть на складе, набрать нельзя: такой заказ сервер отклонит */}
          <RoundButton
            compact
            label="Добавить ещё"
            filled
            onClick={add}
            disabled={inCart.quantity >= (product.stock_quantity || 0)}
          >
            <span className="text-lg leading-none font-bold">+</span>
          </RoundButton>
        </div>
      ) : (
        <RoundButton label={`Добавить «${product.name}» в корзину`} onClick={add}>
          <span className="text-2xl leading-none font-bold">+</span>
        </RoundButton>
      )}
    </Card>
  );
}
