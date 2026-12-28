import { useState } from 'react';
import {
  Button, Dialog, DialogActions, DialogContent, DialogTitle, MenuItem,
  TextField,
} from '@mui/material';
import type { Asset } from '../../entities/asset/types';
import { CATEGORIES, STYLES } from '../../entities/asset/types';

interface AddAssetDialogProps {
  open: boolean;
  onClose: () => void;
  onAdd: (asset: Omit<Asset, 'id' | 'updatedAt'>) => Promise<void>;
}

export default function AddAssetDialog({ open, onClose, onAdd }: AddAssetDialogProps) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [style, setStyle] = useState(STYLES[0]);
  const [imagePath, setImagePath] = useState('/assets/sword.svg');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleClose = () => {
    setTitle('');
    setCategory(CATEGORIES[0]);
    setStyle(STYLES[0]);
    setImagePath('/assets/sword.svg');
    setError('');
    onClose();
  };

  const handleSubmit = async () => {
    if (title.trim().length < 2) {
      setError('Название должно содержать минимум два символа.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await onAdd({
        title: title.trim(),
        category,
        style,
        description: 'Новый ассет, добавленный через интерфейс.',
        imagePath,
        tags: [category.toLowerCase(), style.toLowerCase()],
        colors: ['#8d9a84', '#c5a276', '#37463d'],
      });
      handleClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось добавить ассет.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onClose={handleClose} fullWidth maxWidth="xs">
      <DialogTitle sx={{ fontFamily: 'Space Grotesk', fontWeight: 600 }}>Добавить ассет</DialogTitle>
      <DialogContent sx={{ display: 'grid', gap: 2, pt: '12px !important' }}>
        <TextField
          label="Название"
          value={title}
          onChange={(event) => { setTitle(event.target.value); setError(''); }}
          error={Boolean(error)}
          helperText={error || 'Минимум два символа'}
          autoFocus
        />
        <TextField select label="Категория" value={category} onChange={(event) => setCategory(event.target.value)}>
          {CATEGORIES.map((item) => <MenuItem key={item} value={item}>{item}</MenuItem>)}
        </TextField>
        <TextField select label="Стиль" value={style} onChange={(event) => setStyle(event.target.value)}>
          {STYLES.map((item) => <MenuItem key={item} value={item}>{item}</MenuItem>)}
        </TextField>
        <TextField select label="Изображение-пример" value={imagePath} onChange={(event) => setImagePath(event.target.value)}>
          <MenuItem value="/assets/sword.svg">Ashen Greatsword</MenuItem>
          <MenuItem value="/assets/castle.svg">The Hollow Keep</MenuItem>
          <MenuItem value="/assets/forest.svg">Whispering Pines</MenuItem>
          <MenuItem value="/assets/rune.svg">Quiet Rune</MenuItem>
        </TextField>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        <Button color="inherit" onClick={handleClose} disabled={saving}>Отмена</Button>
        <Button variant="contained" onClick={() => void handleSubmit()} disabled={saving}>{saving ? 'Добавление…' : 'Добавить'}</Button>
      </DialogActions>
    </Dialog>
  );
}
