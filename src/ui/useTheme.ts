import { useEffect, useState } from 'react';
type Preference = 'system' | 'light' | 'dark';
function readPreference(): Preference {
  try {
    const stored = localStorage.getItem('papershield-theme');
    return stored === 'light' || stored === 'dark' ? stored : 'system';
  } catch {
    return 'system';
  }
}
export function useTheme() {
  const [preference, setPreference] = useState<Preference>(readPreference);
  const [systemDark, setSystemDark] = useState(
    () => window.matchMedia('(prefers-color-scheme: dark)').matches,
  );
  const dark = preference === 'dark' || (preference === 'system' && systemDark);
  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const changed = (event: MediaQueryListEvent) =>
      setSystemDark(event.matches);
    media.addEventListener('change', changed);
    return () => media.removeEventListener('change', changed);
  }, []);
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', dark ? '#191b24' : '#f6f5f9');
  }, [dark]);
  function choose(next: Preference) {
    const root = document.documentElement;
    root.classList.add('themeSwitching');
    window.setTimeout(() => root.classList.remove('themeSwitching'), 320);
    setPreference(next);
    try {
      if (next === 'system') localStorage.removeItem('papershield-theme');
      else localStorage.setItem('papershield-theme', next);
    } catch {
      /* Theme switching also works when storage is unavailable. */
    }
  }
  return {
    dark,
    preference,
    toggle: () => choose(dark ? 'light' : 'dark'),
    useSystem: () => choose('system'),
    choose,
  };
}
