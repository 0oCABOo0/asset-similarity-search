import { createTheme } from '@mui/material/styles';

const theme = createTheme({
  palette: {
    mode: 'dark',
    primary: { main: '#b7ef91', contrastText: '#172016' },
    secondary: { main: '#d7a6ff' },
    background: { default: '#111411', paper: '#1a201b' },
    text: { primary: '#eef1e9', secondary: '#9ba69b' },
    divider: 'rgba(220, 235, 215, 0.10)',
  },
  shape: { borderRadius: 14 },
  typography: {
    fontFamily: 'DM Sans, Arial, sans-serif',
    h1: { fontFamily: 'Space Grotesk, sans-serif', fontWeight: 600, letterSpacing: '-0.04em' },
    h2: { fontFamily: 'Space Grotesk, sans-serif', fontWeight: 600, letterSpacing: '-0.03em' },
    h3: { fontFamily: 'Space Grotesk, sans-serif', fontWeight: 600, letterSpacing: '-0.02em' },
    button: { textTransform: 'none', fontWeight: 600 },
  },
  components: {
    MuiButton: { styleOverrides: { root: { borderRadius: 10, minHeight: 40 } } },
    MuiCard: { styleOverrides: { root: { backgroundImage: 'none', border: '1px solid rgba(220,235,215,0.08)' } } },
    MuiPaper: { styleOverrides: { root: { backgroundImage: 'none' } } },
  },
});

export default theme;
