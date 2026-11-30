import { useEffect, useState } from 'react';

const DENSITIES = ['compact', 'cozy', 'spacious'];
const UP_COLORS = ['red', 'green'];

function readStored(key, valid, fallback) {
  const v = localStorage.getItem(key);
  return valid.includes(v) ? v : fallback;
}

export default function useTweaks() {
  const [density,  setDensity]  = useState(() => readStored('tweaks.density',  DENSITIES, 'cozy'));
  const [upColor,  setUpColor]  = useState(() => readStored('tweaks.up',       UP_COLORS, 'red'));

  useEffect(() => {
    document.documentElement.setAttribute('data-density', density);
    localStorage.setItem('tweaks.density', density);
  }, [density]);

  useEffect(() => {
    document.documentElement.setAttribute('data-up', upColor);
    localStorage.setItem('tweaks.up', upColor);
  }, [upColor]);

  return {
    density, setDensity, DENSITIES,
    upColor, setUpColor, UP_COLORS,
  };
}
