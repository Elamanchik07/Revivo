export const colors = {
  primary: {
    default: '#E53935', // Revivo Red
    light: '#EF5350',
    dark: '#C62828',
    transparent: 'rgba(229, 57, 53, 0.1)',
  },
  background: {
    default: '#F9FAFB', // Light gray background
    paper: '#FFFFFF',
    dark: '#111827',
  },
  text: {
    primary: '#111827', // Gray-900
    secondary: '#4B5563', // Gray-600
    muted: '#9CA3AF', // Gray-400
    inverse: '#FFFFFF',
  },
  border: {
    default: '#E5E7EB', // Gray-200
    light: '#F3F4F6', // Gray-100
    dark: '#D1D5DB', // Gray-300
  },
  status: {
    success: '#10B981',
    successLight: '#D1FAE5',
    warning: '#F59E0B',
    warningLight: '#FEF3C7',
    error: '#EF4444',
    errorLight: '#FEE2E2',
    info: '#3B82F6',
    infoLight: '#DBEAFE',
  },
  gradients: {
    primary: ['#E53935', '#C62828'] as const,
    dark: ['#111827', '#1F2937'] as const,
    fade: ['rgba(255,255,255,0)', 'rgba(255,255,255,1)'] as const,
  }
};
