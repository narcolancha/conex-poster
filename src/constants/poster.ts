import type { EnergyGrade } from '../types/template';

export const CANVAS_WIDTH = 877;
export const CANVAS_HEIGHT = 620;

export const ADMIN_PASSWORD = 'admin1234';

export const ENERGY_COLORS: Record<EnergyGrade, string> = {
  A: '#00A550',
  B: '#50B848',
  C: '#BAD135',
  D: '#FFF100',
  E: '#FFB615',
  F: '#F37021',
  G: '#ED1C24',
};

export const TEXT_FONT_OPTIONS = [
  'Inter',
] as const;

export const TEXT_QUICK_COLORS = ['#E4B75E', '#0b0805', '#E3E4E5'] as const;
