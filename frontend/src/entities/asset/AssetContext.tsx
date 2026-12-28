import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { apiAssetImage, apiRequest } from '../../shared/api/client';
import { useAuth } from '../../features/auth/AuthContext';
import type { Asset } from './types';

interface ApiCategory {
  id: number;
  name: string;
  slug: string;
}

interface ApiTag {
  id: number;
  name: string;
  slug: string;
}

interface ApiAsset {
  id: number;
  title: string;
  description: string | null;
  image_path: string;
  style: string;
  category_id: number | null;
  category: ApiCategory | null;
  tags: ApiTag[];
  created_at: string;
}

interface AssetContextValue {
  assets: Asset[];
  categories: ApiCategory[];
  loading: boolean;
  error: string;
  refreshAssets: () => Promise<void>;
  addAsset: (asset: Omit<Asset, 'id' | 'updatedAt'>) => Promise<void>;
  updateAsset: (id: string, asset: Partial<Omit<Asset, 'id' | 'updatedAt'>>) => Promise<void>;
  deleteAsset: (id: string) => Promise<void>;
}

const AssetContext = createContext<AssetContextValue | null>(null);

function mapAsset(item: ApiAsset): Asset {
  return {
    id: String(item.id),
    title: item.title,
    category: item.category?.name ?? 'Без категории',
    style: item.style,
    description: item.description ?? '',
    imagePath: apiAssetImage(item.image_path),
    tags: item.tags.map((tag) => tag.name),
    colors: ['#8d9a84', '#c5a276', '#37463d'],
    updatedAt: new Date(item.created_at).toLocaleDateString('ru-RU'),
  };
}

function backendImagePath(path: string): string {
  if (path.startsWith('http://') || path.startsWith('https://')) {
    try {
      return new URL(path).pathname;
    } catch {
      return path;
    }
  }
  if (path.startsWith('/assets/')) return path.replace('/assets/', '/static/assets/');
  return path;
}

export function AssetProvider({ children }: { children: ReactNode }) {
  const { ready } = useAuth();
  const [assets, setAssets] = useState<Asset[]>([]);
  const [categories, setCategories] = useState<ApiCategory[]>([]);
  const [tags, setTags] = useState<ApiTag[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const refreshAssets = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [assetData, categoryData, tagData] = await Promise.all([
        apiRequest<ApiAsset[]>('/api/assets'),
        apiRequest<ApiCategory[]>('/api/categories'),
        apiRequest<ApiTag[]>('/api/tags'),
      ]);
      setAssets(assetData.map(mapAsset));
      setCategories(categoryData);
      setTags(tagData);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось загрузить каталог.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (ready) void refreshAssets();
  }, [ready, refreshAssets]);

  const addAsset = useCallback(async (asset: Omit<Asset, 'id' | 'updatedAt'>) => {
    const category = categories.find((item) => item.name === asset.category);
    const wantedSlugs = asset.tags.map((tag) => tag.toLowerCase().replace(/\s+/g, '-'));
    const tagIds = tags.filter((tag) => wantedSlugs.includes(tag.slug)).map((tag) => tag.id);
    await apiRequest<ApiAsset>('/api/assets', {
      method: 'POST',
      body: JSON.stringify({
        title: asset.title,
        description: asset.description,
        image_path: backendImagePath(asset.imagePath),
        style: asset.style,
        category_id: category?.id ?? null,
        tag_ids: tagIds,
      }),
    });
    await refreshAssets();
  }, [categories, tags, refreshAssets]);

  const updateAsset = useCallback(async (id: string, asset: Partial<Omit<Asset, 'id' | 'updatedAt'>>) => {
    const payload: Record<string, unknown> = {};
    if (asset.title !== undefined) payload.title = asset.title;
    if (asset.description !== undefined) payload.description = asset.description;
    if (asset.style !== undefined) payload.style = asset.style;
    if (asset.imagePath !== undefined) payload.image_path = backendImagePath(asset.imagePath);
    if (asset.category !== undefined) {
      payload.category_id = categories.find((item) => item.name === asset.category)?.id ?? null;
    }
    await apiRequest<ApiAsset>(`/api/assets/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    await refreshAssets();
  }, [categories, refreshAssets]);

  const deleteAsset = useCallback(async (id: string) => {
    await apiRequest<void>(`/api/assets/${id}`, { method: 'DELETE' });
    await refreshAssets();
  }, [refreshAssets]);

  const value = useMemo(() => ({
    assets, categories, loading, error, refreshAssets, addAsset, updateAsset, deleteAsset,
  }), [assets, categories, loading, error, refreshAssets, addAsset, updateAsset, deleteAsset]);

  return <AssetContext.Provider value={value}>{children}</AssetContext.Provider>;
}

export function useAssets() {
  const context = useContext(AssetContext);
  if (!context) throw new Error('useAssets must be used inside AssetProvider');
  return context;
}
