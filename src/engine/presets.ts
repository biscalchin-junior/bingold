import type { BallColor, BingoConfig, BingoLetter, BingoPreset } from './types';

export const BALL_COLORS: Record<string, BallColor> = {
  gold: {
    id: 'gold',
    main: '#d97706',
    light: '#fcd34d',
    dark: '#92400e',
    ring: '#fbbf24',
    text: '#ffffff',
  },
  blue: {
    id: 'blue',
    main: '#2563eb',
    light: '#93c5fd',
    dark: '#1e3a8a',
    ring: '#3b82f6',
    text: '#ffffff',
  },
  red: {
    id: 'red',
    main: '#dc2626',
    light: '#fca5a5',
    dark: '#7f1d1d',
    ring: '#ef4444',
    text: '#ffffff',
  },
  green: {
    id: 'green',
    main: '#059669',
    light: '#6ee7b7',
    dark: '#064e3b',
    ring: '#10b981',
    text: '#ffffff',
  },
  orange: {
    id: 'orange',
    main: '#ea580c',
    light: '#fdba74',
    dark: '#7c2d12',
    ring: '#f97316',
    text: '#ffffff',
  },
  purple: {
    id: 'purple',
    main: '#7c3aed',
    light: '#c4b5fd',
    dark: '#4c1d95',
    ring: '#8b5cf6',
    text: '#ffffff',
  },
  teal: {
    id: 'teal',
    main: '#0d9488',
    light: '#5eead4',
    dark: '#134e4a',
    ring: '#14b8a6',
    text: '#ffffff',
  },
  pink: {
    id: 'pink',
    main: '#db2777',
    light: '#f9a8d4',
    dark: '#831843',
    ring: '#ec4899',
    text: '#ffffff',
  },
};

export const BINGO_PRESETS: BingoPreset[] = [
  {
    id: '1-75',
    name: 'Cartela 1 a 75 (Padrão)',
    shortLabel: '1 – 75',
    description: '75 bolinhas (5 linhas de 15) · Cartela 5×5 de 24 números',
    config: {
      presetId: '1-75',
      minNumber: 1,
      maxNumber: 75,
      cardNumbersCount: 24,
      useBingoLetters: false,
    },
  },
  {
    id: '0-75',
    name: 'Cartela 0 a 75',
    shortLabel: '0 – 75',
    description: '76 bolinhas (inclui o zero) · Cartela de 24 números',
    config: {
      presetId: '0-75',
      minNumber: 0,
      maxNumber: 75,
      cardNumbersCount: 24,
      useBingoLetters: false,
    },
  },
  {
    id: '1-100',
    name: 'Cartela 1 a 100',
    shortLabel: '1 – 100',
    description: '100 bolinhas (10 linhas de 10) · Cartela de 25 números',
    config: {
      presetId: '1-100',
      minNumber: 1,
      maxNumber: 100,
      cardNumbersCount: 25,
      useBingoLetters: false,
    },
  },
  {
    id: '0-100',
    name: 'Cartela 0 a 100',
    shortLabel: '0 – 100',
    description: '101 bolinhas (0 até 100) · Cartela de 25 números',
    config: {
      presetId: '0-100',
      minNumber: 0,
      maxNumber: 100,
      cardNumbersCount: 25,
      useBingoLetters: false,
    },
  },
  {
    id: '1-90',
    name: 'Cartela 1 a 90 (Comunitário)',
    shortLabel: '1 – 90',
    description: '90 bolinhas (9 linhas de 10) · Cartela de 15 números',
    config: {
      presetId: '1-90',
      minNumber: 1,
      maxNumber: 90,
      cardNumbersCount: 15,
      useBingoLetters: false,
    },
  },
];

export interface CardSizeQuickOption {
  count: number;
  label: string;
  suggestedRange: '0-75' | '1-75' | '1-90' | '0-100' | '1-100';
  hint: string;
}

export const CARD_SIZE_QUICK_OPTIONS: CardSizeQuickOption[] = [
  {
    count: 24,
    label: '24 números',
    suggestedRange: '1-75',
    hint: 'Cartela 5×5 com centro livre (1 a 75)',
  },
  {
    count: 25,
    label: '25 números',
    suggestedRange: '1-100',
    hint: 'Cartela cheia 5×5 (1 a 100)',
  },
  {
    count: 15,
    label: '15 números',
    suggestedRange: '1-90',
    hint: 'Cartela de 90 bolas',
  },
  {
    count: 30,
    label: '30 números',
    suggestedRange: '0-100',
    hint: 'Cartela especial de 0 a 100',
  },
];

export const DEFAULT_BINGO_CONFIG: BingoConfig = { ...BINGO_PRESETS[0].config };

export function supportsBingoLetters(_config: Pick<BingoConfig, 'minNumber' | 'maxNumber'>): boolean {
  return false;
}

export function getBingoLetter(
  _number: number,
  _config: Pick<BingoConfig, 'minNumber' | 'maxNumber' | 'useBingoLetters'>
): BingoLetter | null {
  // O sorteador exibe e canta apenas números, nunca letras.
  return null;
}

const ROW_PALETTE: BallColor[] = [
  BALL_COLORS.blue,
  BALL_COLORS.red,
  BALL_COLORS.green,
  BALL_COLORS.orange,
  BALL_COLORS.purple,
  BALL_COLORS.teal,
  BALL_COLORS.pink,
  BALL_COLORS.gold,
];

export function getBallColor(
  number: number,
  config: Pick<BingoConfig, 'minNumber' | 'maxNumber' | 'useBingoLetters'>
): BallColor {
  if (number === 0) {
    return BALL_COLORS.gold;
  }

  // Faixas de 15 para cartelas até 75 (5 linhas de cores) e faixas de 10 para cartelas até 100
  const groupSize = config.maxNumber <= 75 ? 15 : 10;
  const bucket = Math.floor((number - 1) / groupSize) % ROW_PALETTE.length;
  return ROW_PALETTE[Math.max(0, bucket)];
}

export function formatBallLabel(number: number, _letter: BingoLetter | null = null): string {
  return `${number}`;
}
