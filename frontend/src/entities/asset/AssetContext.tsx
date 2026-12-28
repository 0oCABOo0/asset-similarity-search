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

export interface ApiAsset {
  id: number;
  owner_id: number | null;
  title: string;
  description: string | null;
  image_path: string;
  style: string;
  category_id: number | null;
  category: ApiCategory | null;
  tags: ApiTag[];
  source_url?: string | null;
  source_name?: string | null;
  author?: string | null;
  author_url?: string | null;
  license?: string | null;
  original_file_url?: string | null;
  colors?: string[] | null;
  created_at: string;
}

export interface ApiSimilarityResult {
  asset: ApiAsset;
  similarity: number;
  semantic_similarity: number;
  style_similarity: number;
}

export interface ApiSimilarityResponse {
  model: string;
  indexed_assets: number;
  query_asset?: ApiAsset;
  results: ApiSimilarityResult[];
}

interface NewAssetInput {
  title: string;
  category: string;
  file: File;
  tags: string[];
}

interface AssetContextValue {
  assets: Asset[];
  categories: ApiCategory[];
  tags: ApiTag[];
  loading: boolean;
  error: string;
  refreshAssets: () => Promise<void>;
  addAsset: (asset: NewAssetInput) => Promise<void>;
  updateAsset: (id: string, asset: Partial<Omit<Asset, 'id' | 'updatedAt'>>) => Promise<void>;
  deleteAsset: (id: string) => Promise<void>;
}

const AssetContext = createContext<AssetContextValue | null>(null);

export function mapApiAsset(item: ApiAsset, matchScore?: number): Asset {
  return {
    id: String(item.id),
    ownerId: item.owner_id ?? null,
    title: item.title,
    category: item.category?.name ?? 'Без категории',
    style: item.style,
    description: item.description ?? '',
    imagePath: apiAssetImage(item.image_path),
    tags: item.tags.map((tag) => tag.name),
    colors: item.colors ?? [],
    updatedAt: new Date(item.created_at).toLocaleDateString('ru-RU'),
    matchScore,
    sourceUrl: item.source_url ?? null,
    sourceName: item.source_name ?? null,
    author: item.author ?? null,
    authorUrl: item.author_url ?? null,
    license: item.license ?? null,
    originalFileUrl: item.original_file_url ?? null,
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
        apiRequest<ApiAsset[]>('/api/assets?limit=1500'),
        apiRequest<ApiCategory[]>('/api/categories'),
        apiRequest<ApiTag[]>('/api/tags'),
      ]);
      setAssets(assetData.map((item) => mapApiAsset(item)));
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

  const addAsset = useCallback(async (asset: NewAssetInput) => {
    const category = categories.find((item) => item.name === asset.category);
    const form = new FormData();
    form.append('title', asset.title);
    form.append('file', asset.file);
    if (category) form.append('category_id', String(category.id));
    asset.tags.forEach((tag) => form.append('tag_names', tag));

    await apiRequest<ApiAsset>('/api/assets/upload', {
      method: 'POST',
      body: form,
    });
    await refreshAssets();
  }, [categories, refreshAssets]);

  const updateAsset = useCallback(async (id: string, asset: Partial<Omit<Asset, 'id' | 'updatedAt'>>) => {
    const payload: Record<string, unknown> = {};
    if (asset.title !== undefined) payload.title = asset.title;
    if (asset.description !== undefined) payload.description = asset.description;
    if (asset.style !== undefined) payload.style = asset.style;
    if (asset.imagePath !== undefined) payload.image_path = backendImagePath(asset.imagePath);
    if (asset.tags !== undefined) payload.tag_names = asset.tags;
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
    assets, categories, tags, loading, error, refreshAssets, addAsset, updateAsset, deleteAsset,
  }), [assets, categories, tags, loading, error, refreshAssets, addAsset, updateAsset, deleteAsset]);

  return <AssetContext.Provider value={value}>{children}</AssetContext.Provider>;
}

export function useAssets() {
  const context = useContext(AssetContext);
  if (!context) throw new Error('useAssets must be used inside AssetProvider');
  return context;
}
