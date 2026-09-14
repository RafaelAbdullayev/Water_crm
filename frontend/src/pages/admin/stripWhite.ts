/**
 * Убрать белый фон у картинки прямо в браузере.
 *
 * Делаем это на устройстве администратора, а не на сервере: не нужно
 * ставить на сервер библиотеку обработки картинок, и результат виден
 * сразу, до отправки.
 *
 * Работает так: пиксели светлее порога становятся прозрачными, а те,
 * что рядом с порогом, — полупрозрачными. Резкая граница дала бы
 * «пилу» по краям логотипа.
 *
 * Заодно обрезаем пустые поля: у присланных картинок обычно широкая
 * белая рамка, из-за которой логотип в шапке выглядит крошечным.
 */

/** Насколько светлый пиксель считаем фоном. 250 — почти чистый белый. */
const WHITE = 244;
/** Ширина мягкого края: пиксели в этом диапазоне становятся полупрозрачными */
const FEATHER = 26;

export type StripResult = {
  blob: Blob;
  width: number;
  height: number;
  /** Сколько пикселей стало прозрачными — по нему видно, был ли фон белым */
  removed: number;
};

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(url);
      resolve(image);
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Не удалось прочитать картинку'));
    };
    image.src = url;
  });
}

export async function stripWhiteBackground(file: File, trim = true): Promise<StripResult> {
  const image = await loadImage(file);

  const canvas = document.createElement('canvas');
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;

  const context = canvas.getContext('2d');
  if (!context) throw new Error('Браузер не дал обработать картинку');

  context.drawImage(image, 0, 0);
  const picture = context.getImageData(0, 0, canvas.width, canvas.height);
  const pixels = picture.data;

  let removed = 0;
  // Границы непрозрачной части — для обрезки пустых полей
  let minX = canvas.width;
  let minY = canvas.height;
  let maxX = -1;
  let maxY = -1;

  for (let index = 0; index < pixels.length; index += 4) {
    const red = pixels[index];
    const green = pixels[index + 1];
    const blue = pixels[index + 2];
    // Берём самый тёмный из трёх каналов: так цветной, но светлый пиксель
    // (бледно-голубой блик) фоном не считается
    const darkest = Math.min(red, green, blue);

    if (darkest >= WHITE) {
      pixels[index + 3] = 0;
      removed += 1;
    } else if (darkest >= WHITE - FEATHER) {
      const share = (WHITE - darkest) / FEATHER;
      pixels[index + 3] = Math.round(pixels[index + 3] * share);
    }

    if (pixels[index + 3] > 12) {
      const pixel = index / 4;
      const x = pixel % canvas.width;
      const y = Math.floor(pixel / canvas.width);
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  }

  context.putImageData(picture, 0, 0);

  // Картинка оказалась полностью прозрачной — отдаём как есть,
  // обрезать нечего, а пустой холст испортил бы логотип совсем
  const hasContent = maxX >= minX && maxY >= minY;

  let output = canvas;
  if (trim && hasContent) {
    const padding = Math.round(Math.max(canvas.width, canvas.height) * 0.02);
    const left = Math.max(0, minX - padding);
    const top = Math.max(0, minY - padding);
    const width = Math.min(canvas.width - left, maxX - minX + 1 + padding * 2);
    const height = Math.min(canvas.height - top, maxY - minY + 1 + padding * 2);

    const cropped = document.createElement('canvas');
    cropped.width = width;
    cropped.height = height;
    const croppedContext = cropped.getContext('2d');
    if (croppedContext) {
      croppedContext.drawImage(canvas, left, top, width, height, 0, 0, width, height);
      output = cropped;
    }
  }

  const blob = await new Promise<Blob | null>((resolve) => output.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('Не удалось собрать картинку');

  return { blob, width: output.width, height: output.height, removed };
}
