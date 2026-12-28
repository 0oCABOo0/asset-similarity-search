import type { ReactNode } from 'react';
import { Box, Typography } from '@mui/material';

interface PageTitleProps {
  eyebrow: string;
  title: string;
  description: string;
  action?: ReactNode;
}

export default function PageTitle({ eyebrow, title, description, action }: PageTitleProps) {
  return (
    <Box className="page-title-row">
      <Box>
        <Typography className="eyebrow">{eyebrow}</Typography>
        <Typography variant="h1" className="page-heading">{title}</Typography>
        <Typography color="text.secondary" className="page-description">{description}</Typography>
      </Box>
      {action && <Box className="page-title-action">{action}</Box>}
    </Box>
  );
}
