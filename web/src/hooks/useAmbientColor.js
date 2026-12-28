import { useEffect, useState } from 'react';
import { extractAmbientPalette } from '../utils/colorExtract.js';

const CLASSIC_PALETTE = {
  primary: '#3f5eff',
  secondary: '#7b4dff',
  tertiary: '#0ea5e9',
  glow: 'rgba(68, 92, 255, 0.76)',
};

export function useAmbientColor(
  artworkUrl,
  colorMode = 'adaptive',
  customAccent = '#3f5eff',
  customSecondary = '#8b5cf6'
) {
  const [extracted, setExtracted] = useState(CLASSIC_PALETTE);

  useEffect(() => {
    let active = true;
    if (!artworkUrl || colorMode !== 'adaptive') {
      return;
    }
    extractAmbientPalette(artworkUrl).then((palette) => {
      if (active) setExtracted(palette);
    });
    return () => {
      active = false;
    };
  }, [artworkUrl, colorMode]);

  const palette =
    colorMode === 'custom'
      ? {
          primary: customAccent,
          secondary: customSecondary || '#8b5cf6',
          tertiary: customAccent,
          glow: `${customAccent}b8`,
        }
      : colorMode === 'adaptive'
        ? extracted
        : CLASSIC_PALETTE;

  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--accent-primary', palette.primary);
    root.style.setProperty('--accent-secondary', palette.secondary);
    root.style.setProperty('--accent-glow', palette.glow);
  }, [palette.primary, palette.secondary, palette.glow]);

  return palette;
}
