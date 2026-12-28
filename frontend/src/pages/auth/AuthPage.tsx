import { useState } from 'react';
import type { FormEvent } from 'react';
import { Alert, Box, Button, Container, Paper, TextField, Typography } from '@mui/material';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../features/auth/AuthContext';

interface AuthPageProps {
  mode: 'login' | 'register';
}

export default function AuthPage({ mode }: AuthPageProps) {
  const isRegister = mode === 'register';
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (isRegister) await register(email, password);
      else await login(email, password);
      const destination = (location.state as { from?: string } | null)?.from ?? '/';
      navigate(destination, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось выполнить запрос.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box sx={{ minHeight: '100vh', display: 'grid', placeItems: 'center', py: 4 }}>
      <Container maxWidth="sm">
        <Paper elevation={0} sx={{ p: { xs: 3, sm: 5 }, border: '1px solid', borderColor: 'divider', borderRadius: 4 }}>
          <Typography className="eyebrow">УЧЁТНАЯ ЗАПИСЬ</Typography>
          <Typography variant="h1" sx={{ fontSize: { xs: 32, sm: 42 }, mb: 1 }}>
            {isRegister ? 'Создать аккаунт' : 'С возвращением'}
          </Typography>
          <Typography color="text.secondary" sx={{ mb: 3 }}>
            {isRegister ? 'Зарегистрируйся, чтобы сохранять свою коллекцию ассетов.' : 'Войди, чтобы открыть избранное и управлять ассетами.'}
          </Typography>
          {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
          <Box component="form" onSubmit={handleSubmit} sx={{ display: 'grid', gap: 2 }}>
            <TextField label="Электронная почта" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} />
            <TextField label="Пароль" type="password" autoComplete={isRegister ? 'new-password' : 'current-password'} required value={password} onChange={(event) => setPassword(event.target.value)} inputProps={{ minLength: isRegister ? 8 : 1, maxLength: 128 }} helperText={isRegister ? 'Не менее 8 символов' : undefined} />
            <Button type="submit" variant="contained" size="large" disabled={loading}>
              {loading ? 'Подождите…' : isRegister ? 'Зарегистрироваться' : 'Войти'}
            </Button>
          </Box>
          <Typography color="text.secondary" sx={{ mt: 3, textAlign: 'center' }}>
            {isRegister ? 'Уже есть аккаунт? ' : 'Нет аккаунта? '}
            <Box component={Link} to={isRegister ? '/login' : '/register'} sx={{ color: 'primary.main', fontWeight: 600 }}>
              {isRegister ? 'Войти' : 'Зарегистрироваться'}
            </Box>
          </Typography>
          <Button component={Link} to="/" color="inherit" sx={{ mt: 2 }} fullWidth>Вернуться в каталог</Button>
        </Paper>
      </Container>
    </Box>
  );
}
