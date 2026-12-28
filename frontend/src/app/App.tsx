import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { CssBaseline, ThemeProvider } from '@mui/material';
import theme from './theme';
import AppLayout from '../shared/components/AppLayout';
import CatalogPage from '../pages/CatalogPage';
import SearchPage from '../pages/SearchPage';
import AssetDetailsPage from '../pages/AssetDetailsPage';
import FavoritesPage from '../pages/FavoritesPage';
import { AssetProvider } from '../entities/asset/AssetContext';
import { FavoritesProvider } from '../features/favorites/FavoritesContext';

export default function App() {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <AssetProvider>
        <FavoritesProvider>
          <BrowserRouter>
            <Routes>
              <Route element={<AppLayout />}>
                <Route path="/" element={<CatalogPage />} />
                <Route path="/search" element={<SearchPage />} />
                <Route path="/asset/:assetId" element={<AssetDetailsPage />} />
                <Route path="/favorites" element={<FavoritesPage />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Route>
            </Routes>
          </BrowserRouter>
        </FavoritesProvider>
      </AssetProvider>
    </ThemeProvider>
  );
}
