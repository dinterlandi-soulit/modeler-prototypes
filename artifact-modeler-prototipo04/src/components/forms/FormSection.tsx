import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Stack from '@mui/material/Stack';

export function FormSection({
  title,
  subtitle,
  action,
  children,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <Box sx={{ mb: 3 }}>
      <Stack direction="row" alignItems="baseline" sx={{ mb: 1.5 }} spacing={2}>
        <Box>
          <Typography variant="h6" sx={{ fontSize: 16 }}>
            {title}
          </Typography>
          {subtitle && (
            <Typography variant="caption" sx={{ opacity: 0.65, display: 'block' }}>
              {subtitle}
            </Typography>
          )}
        </Box>
        <Box sx={{ flexGrow: 1 }} />
        {action}
      </Stack>
      {children}
    </Box>
  );
}
