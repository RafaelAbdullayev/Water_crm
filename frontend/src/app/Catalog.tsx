import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { PackageX, Search, ShoppingCart } from 'lucide-react';
import AppShell from './AppShell';
import { Button, Card, Chip, Empty, Skeleton, inputClass, money, plural } from './ui';
import { ProductRow, categoryOf, useProducts, DEFAULT_CATEGORY } from './products';
import { cartCount, cartTotal, useCart } from './cart';

/**
 * Каталог: разделы сверху, товары строками, набранное — в полосе снизу.
 *
 * Разделы берутся из самих товаров: показываем только те, в которых
 * что-то есть. Пустая вкладка выглядит как поломка.
 */

function Catalog() {
  const { products } = useProducts();
  const [params, setParams] = useSearchParams();
  const [query, setQuery] = useState('');
  const lines = useCart();

  const categories = useMemo(() => {
    if (!products) return [];
    const found = new Set<string>();
    products.forEach((product) => found.add(categoryOf(product)));
    // «Вода» всегда первая: это основной товар
    return [...found].sort((a, b) =>
      a === DEFAULT_CATEGORY ? -1 : b === DEFAULT_CATEGORY ? 1 : a.localeCompare(b, 'ru'),
    );
  }, [products]);

  const requested = params.get('category') || '';
  const category = categories.includes(requested) ? requested : '';

  // Раздел из адреса мог исчезнуть — например, товар перенесли.
  // Тогда убираем его из адреса, чтобы обновление страницы не возвращало пустоту.
  useEffect(() => {
    if (requested && categories.length > 0 && !categories.includes(requested)) {
      setParams({}, { replace: true });
    }
  }, [requested, categories, setParams]);

  const needle = query.trim().toLowerCase();
  const shown = (products || []).filter((product) => {
    if (category && categoryOf(product) !== category) return false;
    if (!needle) return true;
    return (
      product.name.toLowerCase().includes(needle) ||
      (product.description || '').toLowerCase().includes(needle)
    );
  });

  const count = cartCount(lines);

  const pick = (name: string) => {
    if (name === category) setParams({}, { replace: true });
    else setParams({ category: name }, { replace: true });
  };

  return (
    <AppShell title="Каталог" subtitle={category || undefined}>
      <div className="px-4 pt-4">
        <div className="relative">
          <Search className="w-4 h-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            className={`${inputClass} pl-10`}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Поиск по каталогу"
            type="search"
            aria-label="Поиск по каталогу"
          />
        </div>
      </div>

      {categories.length > 1 && (
        <div className="pt-3 px-4 flex gap-2 overflow-x-auto pb-1">
          <Chip active={category === ''} onClick={() => setParams({}, { replace: true })}>
            Все
          </Chip>
          {categories.map((name) => (
            <Chip key={name} active={name === category} onClick={() => pick(name)}>
              {name}
            </Chip>
          ))}
        </div>
      )}

      <div className={`px-4 py-4 space-y-3 ${count > 0 ? 'pb-28' : ''}`}>
        {products === null && (
          <>
            <Skeleton className="h-24" />
            <Skeleton className="h-24" />
            <Skeleton className="h-24" />
          </>
        )}

        {products !== null && shown.length === 0 && (
          <Empty
            icon={<PackageX className="w-7 h-7" />}
            title={needle ? 'Ничего не нашлось' : 'В этом разделе пусто'}
            text={
              needle
                ? 'Попробуйте другое слово или посмотрите весь каталог.'
                : 'Загляните в другой раздел или позвоните нам — подскажем.'
            }
            action={
              needle ? (
                <Button tone="soft" onClick={() => setQuery('')}>
                  Сбросить поиск
                </Button>
              ) : undefined
            }
          />
        )}

        {shown.map((product) => (
          <ProductRow key={product.id} product={product} />
        ))}
      </div>

      {/* Полоса с набранным: видно итог, не заходя в корзину */}
      {count > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-40 px-4 pb-[calc(12px+env(safe-area-inset-bottom))] pt-3
                        bg-gradient-to-t from-page via-page to-transparent">
          <Link to="/cart">
            <Card className="p-2 pl-4 flex items-center gap-3 border-brand-200">
              <div className="min-w-0 flex-1">
                <p className="text-xs text-ink-muted">
                  В корзине {count} {plural(count, ['товар', 'товара', 'товаров'])}
                </p>
                <p className="font-bold text-ink">{money(cartTotal(lines))}</p>
              </div>
              <Button size="lg">
                <ShoppingCart className="w-4 h-4" />
                Перейти
              </Button>
            </Card>
          </Link>
        </div>
      )}
    </AppShell>
  );
}

export default Catalog;
