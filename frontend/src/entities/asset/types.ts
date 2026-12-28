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
