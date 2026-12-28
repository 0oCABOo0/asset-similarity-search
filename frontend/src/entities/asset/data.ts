import type { Asset } from './types';

export const ASSETS: Asset[] = [
  {
    id: 'sword-01', title: 'Ashen Greatsword', category: 'Weapons', style: 'Hand-painted',
    description: 'A weathered greatsword with a pale steel blade, dark leather grip and a faint amber glow around the guard.',
    imagePath: '/assets/sword.svg', tags: ['weapon', 'medieval', 'hand-painted', 'fantasy'], colors: ['#b9c3b2', '#847d65', '#c58e55'], updatedAt: '12 Dec 2026', matchScore: 98,
  },
  {
    id: 'castle-01', title: 'The Hollow Keep', category: 'Environment', style: 'Dark fantasy',
    description: 'A lonely fortress rising above a pine valley. Built for a quiet, overcast fantasy world.',
    imagePath: '/assets/castle.svg', tags: ['castle', 'environment', 'dark fantasy', 'architecture'], colors: ['#64766e', '#252f31', '#d1a16a'], updatedAt: '10 Dec 2026', matchScore: 95,
  },
  {
    id: 'wall-01', title: 'Mossbound Stone', category: 'Textures', style: 'Hand-painted',
    description: 'A hand-painted stone wall texture with muted moss, worn edges and cool grey rock.',
    imagePath: '/assets/stone-wall.svg', tags: ['stone', 'texture', 'moss', 'hand-painted'], colors: ['#68776c', '#8a8b7a', '#303c37'], updatedAt: '08 Dec 2026', matchScore: 93,
  },
  {
    id: 'shield-01', title: 'Warden Shield', category: 'Weapons', style: 'Hand-painted',
    description: 'A battered round shield with a brushed metal rim and a simple forest-green emblem.',
    imagePath: '/assets/shield.svg', tags: ['shield', 'armor', 'medieval', 'hand-painted'], colors: ['#a7b5a0', '#34483c', '#c49a63'], updatedAt: '07 Dec 2026', matchScore: 91,
  },
  {
    id: 'forest-01', title: 'Whispering Pines', category: 'Environment', style: 'Concept art',
    description: 'A misty forest clearing with layered pines and a soft shaft of light through the canopy.',
    imagePath: '/assets/forest.svg', tags: ['forest', 'nature', 'environment', 'mist'], colors: ['#a4b49a', '#385247', '#d6c59d'], updatedAt: '05 Dec 2026', matchScore: 89,
  },
  {
    id: 'potion-01', title: 'Ember Tonic', category: 'Props', style: 'Dark fantasy',
    description: 'A small glass vial holding a warm ember-coloured liquid, finished with a wax seal.',
    imagePath: '/assets/potion.svg', tags: ['potion', 'item', 'alchemy', 'dark fantasy'], colors: ['#e59a5c', '#653e35', '#b9c3ae'], updatedAt: '02 Dec 2026', matchScore: 87,
  },
  {
    id: 'golem-01', title: 'Mossstone Sentinel', category: 'Characters', style: 'Low poly',
    description: 'A gentle stone guardian covered with moss and small glowing fragments.',
    imagePath: '/assets/golem.svg', tags: ['golem', 'character', 'stone', 'low poly'], colors: ['#84927b', '#465c51', '#d6b878'], updatedAt: '29 Nov 2026', matchScore: 84,
  },
  {
    id: 'rune-01', title: 'Quiet Rune', category: 'Textures', style: 'Pixel art',
    description: 'A compact rune tile with a luminous symbol on a dark, chipped stone surface.',
    imagePath: '/assets/rune.svg', tags: ['rune', 'pixel art', 'magic', 'texture'], colors: ['#9c85da', '#343044', '#b9ef9b'], updatedAt: '26 Nov 2026', matchScore: 82,
  },
];
