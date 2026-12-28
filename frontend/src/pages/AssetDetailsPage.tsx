import { useMemo } from 'react';
import { ArrowBackRounded, FavoriteRounded, FavoriteBorderRounded, ShareOutlined } from '@mui/icons-material';
import { Box, Button, Chip, Grid, Paper, Stack, Typography } from '@mui/material';
import { Link, useParams } from 'react-router-dom';
import { useAssets } from '../entities/asset/AssetContext';
import { useFavorites } from '../features/favorites/FavoritesContext';
import AssetCard from '../entities/asset/AssetCard';

export default function AssetDetailsPage() {
  const { assetId } = useParams();
  const { assets } = useAssets();
  const { isFavorite, toggleFavorite } = useFavorites();
  const asset = assets.find((item) => item.id === assetId);
  const related = useMemo(() => asset ? assets.filter((item) => item.id !== asset.id && item.style === asset.style).slice(0, 3) : [], [assets, asset]);

  if (!asset) return <Paper className="empty-state" elevation={0}><Typography variant="h3">Ассет не найден</Typography><Button component={Link} to="/">Вернуться в каталог</Button></Paper>;
  const favorite = isFavorite(asset.id);

  return (
    <Box>
      <Button component={Link} to="/" startIcon={<ArrowBackRounded />} className="back-button">Назад в каталог</Button>
      <Grid container spacing={3} className="details-grid">
        <Grid size={{ xs: 12, lg: 7 }}>
          <Paper className="details-image-panel" elevation={0}><img src={asset.imagePath} alt={asset.title} /></Paper>
        </Grid>
        <Grid size={{ xs: 12, lg: 5 }}>
          <Typography className="eyebrow">ASSET DETAILS / {asset.category.toUpperCase()}</Typography>
          <Typography variant="h1" className="details-title">{asset.title}</Typography>
          <Chip label={asset.style} className="style-chip details-style" />
          <Typography color="text.secondary" className="details-description">{asset.description}</Typography>
          <Stack direction="row" spacing={1} className="details-actions">
            <Button variant="contained" startIcon={favorite ? <FavoriteRounded /> : <FavoriteBorderRounded />} onClick={() => toggleFavorite(asset.id)}>{favorite ? 'В избранном' : 'В избранное'}</Button>
            <Button variant="outlined" startIcon={<ShareOutlined />} onClick={() => navigator.clipboard?.writeText(window.location.href)}>Копировать ссылку</Button>
          </Stack>
          <DividerLine />
          <Typography className="detail-label">Теги</Typography>
          <Stack direction="row" flexWrap="wrap" gap={1}>{asset.tags.map((tag) => <Chip key={tag} label={tag} variant="outlined" className="tag-chip" />)}</Stack>
          <DividerLine />
          <Typography className="detail-label">Цветовая палитра</Typography>
          <Stack direction="row" spacing={1}>{asset.colors.map((color) => <Box key={color} className="palette-swatch" sx={{ bgcolor: color }} title={color} />)}</Stack>
          <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 2 }}>Обновлено: {asset.updatedAt}</Typography>
        </Grid>
      </Grid>
      {related.length > 0 && <Box className="related-section"><Typography className="eyebrow">SAME VISUAL LANGUAGE</Typography><Typography variant="h2" className="section-heading">Похожие по стилю</Typography><Grid container spacing={2.2}>{related.map((item) => <Grid key={item.id} size={{ xs: 12, sm: 6, lg: 4 }}><AssetCard asset={item} /></Grid>)}</Grid></Box>}
    </Box>
  );
}

function DividerLine() {
  return <Box className="detail-divider" />;
}
