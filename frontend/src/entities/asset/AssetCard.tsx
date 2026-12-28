import { FavoriteRounded, FavoriteBorderRounded, ArrowOutwardRounded } from '@mui/icons-material';
import { Box, Card, CardActionArea, CardContent, CardMedia, Chip, IconButton, Typography } from '@mui/material';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../features/auth/AuthContext';
import type { Asset } from './types';
import { displayCategory, displayStyle } from './types';
import { useFavorites } from '../../features/favorites/FavoritesContext';

export default function AssetCard({ asset }: { asset: Asset }) {
  const { isFavorite, toggleFavorite } = useFavorites();
  const { user } = useAuth();
  const navigate = useNavigate();
  const favorite = isFavorite(asset.id);

  return (
    <Card className="asset-card">
      <Box className="asset-card-image-wrap">
        <CardActionArea component={Link} to={`/asset/${asset.id}`} className="asset-card-open">
          <CardMedia component="img" image={asset.imagePath} alt={asset.title} className="asset-card-image" />
          <Box className="asset-card-arrow"><ArrowOutwardRounded fontSize="small" /></Box>
        </CardActionArea>
        <IconButton
          className={`favorite-button ${favorite ? 'is-favorite' : ''}`}
          onClick={() => user ? void toggleFavorite(asset.id) : navigate('/login')}
          aria-label={favorite ? 'Убрать из избранного' : user ? 'Добавить в избранное' : 'Войти, чтобы добавить в избранное'}
          size="small"
        >
          {favorite ? <FavoriteRounded /> : <FavoriteBorderRounded />}
        </IconButton>
      </Box>
      <CardActionArea component={Link} to={`/asset/${asset.id}`}>
        <CardContent className="asset-card-content">
          <Box className="asset-card-meta">
            <Typography className="asset-category">{displayCategory(asset.category)}</Typography>
            <Typography className="asset-date">{asset.updatedAt}</Typography>
          </Box>
          <Typography className="asset-card-title">{asset.title}</Typography>
          <Box className="asset-card-footer">
            <Chip label={displayStyle(asset.style)} size="small" className="style-chip" />
            {asset.matchScore !== undefined ? (
              <Typography className="asset-tag-count">{asset.matchScore}% сходство</Typography>
            ) : (
              <Typography className="asset-tag-count">{asset.tags.length} тегов</Typography>
            )}
          </Box>
        </CardContent>
      </CardActionArea>
    </Card>
  );
}
