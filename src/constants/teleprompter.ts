import type { TeleprompterSettings, TeleprompterTextAlign } from '../types';
import { AlignCenter, AlignJustify, AlignLeft, AlignRight } from 'lucide-react';
import type React from 'react';

export const TELEPROMPTER_SETTINGS_KEY = 'dbe_tp_settings';

export const DEFAULT_TELEPROMPTER_SETTINGS: TeleprompterSettings = {
  speed: 2,
  fontSize: 48,
  lineHeight: 1.5,
  width: 80,
  isMirrored: false,
  enableCountdown: true,
  textAlign: 'center',
  theme: 'dark',
  bgColor: '#000000',
  textColor: '#ffffff',
};

export const TELEPROMPTER_ALIGNMENT_OPTIONS: Array<{
  value: TeleprompterTextAlign;
  label: string;
  shortLabel: string;
  icon: React.ElementType;
}> = [
  { value: 'center', label: 'Centralizado', shortLabel: 'Centro', icon: AlignCenter },
  { value: 'justify', label: 'Justificado', shortLabel: 'Justificado', icon: AlignJustify },
  { value: 'left', label: 'Esquerda', shortLabel: 'Esquerda', icon: AlignLeft },
  { value: 'right', label: 'Direita', shortLabel: 'Direita', icon: AlignRight },
];

export const readStoredTeleprompterSettings = (): TeleprompterSettings => {
  try {
    const stored = localStorage.getItem(TELEPROMPTER_SETTINGS_KEY);
    return stored
      ? { ...DEFAULT_TELEPROMPTER_SETTINGS, ...JSON.parse(stored) }
      : DEFAULT_TELEPROMPTER_SETTINGS;
  } catch {
    return DEFAULT_TELEPROMPTER_SETTINGS;
  }
};

export const saveStoredTeleprompterSettings = (settings: TeleprompterSettings) => {
  localStorage.setItem(TELEPROMPTER_SETTINGS_KEY, JSON.stringify(settings));
};
