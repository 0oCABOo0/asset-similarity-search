import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { CssBaseline, ThemeProvider } from '@mui/material';
import theme from './theme';
import AppLayout from '../shared/components/AppLayout';
import CatalogPage from '../pages/CatalogPage';
import SearchPage from '../pages/SearchPage';
import AssetDetailsPage from '../pages/AssetDetailsPage';
import FavoritesPage from '../pages/FavoritesPage';
import AuthPage from '../pages/auth/AuthPage';
import RequireAuth from '../features/auth/RequireAuth';
import { AuthProvider } from '../features/auth/AuthContext';
import { AssetProvider } from '../entities/asset/AssetContext';
import { FavoritesProvider } from '../features/favorites/FavoritesContext';

export default function App() {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <AuthProvider>
        <AssetProvider>
          <FavoritesProvider>
            <BrowserRouter>
              <Routes>
                <Route path="/login" element={<AuthPage mode="login" />} />
                <Route path="/register" element={<AuthPage mode="register" />} />
                <Route element={<AppLayout />}>
                  <Route path="/" element={<CatalogPage />} />
                  <Route path="/search" element={<SearchPage />} />
                  <Route path="/asset/:assetId" element={<AssetDetailsPage />} />
                  <Route path="/favorites" element={<RequireAuth><FavoritesPage /></RequireAuth>} />
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Route>
              </Routes>
            </BrowserRouter>
          </FavoritesProvider>
        </AssetProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
