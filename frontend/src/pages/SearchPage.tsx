import { useEffect, useMemo, useState } from 'react';
import {
  AutoAwesomeRounded, CheckCircleRounded, CloudUploadOutlined, ImageOutlined,
  SearchRounded, TuneRounded, CloseRounded,
} from '@mui/icons-material';
import {
  Alert, Box, Button, Chip, CircularProgress, Grid, IconButton, MenuItem,
  Paper, Select, Typography,
} from '@mui/material';
import PageTitle from '../shared/components/PageTitle';
import AssetCard from '../entities/asset/AssetCard';
import { useAssets } from '../entities/asset/AssetContext';
import { CATEGORIES, STYLES } from '../entities/asset/types';

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const ACCEPTED_TYPES = ['image/png', 'image/jpeg', 'image/webp'];

export default function SearchPage() {
  const { assets } = useAssets();
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [category, setCategory] = useState('All');
  const [style, setStyle] = useState('All');
  const [error, setError] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);

  useEffect(() => {
    if (!file) {
      setPreviewUrl('');
      return;
    }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const results = useMemo(() => {
    const fileWords = (file?.name ?? '').toLowerCase().replace(/\.[^.]+$/, '').split(/[^a-zа-я0-9]+/i).filter((word) => word.length > 2);
    return assets
      .filter((asset) => (category === 'All' || asset.category === category))
      .filter((asset) => (style === 'All' || asset.style === style))
      .map((asset) => {
        const tagMatches = asset.tags.filter((tag) => fileWords.some((word) => tag.toLowerCase().includes(word) || word.includes(tag.toLowerCase()))).length;
        const titleMatches = fileWords.some((word) => asset.title.toLowerCase().includes(word));
        const score = (style === 'All' ? 0 : 2) + (category === 'All' ? 0 : 2) + tagMatches * 2 + (titleMatches ? 1 : 0);
        return { asset, score };
      })
      .sort((a, b) => b.score - a.score || a.asset.title.localeCompare(b.asset.title))
      .slice(0, 4)
      .map(({ asset }) => asset);
  }, [assets, category, style, file]);

  const selectFile = (selected: File | undefined) => {
    if (!selected) return;
    setHasSearched(false);
    if (!ACCEPTED_TYPES.includes(selected.type)) {
      setFile(null);
      setError('Поддерживаются только PNG, JPG и WEBP.');
      return;
    }
    if (selected.size > MAX_FILE_SIZE) {
      setFile(null);
      setError('Размер файла не должен превышать 10 МБ.');
      return;
    }
    setError('');
    setFile(selected);
  };

  const handleSearch = async () => {
    if (!file) {
      setError('Сначала выбери изображение для поиска.');
      return;
    }
    setError('');
    setIsSearching(true);
    setHasSearched(false);
    // Demo mode: wait briefly and show prepared examples, not an ML similarity score.
    await new Promise((resolve) => window.setTimeout(resolve, 650));
    setIsSearching(false);
    setHasSearched(true);
  };

  return (
    <Box>
      <PageTitle eyebrow="STYLE MATCHING" title="Поиск похожих" description="Загрузи референс, чтобы подобрать ассеты с похожей визуальной эстетикой." />
      <Paper className="search-workspace" elevation={0}>
        <Box className="search-upload-panel">
          <Chip icon={<AutoAwesomeRounded />} label="IMAGE DISCOVERY" className="hero-chip" />
          <Typography variant="h2">Найди свой<br /><span>визуальный язык.</span></Typography>
          <Typography color="text.secondary">Добавь изображение — поиск покажет подборку демонстрационных ассетов из коллекции.</Typography>
          <label
            className={`upload-zone ${file ? 'has-file' : ''}`}
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => { event.preventDefault(); selectFile(event.dataTransfer.files[0]); }}
          >
            {previewUrl ? (
              <>
                <img src={previewUrl} alt="Предпросмотр загруженного изображения" className="upload-preview" />
                <Typography fontWeight={600}>{file?.name}</Typography>
                <IconButton className="remove-upload" onClick={(event) => { event.preventDefault(); setFile(null); setHasSearched(false); }} aria-label="Убрать изображение"><CloseRounded /></IconButton>
              </>
            ) : (
              <>
                <CloudUploadOutlined />
                <Typography fontWeight={600}>Перетащи изображение сюда</Typography>
                <Typography variant="body2">или выбери файл на устройстве</Typography>
              </>
            )}
            <Button variant="outlined" component="span">{file ? 'Выбрать другой файл' : 'Выбрать изображение'}</Button>
            <input hidden type="file" accept="image/png,image/jpeg,image/webp" onChange={(event) => selectFile(event.target.files?.[0])} />
            <Typography className="upload-caption">PNG, JPG или WEBP · до 10 МБ</Typography>
          </label>
          {error && <Alert severity="error" sx={{ mt: 2, fontSize: 12 }}>{error}</Alert>}
          {file && !error && <Alert icon={<CheckCircleRounded />} severity="success" sx={{ mt: 2, fontSize: 12 }}>Изображение готово к поиску.</Alert>}
        </Box>
        <Box className="search-options-panel">
          <Typography className="eyebrow">SEARCH SETTINGS</Typography>
          <Typography variant="h3" className="options-title">Настройки поиска</Typography>
          <Typography className="field-label">Категория ассета</Typography>
          <Select fullWidth size="small" value={category} onChange={(event) => setCategory(event.target.value)}>
            <MenuItem value="All">Все категории</MenuItem>
            {CATEGORIES.map((item) => <MenuItem key={item} value={item}>{item}</MenuItem>)}
          </Select>
          <Typography className="field-label">Художественный стиль</Typography>
          <Select fullWidth size="small" value={style} onChange={(event) => setStyle(event.target.value)}>
            <MenuItem value="All">Любой стиль</MenuItem>
            {STYLES.map((item) => <MenuItem key={item} value={item}>{item}</MenuItem>)}
          </Select>
          <Box className="match-mode-card">
            <TuneRounded />
            <Box>
              <Typography fontWeight={600}>Стилевое сходство</Typography>
              <Typography variant="body2" color="text.secondary">Демо-ранжирование учитывает выбранные категорию, стиль и совпадения слов с названием файла и тегами.</Typography>
            </Box>
          </Box>
          <Button fullWidth variant="contained" onClick={handleSearch} disabled={isSearching} startIcon={isSearching ? <CircularProgress size={16} color="inherit" /> : <SearchRounded />}>
            {isSearching ? 'Подбираем ассеты…' : 'Запустить поиск'}
          </Button>
          <Typography variant="caption" color="text.secondary">Это демонстрационное ранжирование по метаданным каталога, а не анализ пикселей или работа нейросети.</Typography>
        </Box>
      </Paper>
      {hasSearched && (
        <Box className="search-results-section">
          <Box className="section-heading-row">
            <Box><Typography className="eyebrow">DEMO MATCHES</Typography><Typography variant="h2" className="section-heading">Подходящие ассеты</Typography></Box>
            <Chip icon={<ImageOutlined />} label={`${results.length} результатов`} className="hero-chip" />
          </Box>
          {results.length ? <Grid container spacing={2.2}>{results.map((asset) => <Grid key={asset.id} size={{ xs: 12, sm: 6, lg: 3 }}><AssetCard asset={asset} /></Grid>)}</Grid> : <Paper className="empty-state" elevation={0}><SearchRounded /><Typography variant="h3">Подходящих ассетов нет</Typography><Typography color="text.secondary">Измени фильтры и попробуй ещё раз.</Typography></Paper>}
        </Box>
      )}
    </Box>
  );
}
