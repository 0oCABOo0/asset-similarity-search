import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  CheckCircleRounded, CloudUploadOutlined, ImageOutlined,
  SearchRounded, CloseRounded, PsychologyAltRounded,
} from '@mui/icons-material';
import {
  Alert, Box, Button, Chip, CircularProgress, Grid, IconButton, MenuItem,
  Paper, Select, Typography,
} from '@mui/material';
import PageTitle from '../shared/components/PageTitle';
import AssetCard from '../entities/asset/AssetCard';
import { apiRequest } from '../shared/api/client';
import { mapApiAsset, useAssets } from '../entities/asset/AssetContext';
import type { ApiSimilarityResponse } from '../entities/asset/AssetContext';
import type { Asset } from '../entities/asset/types';
import { displayCategory, displayStyle } from '../entities/asset/types';

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const ACCEPTED_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];

export default function SearchPage() {
  const { assets, categories } = useAssets();
  const [searchParams] = useSearchParams();
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [categoryId, setCategoryId] = useState('All');
  const [style, setStyle] = useState('All');
  const [error, setError] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [results, setResults] = useState<Asset[]>([]);
  const [modelName, setModelName] = useState('');
  const [indexedCount, setIndexedCount] = useState(0);
  const [queryAssetTitle, setQueryAssetTitle] = useState('');

  const styles = useMemo(() => Array.from(new Set(assets.map((asset) => asset.style).filter(Boolean))).sort(), [assets]);

  useEffect(() => {
    if (!file) {
      setPreviewUrl('');
      return;
    }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  useEffect(() => {
    const assetId = searchParams.get('asset_id');
    if (!assetId) return;
    let cancelled = false;
    setIsSearching(true);
    setError('');
    setResults([]);
    setQueryAssetTitle(assets.find((asset) => asset.id === assetId)?.title ?? `Ассет #${assetId}`);
    apiRequest<ApiSimilarityResponse>(`/api/search/similar/${assetId}`)
      .then((response) => {
        if (cancelled) return;
        setResults(response.results.map((item) => mapApiAsset(item.asset, item.similarity)));
        setModelName(response.model);
        setIndexedCount(response.indexed_assets);
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Не удалось найти похожие ассеты.');
      })
      .finally(() => {
        if (!cancelled) setIsSearching(false);
      });
    return () => { cancelled = true; };
  }, [searchParams, assets]);

  const selectFile = (selected: File | undefined) => {
    if (!selected) return;
    if (!ACCEPTED_TYPES.includes(selected.type)) {
      setFile(null);
      setError('Поддерживаются PNG, JPG, WEBP и GIF.');
      return;
    }
    if (selected.size > MAX_FILE_SIZE) {
      setFile(null);
      setError('Размер файла не должен превышать 10 МБ.');
      return;
    }
    setError('');
    setFile(selected);
    setResults([]);
    setQueryAssetTitle('');
  };

  const handleSearch = async () => {
    if (!file) {
      setError('Сначала выбери изображение для поиска.');
      return;
    }
    setError('');
    setIsSearching(true);
    setResults([]);
    const form = new FormData();
    form.append('file', file);
    form.append('limit', '24');
    if (categoryId !== 'All') form.append('category_id', categoryId);
    if (style !== 'All') form.append('style', style);

    try {
      const response = await apiRequest<ApiSimilarityResponse>('/api/search/similar', {
        method: 'POST',
        body: form,
      });
      setResults(response.results.map((item) => mapApiAsset(item.asset, item.similarity)));
      setModelName(response.model);
      setIndexedCount(response.indexed_assets);
      setQueryAssetTitle('Загруженное изображение');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось выполнить визуальный поиск.');
    } finally {
      setIsSearching(false);
    }
  };

  return (
    <Box>
      <PageTitle eyebrow="ПОИСК С ПОМОЩЬЮ CLIP" title="Поиск похожих" description="Загрузи любой референс — CLIP сравнит его визуальное представление с проиндексированными ассетами каталога." />
      <Paper className="search-workspace" elevation={0}>
        <Box className="search-upload-panel">
          <Chip icon={<PsychologyAltRounded />} label="НЕЙРОСЕТЕВОЙ ПОИСК" className="hero-chip" />
          <Typography variant="h2">Найди свой<br /><span>визуальный язык.</span></Typography>
          <Typography color="text.secondary">Модель анализирует изображение, а поиск учитывает визуальное содержание, цветовую палитру и структуру.</Typography>
          <label
            className={`upload-zone ${file ? 'has-file' : ''}`}
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => { event.preventDefault(); selectFile(event.dataTransfer.files[0]); }}
          >
            {previewUrl ? (
              <>
                <img src={previewUrl} alt="Предпросмотр загруженного изображения" className="upload-preview" />
                <Typography fontWeight={600}>{file?.name}</Typography>
                <IconButton className="remove-upload" onClick={(event) => { event.preventDefault(); setFile(null); setResults([]); }} aria-label="Убрать изображение"><CloseRounded /></IconButton>
              </>
            ) : (
              <>
                <CloudUploadOutlined />
                <Typography fontWeight={600}>Перетащи изображение сюда</Typography>
                <Typography variant="body2">или выбери файл на устройстве</Typography>
              </>
            )}
            <Button variant="outlined" component="span">{file ? 'Выбрать другой файл' : 'Выбрать изображение'}</Button>
            <input hidden type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={(event) => selectFile(event.target.files?.[0])} />
            <Typography className="upload-caption">PNG, JPG, WEBP или GIF · до 10 МБ</Typography>
          </label>
          {error && <Alert severity="error" sx={{ mt: 2, fontSize: 12 }}>{error}</Alert>}
          {file && !error && <Alert icon={<CheckCircleRounded />} severity="success" sx={{ mt: 2, fontSize: 12 }}>Изображение готово к анализу.</Alert>}
        </Box>
        <Box className="search-options-panel">
          <Typography className="eyebrow">ПАРАМЕТРЫ ПОИСКА</Typography>
          <Typography variant="h3" className="options-title">Настройки поиска</Typography>
          <Typography className="field-label">Категория ассета</Typography>
          <Select fullWidth size="small" value={categoryId} onChange={(event) => setCategoryId(event.target.value)}>
            <MenuItem value="All">Все категории</MenuItem>
            {categories.map((item) => <MenuItem key={item.id} value={String(item.id)}>{displayCategory(item.name)}</MenuItem>)}
          </Select>
          <Typography className="field-label">Предполагаемый стиль</Typography>
          <Select fullWidth size="small" value={style} onChange={(event) => setStyle(event.target.value)}>
            <MenuItem value="All">Любой стиль</MenuItem>
            {styles.map((item) => <MenuItem key={item} value={item}>{displayStyle(item)}</MenuItem>)}
          </Select>
          <Box className="match-mode-card">
            <PsychologyAltRounded />
            <Box>
              <Typography fontWeight={600}>Нейросетевой поиск CLIP</Typography>
              <Typography variant="body2" color="text.secondary">Сравнение эмбеддингов изображений. Итоговая оценка объединяет семантическое сходство и визуальную палитру.</Typography>
            </Box>
          </Box>
          <Button fullWidth variant="contained" onClick={() => void handleSearch()} disabled={isSearching || !file} startIcon={isSearching ? <CircularProgress size={16} color="inherit" /> : <SearchRounded />}>
            {isSearching ? 'Анализируем изображение…' : 'Найти похожие'}
          </Button>
          <Typography variant="caption" color="text.secondary">Модель: OpenCLIP ViT-B/32. Первый запуск загружает веса модели из Hugging Face.</Typography>
        </Box>
      </Paper>
      {isSearching && <Box sx={{ display: 'flex', justifyContent: 'center', gap: 1.5, py: 4, alignItems: 'center' }}><CircularProgress size={20} /><Typography color="text.secondary">Сравниваем визуальные признаки изображений…</Typography></Box>}
      {!isSearching && results.length > 0 && (
        <Box className="search-results-section">
          <Box className="section-heading-row">
            <Box>
              <Typography className="eyebrow">РЕЗУЛЬТАТЫ ПОИСКА</Typography>
              <Typography variant="h2" className="section-heading">Подходящие ассеты</Typography>
              <Typography variant="body2" color="text.secondary">Запрос: {queryAssetTitle}. Проиндексировано ассетов: {indexedCount}.</Typography>
            </Box>
            <Chip icon={<ImageOutlined />} label={`${results.length} результатов`} className="hero-chip" />
          </Box>
          <Alert severity="info" sx={{ mb: 2 }}>Модель: {modelName}. Оценка — мера близости в пространстве признаков, а не вероятность совпадения.</Alert>
          <Grid container spacing={2.2}>{results.map((asset) => <Grid key={asset.id} size={{ xs: 12, sm: 6, lg: 3 }}><AssetCard asset={asset} /></Grid>)}</Grid>
        </Box>
      )}
      {!isSearching && queryAssetTitle && results.length === 0 && !error && (
        <Paper className="empty-state" elevation={0}><SearchRounded /><Typography variant="h3">Похожих ассетов не найдено</Typography><Typography color="text.secondary">Попробуй снять фильтры или импортировать больше изображений.</Typography></Paper>
      )}
    </Box>
  );
}
