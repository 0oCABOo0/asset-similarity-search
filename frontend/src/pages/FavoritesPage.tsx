import { FavoriteBorderRounded } from '@mui/icons-material';
import { Box, CircularProgress, Grid, Paper, Typography } from '@mui/material';
import PageTitle from '../shared/components/PageTitle';
import AssetCard from '../entities/asset/AssetCard';
import { useAssets } from '../entities/asset/AssetContext';
import { useFavorites } from '../features/favorites/FavoritesContext';

export default function FavoritesPage() {
  const { assets } = useAssets();
  const { favoriteIds, loading } = useFavorites();
  const favorites = assets.filter((asset) => favoriteIds.includes(asset.id));

  return (
    <Box>
      <PageTitle eyebrow="YOUR SHORTLIST" title="Избранное" description="Подборка ассетов, к которым удобно возвращаться во время работы." />
      {loading ? <Box sx={{ py: 8, display: 'grid', placeItems: 'center' }}><CircularProgress /></Box> : favorites.length ? <Grid container spacing={2.2}>{favorites.map((asset) => <Grid key={asset.id} size={{ xs: 12, sm: 6, lg: 4, xl: 3 }}><AssetCard asset={asset} /></Grid>)}</Grid> : <Paper className="empty-state" elevation={0}><FavoriteBorderRounded /><Typography variant="h3">Пока здесь пусто</Typography><Typography color="text.secondary">Нажми на сердечко в карточке ассета, чтобы сохранить его сюда.</Typography></Paper>}
    </Box>
  );
}
