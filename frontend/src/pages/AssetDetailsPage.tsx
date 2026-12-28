import { useState } from 'react';
import { ArrowBackRounded, DeleteOutlineRounded, EditOutlined, FavoriteRounded, FavoriteBorderRounded, ShareOutlined, AutoAwesomeRounded, OpenInNewRounded } from '@mui/icons-material';
import {
  Alert, Autocomplete, Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle,
  Grid, MenuItem, Paper, Stack, TextField, Typography,
} from '@mui/material';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAssets } from '../entities/asset/AssetContext';
import { useFavorites } from '../features/favorites/FavoritesContext';
import { useAuth } from '../features/auth/AuthContext';
import AssetCard from '../entities/asset/AssetCard';
import { STYLES, displayCategory, displayStyle } from '../entities/asset/types';

export default function AssetDetailsPage() {
  const { assetId } = useParams();
  const navigate = useNavigate();
  const { assets, categories, tags, updateAsset, deleteAsset, loading } = useAssets();
  const { isFavorite, toggleFavorite } = useFavorites();
  const { user } = useAuth();
  const [editOpen, setEditOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('');
  const [style, setStyle] = useState('');
  const [tagNames, setTagNames] = useState<string[]>([]);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const asset = assets.find((item) => item.id === assetId);
  const related = asset ? assets.filter((item) => item.id !== asset.id && item.style === asset.style).slice(0, 3) : [];

  if (loading && !asset) return <Box sx={{ py: 8, display: 'grid', placeItems: 'center' }}>Загружаем ассет…</Box>;
  if (!asset) return <Paper className="empty-state" elevation={0}><Typography variant="h3">Ассет не найден</Typography><Button component={Link} to="/">Вернуться в каталог</Button></Paper>;
  const favorite = isFavorite(asset.id);
  const canManage = Boolean(user && (user.is_admin || asset.ownerId === user.id));

  const openEdit = () => {
    setTitle(asset.title);
    setDescription(asset.description);
    setCategory(asset.category);
    setStyle(asset.style);
    setTagNames(asset.tags);
    setError('');
    setEditOpen(true);
  };

  const saveChanges = async () => {
    if (title.trim().length < 2) {
      setError('Название должно содержать минимум два символа.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await updateAsset(asset.id, { title: title.trim(), description, category, style, tags: tagNames });
      setEditOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось сохранить изменения.');
    } finally {
      setSaving(false);
    }
  };

  const removeAsset = async () => {
    if (!window.confirm(`Удалить ассет «${asset.title}»?`)) return;
    try {
      await deleteAsset(asset.id);
      navigate('/');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось удалить ассет.');
    }
  };

  return (
    <Box>
      <Button component={Link} to="/" startIcon={<ArrowBackRounded />} className="back-button">Назад в каталог</Button>
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      <Grid container spacing={3} className="details-grid">
        <Grid size={{ xs: 12, lg: 7 }}>
          <Paper className="details-image-panel" elevation={0}><img src={asset.imagePath} alt={asset.title} /></Paper>
        </Grid>
        <Grid size={{ xs: 12, lg: 5 }}>
          <Typography className="eyebrow">ДЕТАЛИ АССЕТА / {displayCategory(asset.category).toUpperCase()}</Typography>
          <Typography variant="h1" className="details-title">{asset.title}</Typography>
          <Chip label={displayStyle(asset.style)} className="style-chip details-style" />
          <Typography color="text.secondary" className="details-description">{asset.description}</Typography>
          <Stack direction="row" spacing={1} flexWrap="wrap" className="details-actions">
            <Button variant="contained" startIcon={favorite ? <FavoriteRounded /> : <FavoriteBorderRounded />} onClick={() => user ? void toggleFavorite(asset.id) : navigate('/login')}>{favorite ? 'В избранном' : 'В избранное'}</Button>
            <Button variant="outlined" startIcon={<AutoAwesomeRounded />} onClick={() => navigate(`/search?asset_id=${asset.id}`)}>Найти похожие</Button>
            <Button variant="outlined" startIcon={<ShareOutlined />} onClick={() => navigator.clipboard?.writeText(window.location.href)}>Копировать ссылку</Button>
          </Stack>
          {canManage && <Stack direction="row" spacing={1} sx={{ mt: 2 }}>
            <Button size="small" startIcon={<EditOutlined />} onClick={openEdit}>Редактировать</Button>
            <Button size="small" color="error" startIcon={<DeleteOutlineRounded />} onClick={() => void removeAsset()}>Удалить</Button>
          </Stack>}
          {user && !canManage && <Typography variant="caption" color="text.secondary" sx={{ mt: 2, display: 'block' }}>{asset.ownerId === null ? 'Это общий ассет каталога. Изменять и удалять его может только администратор.' : 'Этот ассет добавил другой пользователь. Изменять его может только владелец или администратор.'}</Typography>}
          {canManage && <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>{user?.is_admin && asset.ownerId !== user.id ? 'Вы управляете этим ассетом как администратор.' : 'Вы владелец этого ассета.'}</Typography>}
          <DividerLine />
          <Typography className="detail-label">Теги</Typography>
          <Stack direction="row" flexWrap="wrap" gap={1}>{asset.tags.map((tag) => <Chip key={tag} label={tag} variant="outlined" className="tag-chip" />)}</Stack>
          <DividerLine />
          <Typography className="detail-label">Цветовая палитра</Typography>
          {asset.colors.length > 0 ? (
            <Stack direction="row" spacing={1.2} flexWrap="wrap">
              {asset.colors.map((color) => (
                <Stack key={color} spacing={0.5} alignItems="center">
                  <Box className="palette-swatch" sx={{ bgcolor: color }} title={color} />
                  <Typography variant="caption" color="text.secondary">{color}</Typography>
                </Stack>
              ))}
            </Stack>
          ) : (
            <Typography variant="body2" color="text.secondary">Палитра ещё не рассчитана.</Typography>
          )}
          {asset.sourceUrl && <Box sx={{ mt: 3, p: 2, border: '1px solid rgba(255,255,255,.10)', borderRadius: 2 }}>
            <Typography className="detail-label">Источник и лицензия</Typography>
            <Typography variant="body2" color="text.secondary">{asset.sourceName ?? 'Источник'} · {asset.author ?? 'Автор не указан'}</Typography>
            {asset.authorUrl && <Button size="small" href={asset.authorUrl} target="_blank" rel="noreferrer" sx={{ px: 0 }}>Профиль автора</Button>}
            <Typography variant="body2" color="text.secondary">Лицензия: {asset.license ?? 'Не указана'}</Typography>
            <Stack direction="row" spacing={1} flexWrap="wrap" sx={{ mt: 1 }}>
              <Button size="small" href={asset.sourceUrl} target="_blank" rel="noreferrer" endIcon={<OpenInNewRounded />}>Страница оригинала</Button>
              {asset.originalFileUrl && <Button size="small" href={asset.originalFileUrl} target="_blank" rel="noreferrer" endIcon={<OpenInNewRounded />}>Скачать исходный файл</Button>}
            </Stack>
          </Box>}
          <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 2 }}>Добавлено: {asset.updatedAt}</Typography>
        </Grid>
      </Grid>
      {related.length > 0 && <Box className="related-section"><Typography className="eyebrow">ПОХОЖИЕ ПО СТИЛЮ</Typography><Typography variant="h2" className="section-heading">Похожие по стилю</Typography><Grid container spacing={2.2}>{related.map((item) => <Grid key={item.id} size={{ xs: 12, sm: 6, lg: 4 }}><AssetCard asset={item} /></Grid>)}</Grid></Box>}

      <Dialog open={editOpen} onClose={() => setEditOpen(false)} fullWidth maxWidth="sm">
        <DialogTitle>Редактировать ассет</DialogTitle>
        <DialogContent sx={{ display: 'grid', gap: 2, pt: '12px !important' }}>
          {error && <Alert severity="error">{error}</Alert>}
          <TextField label="Название" value={title} onChange={(event) => setTitle(event.target.value)} />
          <TextField label="Описание" multiline minRows={3} value={description} onChange={(event) => setDescription(event.target.value)} />
          <TextField select label="Категория" value={category} onChange={(event) => setCategory(event.target.value)}>
            {categories.map((item) => <MenuItem key={item.id} value={item.name}>{displayCategory(item.name)}</MenuItem>)}
          </TextField>
          <TextField select label="Стиль" value={style} onChange={(event) => setStyle(event.target.value)}>
            {STYLES.map((item) => <MenuItem key={item} value={item}>{displayStyle(item)}</MenuItem>)}
          </TextField>
          <Autocomplete
            multiple
            freeSolo
            options={tags.map((item) => item.name)}
            value={tagNames}
            onChange={(_, values) => setTagNames(values.map((value) => value.trim()).filter(Boolean))}
            renderInput={(params) => (
              <TextField
                {...params}
                label="Теги"
                placeholder="Добавить или выбрать теги"
                helperText="Нажимай Enter после ввода каждого нового тега."
              />
            )}
          />
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button color="inherit" onClick={() => setEditOpen(false)}>Отмена</Button>
          <Button variant="contained" onClick={() => void saveChanges()} disabled={saving}>{saving ? 'Сохранение…' : 'Сохранить'}</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

function DividerLine() {
  return <Box className="detail-divider" />;
}
