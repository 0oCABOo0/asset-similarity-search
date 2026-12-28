export interface Asset {
  id: string;
  title: string;
  category: string;
  style: string;
  description: string;
  imagePath: string;
  tags: string[];
  colors: string[];
  updatedAt: string;
  matchScore?: number;
}

export const CATEGORIES = ['Weapons', 'Environment', 'Textures', 'Characters', 'Props'];
export const STYLES = ['Hand-painted', 'Dark fantasy', 'Pixel art', 'Low poly', 'Concept art'];
