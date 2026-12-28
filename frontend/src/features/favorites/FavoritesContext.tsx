import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { apiRequest } from '../../shared/api/client';
import { useAuth } from '../auth/AuthContext';

interface FavoriteAsset {
  id: number;
}

interface FavoritesContextValue {
  favoriteIds: string[];
  isFavorite: (id: string) => boolean;
  toggleFavorite: (id: string) => Promise<void>;
  loading: boolean;
}

const FavoritesContext = createContext<FavoritesContextValue | null>(null);

export function FavoritesProvider({ children }: { children: ReactNode }) {
  const { user, ready } = useAuth();
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  const loadFavorites = useCallback(async () => {
    setFavoriteIds([]);
    if (!user) return;
    setLoading(true);
    try {
      const favorites = await apiRequest<FavoriteAsset[]>('/api/me/favorites');
      setFavoriteIds(favorites.map((asset) => String(asset.id)));
    } catch {
      setFavoriteIds([]);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (ready) void loadFavorites();
  }, [ready, loadFavorites]);

  const toggleFavorite = useCallback(async (id: string) => {
    const isSaved = favoriteIds.includes(id);
    if (isSaved) {
      await apiRequest<void>(`/api/me/favorites/${id}`, { method: 'DELETE' });
      setFavoriteIds((current) => current.filter((item) => item !== id));
    } else {
      await apiRequest<void>(`/api/me/favorites/${id}`, { method: 'POST' });
      setFavoriteIds((current) => [...current, id]);
    }
  }, [favoriteIds]);

  const value = useMemo(() => ({
    favoriteIds, isFavorite: (id: string) => favoriteIds.includes(id), toggleFavorite, loading,
  }), [favoriteIds, toggleFavorite, loading]);

  return <FavoritesContext.Provider value={value}>{children}</FavoritesContext.Provider>;
}

export function useFavorites() {
  const context = useContext(FavoritesContext);
  if (!context) throw new Error('useFavorites must be used inside FavoritesProvider');
  return context;
}
