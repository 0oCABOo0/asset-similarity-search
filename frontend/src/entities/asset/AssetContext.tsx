import { createContext, useContext, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { ASSETS } from './data';
import type { Asset } from './types';

interface AssetContextValue {
  assets: Asset[];
  addAsset: (asset: Omit<Asset, 'id' | 'updatedAt'>) => void;
}

const AssetContext = createContext<AssetContextValue | null>(null);

export function AssetProvider({ children }: { children: ReactNode }) {
  const [assets, setAssets] = useState<Asset[]>(ASSETS);

  const addAsset = (asset: Omit<Asset, 'id' | 'updatedAt'>) => {
    setAssets((current) => [
      { ...asset, id: `local-${Date.now()}`, updatedAt: 'Только что' },
      ...current,
    ]);
  };

  const value = useMemo(() => ({ assets, addAsset }), [assets]);
  return <AssetContext.Provider value={value}>{children}</AssetContext.Provider>;
}

export function useAssets() {
  const context = useContext(AssetContext);
  if (!context) throw new Error('useAssets must be used inside AssetProvider');
  return context;
}
