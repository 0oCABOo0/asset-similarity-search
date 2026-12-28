import { useMemo, useState } from 'react';
import { AddRounded, ArrowRightAltRounded, AutoAwesomeRounded, SearchRounded } from '@mui/icons-material';
import { Alert, Box, Button, Chip, CircularProgress, Grid, InputAdornment, MenuItem, Paper, TextField, Typography } from '@mui/material';
import { Link } from 'react-router-dom';
import PageTitle from '../shared/components/PageTitle';
import AssetCard from '../entities/asset/AssetCard';
import { useAssets } from '../entities/asset/AssetContext';
import { STYLES, displayCategory, displayStyle } from '../entities/asset/types';
import AddAssetDialog from '../features/catalog/AddAssetDialog';
import { useAuth } from '../features/auth/AuthContext';

export default function CatalogPage() {
  const { assets, categories, tags, addAsset, loading, error } = useAssets();
  const { user } = useAuth();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [style, setStyle] = useState('All');
  const [dialogOpen, setDialogOpen] = useState(false);

  const filteredAssets = useMemo(() => assets.filter((asset) => {
    const matchesQuery = `${asset.title} ${asset.description} ${asset.style} ${asset.tags.join(' ')}`.toLowerCase().includes(query.toLowerCase());
    const matchesCategory = category === 'All' || asset.category === category;
    const matchesStyle = style === 'All' || asset.style === style;
    return matchesQuery && matchesCategory && matchesStyle;
  }), [assets, query, category, style]);

  return (
    <Box>
      <PageTitle
        eyebrow="ТВОЯ БИБЛИОТЕКА"
        title="Библиотека ассетов"
        description="Собирай визуальные референсы и находи графику в едином художественном стиле."
        action={user ? <Button variant="outlined" startIcon={<AddRounded />} onClick={() => setDialogOpen(true)}>Добавить ассет</Button> : undefined}
      />
      <Paper className="hero-panel" elevation={0}>
        <Box className="hero-copy">
          <Chip icon={<AutoAwesomeRounded />} label="ПОИСК ЕДИНОГО СТИЛЯ" className="hero-chip" />
          <Typography variant="h2">Один стиль.<br /><span>Больше идей.</span></Typography>
          <Typography color="text.secondary">Загрузи изображение и найди ассеты, которые будут смотреться с ним как часть одного мира.</Typography>
          <Button component={Link} to="/search" variant="contained" endIcon={<ArrowRightAltRounded />}>Найти похожие</Button>
        </Box>
        <Box className="hero-art" aria-hidden="true">
          <img src="/assets/castle.svg" alt="" />
          <img src="/assets/sword.svg" alt="" />
          <img src="/assets/rune.svg" alt="" />
        </Box>
        <Box className="hero-orbit orbit-one" />
        <Box className="hero-orbit orbit-two" />
      </Paper>
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      <Box className="section-heading-row">
        <Box>
          <Typography className="eyebrow">КОЛЛЕКЦИЯ АССЕТОВ</Typography>
          <Typography variant="h2" className="section-heading">Коллекция ассетов</Typography>
        </Box>
        <Typography color="text.secondary" variant="body2">{filteredAssets.length} из {assets.length}</Typography>
      </Box>
      <Box className="catalog-toolbar">
        <TextField
          size="small"
          placeholder="Поиск по названию или тегам"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          className="catalog-search-field"
          InputProps={{ startAdornment: <InputAdornment position="start"><SearchRounded fontSize="small" /></InputAdornment> }}
        />
        <TextField select size="small" label="Категория" value={category} onChange={(event) => setCategory(event.target.value)} className="catalog-filter-field">
          <MenuItem value="All">Все категории</MenuItem>
          {Array.from(new Set(assets.map((asset) => asset.category))).sort().map((name) => <MenuItem key={name} value={name}>{displayCategory(name)}</MenuItem>)}
        </TextField>
        <TextField select size="small" label="Стиль" value={style} onChange={(event) => setStyle(event.target.value)} className="catalog-filter-field">
          <MenuItem value="All">Все стили</MenuItem>
          {STYLES.map((item) => <MenuItem key={item} value={item}>{displayStyle(item)}</MenuItem>)}
        </TextField>
      </Box>
      {loading ? <Box sx={{ py: 8, display: 'grid', placeItems: 'center' }}><CircularProgress /></Box> : filteredAssets.length ? (
        <Grid container spacing={2.2}>
          {filteredAssets.map((asset) => (
            <Grid key={asset.id} size={{ xs: 12, sm: 6, lg: 4, xl: 3 }}>
              <AssetCard asset={asset} />
            </Grid>
          ))}
        </Grid>
      ) : (
        <Paper className="empty-state" elevation={0}><SearchRounded /><Typography variant="h3">Ничего не найдено</Typography><Typography color="text.secondary">Попробуй изменить запрос или фильтры.</Typography></Paper>
      )}
      {user && <AddAssetDialog open={dialogOpen} categories={categories} tags={tags} onClose={() => setDialogOpen(false)} onAdd={addAsset} />}
    </Box>
  );
}
