import { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import {
  AutoAwesomeRounded, FavoriteBorderRounded, GridViewRounded, MenuRounded,
  SearchRounded, CloseRounded,
} from '@mui/icons-material';
import {
  Avatar, Box, Divider, Drawer, IconButton, List, ListItemButton,
  ListItemIcon, ListItemText, Toolbar, Typography, useMediaQuery,
} from '@mui/material';
import { useTheme } from '@mui/material/styles';

const drawerWidth = 248;
const navigation = [
  { label: 'Каталог', to: '/', icon: <GridViewRounded /> },
  { label: 'Поиск похожих', to: '/search', icon: <SearchRounded /> },
  { label: 'Избранное', to: '/favorites', icon: <FavoriteBorderRounded /> },
];

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <Box className="sidebar-content">
      <Box className="brand-lockup">
        <Box className="brand-mark"><AutoAwesomeRounded /></Box>
        <Box>
          <Typography className="brand-name">Asset Atelier</Typography>
          <Typography className="brand-caption">GRAPHIC LIBRARY</Typography>
        </Box>
      </Box>
      <Typography className="nav-section-label">WORKSPACE</Typography>
      <List disablePadding className="nav-list">
        {navigation.map((item) => (
          <ListItemButton
            key={item.to}
            component={NavLink}
            to={item.to}
            end={item.to === '/'}
            onClick={onNavigate}
            className="nav-link"
          >
            <ListItemIcon>{item.icon}</ListItemIcon>
            <ListItemText primary={item.label} />
          </ListItemButton>
        ))}
      </List>
      <Box className="sidebar-bottom">
        <Divider />
        <Box className="profile-row">
          <Avatar sx={{ width: 34, height: 34, bgcolor: '#354b3d', color: '#c5f49f', fontSize: 13 }}>AA</Avatar>
          <Box>
            <Typography className="profile-name">Asset Library</Typography>
            <Typography className="profile-role">Локальная коллекция</Typography>
          </Box>
          <Box className="online-dot" />
        </Box>
      </Box>
    </Box>
  );
}

export default function AppLayout() {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <Box className="app-shell">
      <Drawer
        variant={isMobile ? 'temporary' : 'permanent'}
        open={!isMobile || mobileOpen}
        onClose={() => setMobileOpen(false)}
        ModalProps={{ keepMounted: true }}
        sx={{ '& .MuiDrawer-paper': { width: drawerWidth, boxSizing: 'border-box' } }}
      >
        {isMobile && (
          <Box className="mobile-drawer-close">
            <IconButton onClick={() => setMobileOpen(false)} aria-label="Закрыть меню"><CloseRounded /></IconButton>
          </Box>
        )}
        <SidebarContent onNavigate={() => setMobileOpen(false)} />
      </Drawer>
      <Box component="main" className="main-column" sx={{ ml: { md: `${drawerWidth}px` } }}>
        <Toolbar className="topbar" disableGutters>
          <IconButton className="mobile-menu-button" onClick={() => setMobileOpen(true)} aria-label="Открыть меню">
            <MenuRounded />
          </IconButton>
          <Box className="topbar-breadcrumb">
            <Typography variant="body2" color="text.secondary">LIBRARY</Typography>
            <Box className="breadcrumb-separator" />
            <Typography variant="body2">Creative assets</Typography>
          </Box>
          <Box className="topbar-right">
            <Box className="status-pill"><span /> Все системы работают</Box>
            <Avatar sx={{ width: 32, height: 32, bgcolor: '#d7a6ff', color: '#241c30', fontSize: 12, fontWeight: 700 }}>A</Avatar>
          </Box>
        </Toolbar>
        <Box className="page-container">
          <Outlet />
        </Box>
      </Box>
    </Box>
  );
}
