import type { components } from '../../../generated/media';
import { list, positiveId, record, text } from '../../recipes/domain/recipe';
export type MediaImage = components['schemas']['Image'];
export type ImageMetadata = components['schemas']['Metadata'];
export type ImageTarget = 'recipes' | 'users' | 'ratings';
export interface PdfExport {
  id: string;
  status: 'pending' | 'ready' | 'failed';
}
export function parseImages(value: unknown): MediaImage[] {
  return list(record(value)['data'], parseImage);
}
export function parseImage(value: unknown): MediaImage {
  const image = record(value);
  if (
    typeof image['thumbnail'] !== 'boolean' ||
    Number(image['width']) > 4096 ||
    Number(image['height']) > 4096
  )
    throw new Error('Imagem inválida.');
  return {
    id: positiveId(image['id']),
    asset_id: positiveId(image['asset_id']),
    position: positiveId(image['position']),
    thumbnail: image['thumbnail'],
    title: image['title'] === null ? null : text(image['title']),
    alt: image['alt'] === null ? null : text(image['alt']),
    width: positiveId(image['width']),
    height: positiveId(image['height']),
  };
}
export function parsePdf(value: unknown): PdfExport {
  const data = record(record(value)['data']);
  const id = text(data['id']);
  const status = data['status'];
  if (
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id) ||
    (status !== 'pending' && status !== 'ready' && status !== 'failed')
  )
    throw new Error('Exportação inválida.');
  return { id, status };
}
export function supportedImage(file: File): boolean {
  return (
    ['image/jpeg', 'image/png', 'image/webp'].includes(file.type) && file.size > 0 && file.size <= 4194304
  );
}
export async function imageContent(file: File): Promise<string> {
  if (!supportedImage(file)) throw new Error('Escolha uma imagem JPEG, PNG ou WebP de até 4 MiB.');
  const image = await createImageBitmap(file);
  try {
    if (
      image.width < 1 ||
      image.height < 1 ||
      image.width > 4096 ||
      image.height > 4096 ||
      image.width * image.height > 8000000
    )
      throw new Error('A imagem deve ter até 4096 pixels por lado e 8 milhões de pixels.');
  } finally {
    image.close();
  }
  const bytes = new Uint8Array(await file.arrayBuffer());
  let binary = '';
  for (let offset = 0; offset < bytes.length; offset += 32768)
    binary += String.fromCharCode(...bytes.subarray(offset, offset + 32768));
  return btoa(binary);
}
