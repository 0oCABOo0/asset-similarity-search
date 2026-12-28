import { useEffect, useState } from 'react';
import {
  Alert, Autocomplete, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle,
  MenuItem, TextField, Typography,
} from '@mui/material';
import { displayCategory } from '../../entities/asset/types';

interface CategoryOption {
  id: number;
  name: string;
  slug: string;
}

interface TagOption {
  id: number;
  name: string;
  slug: string;
}

interface NewAssetInput {
  title: string;
  category: string;
  file: File;
  tags: string[];
}

interface AddAssetDialogProps {
  open: boolean;
  categories: CategoryOption[];
  tags: TagOption[];
  onClose: () => void;
  onAdd: (asset: NewAssetInput) => Promise<void>;
}

const ACCEPTED_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];
const MAX_FILE_SIZE = 10 * 1024 * 1024;

export default function AddAssetDialog({ open, categories, tags: availableTags, onClose, onAdd }: AddAssetDialogProps) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open && categories.length > 0 && !categories.some((item) => item.name === category)) {
      setCategory(categories[0].name);
    }
  }, [open, categories, category]);

  useEffect(() => {
    if (!file) {
      setPreviewUrl('');
      return;
    }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const handleClose = () => {
    if (saving) return;
    setTitle('');
    setCategory(categories[0]?.name ?? '');
    setFile(null);
    setTags([]);
    setError('');
    onClose();
  };

  const selectFile = (selected: File | undefined) => {
    if (!selected) return;
    if (!ACCEPTED_TYPES.includes(selected.type)) {
      setError('Поддерживаются PNG, JPG, WEBP и GIF.');
      setFile(null);
      return;
    }
    if (selected.size > MAX_FILE_SIZE) {
      setError('Размер изображения не должен превышать 10 МБ.');
      setFile(null);
      return;
    }
    setError('');
    setFile(selected);
    if (!title.trim()) setTitle(selected.name.replace(/\.[^.]+$/, '').slice(0, 120));
  };

  const handleSubmit = async () => {
    if (title.trim().length < 2) {
      setError('Название должно содержать минимум два символа.');
      return;
    }
    if (!file) {
      setError('Выбери изображение для добавления.');
      return;
    }

    setSaving(true);
    setError('');
    try {
      await onAdd({ title: title.trim(), category, file, tags });
      setTitle('');
      setFile(null);
      setTags([]);
      setError('');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось добавить ассет.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onClose={handleClose} fullWidth maxWidth="sm">
      <DialogTitle sx={{ fontFamily: 'Space Grotesk', fontWeight: 600 }}>Добавить свой ассет</DialogTitle>
      <DialogContent sx={{ display: 'grid', gap: 2, pt: '12px !important' }}>
        {error && <Alert severity="error">{error}</Alert>}
        <TextField
          label="Название"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          helperText="Название появится в каталоге"
          autoFocus
        />
        <TextField select label="Категория" value={category} onChange={(event) => setCategory(event.target.value)}>
          {categories.map((item) => <MenuItem key={item.id} value={item.name}>{displayCategory(item.name)}</MenuItem>)}
        </TextField>
        <Autocomplete
          multiple
          freeSolo
          options={availableTags.map((item) => item.name)}
          value={tags}
          onChange={(_, values) => setTags(values.map((value) => value.trim()).filter(Boolean))}
          renderInput={(params) => (
            <TextField
              {...params}
              label="Теги"
              placeholder="Выбери или введи тег"
              helperText="Выбери существующие теги или введи свои. Нажми Enter после каждого (до 20 тегов)."
            />
          )}
        />
        <Box sx={{ display: 'grid', gap: 1 }}>
          <Button component="label" variant="outlined" disabled={saving}>
            {file ? 'Выбрать другое изображение' : 'Выбрать изображение'}
            <input hidden type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={(event) => { selectFile(event.target.files?.[0]); event.currentTarget.value = ''; }} />
          </Button>
          {previewUrl && (
            <Box sx={{ display: 'grid', justifyItems: 'center', gap: 1, p: 1.5, border: '1px solid rgba(255,255,255,.12)', borderRadius: 2 }}>
              <img src={previewUrl} alt="Предпросмотр ассета" style={{ maxWidth: '100%', maxHeight: 220, objectFit: 'contain', borderRadius: 8 }} />
              <Typography variant="caption" color="text.secondary">{file?.name}</Typography>
            </Box>
          )}
          <Typography variant="caption" color="text.secondary">PNG, JPG, WEBP или GIF · до 10 МБ. CLIP автоматически определит базовый стиль и добавит изображение в нейросетевой индекс.</Typography>
        </Box>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        <Button color="inherit" onClick={handleClose} disabled={saving}>Отмена</Button>
        <Button variant="contained" onClick={() => void handleSubmit()} disabled={saving || !categories.length}>
          {saving ? 'Анализируем и добавляем…' : 'Добавить в каталог'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
