export interface Asset {
  id: string;
  ownerId: number | null;
  title: string;
  category: string;
  style: string;
  description: string;
  imagePath: string;
  tags: string[];
  colors: string[];
  updatedAt: string;
  matchScore?: number;
  sourceUrl?: string | null;
  sourceName?: string | null;
  author?: string | null;
  authorUrl?: string | null;
  license?: string | null;
  originalFileUrl?: string | null;
}

export const CATEGORIES = ['2D Art', '3D Art', 'Texture', 'Concept Art', 'Weapons', 'Environment', 'Characters', 'Props'];
export const STYLES = ['Pixel Art', 'Hand-painted', 'Low Poly', 'Concept Art', 'Photorealistic Texture', 'Vector Art', 'Dark fantasy', 'Not classified'];


const CATEGORY_LABELS: Record<string, string> = {
  '2D Art': '2D-графика',
  '3D Art': '3D-графика',
  Texture: 'Текстуры',
  'Concept Art': 'Концепт-арт',
  Weapons: 'Оружие',
  Environment: 'Окружение',
  Characters: 'Персонажи',
  Props: 'Предметы',
};

const STYLE_LABELS: Record<string, string> = {
  'Pixel Art': 'Пиксельная графика',
  'Hand-painted': 'Рисованная вручную',
  'Low Poly': 'Низкополигональная графика',
  'Concept Art': 'Концепт-арт',
  'Photorealistic Texture': 'Фотореалистичная текстура',
  'Vector Art': 'Векторная графика',
  'Dark fantasy': 'Тёмное фэнтези',
  'Not classified': 'Не классифицировано',
  'Не классифицировано': 'Не классифицировано',
};

export function displayCategory(name: string): string {
  return CATEGORY_LABELS[name] ?? name;
}

export function displayStyle(name: string): string {
  return STYLE_LABELS[name] ?? name;
}
