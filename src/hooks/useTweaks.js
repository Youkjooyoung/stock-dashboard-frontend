import { useEffect, useState } from 'react';

const UP_COLORS = ['red', 'green'];

function readStored(key, valid, fallback) {
  const v = localStorage.getItem(key);
  return valid.includes(v) ? v : fallback;
}

export default function useTweaks() {
  const [upColor,  setUpColor]  = useState(() => readStored('tweaks.up',       UP_COLORS, 'red'));

  useEffect(() => {
    document.documentElement.setAttribute('data-up', upColor);
    localStorage.setItem('tweaks.up', upColor);
  }, [upColor]);

  return {
    upColor, setUpColor, UP_COLORS,
  };
}
