import type { FlowDiagram } from './types';

export interface FlowCategoryTheme {
  label: string;
  accent: string;
  border: string;
  tintBg: string;
  tintBorder: string;
  inkText: string;
  ringColor: string;
}

export function getFlowCategoryTheme(category: FlowDiagram['category']): FlowCategoryTheme {
  switch (category) {
    case 'seo':
      return {
        label: 'HTML5 & SEO',
        accent: '#E34F26',
        border: '#B83510',
        tintBg: '#FFF4F0',
        tintBorder: '#FDBA74',
        inkText: '#9A2D0D',
        ringColor: 'rgba(227, 79, 38, 0.28)'
      };
    case 'browser-api':
      return {
        label: 'Browser API',
        accent: '#1572B6',
        border: '#0E5080',
        tintBg: '#EFF8FF',
        tintBorder: '#93C5FD',
        inkText: '#0E4D7C',
        ringColor: 'rgba(21, 114, 182, 0.28)'
      };
    case 'http':
      return {
        label: 'HTTP & curl',
        accent: '#0891B2',
        border: '#0E7490',
        tintBg: '#ECFEFF',
        tintBorder: '#67E8F9',
        inkText: '#155E75',
        ringColor: 'rgba(8, 145, 178, 0.28)'
      };
    case 'devtools':
      return {
        label: 'DevTools',
        accent: '#059669',
        border: '#047857',
        tintBg: '#ECFDF5',
        tintBorder: '#6EE7B7',
        inkText: '#065F46',
        ringColor: 'rgba(5, 150, 105, 0.28)'
      };
    case 'backend':
      return {
        label: 'Backend & SQL',
        accent: '#4F46E5',
        border: '#3730A3',
        tintBg: '#EEF2FF',
        tintBorder: '#A5B4FC',
        inkText: '#312E81',
        ringColor: 'rgba(79, 70, 229, 0.28)'
      };
    case 'security':
      return {
        label: 'Web Security',
        accent: '#DC2626',
        border: '#991B1B',
        tintBg: '#FEF2F2',
        tintBorder: '#FCA5A5',
        inkText: '#991B1B',
        ringColor: 'rgba(220, 38, 38, 0.28)'
      };
  }
}
