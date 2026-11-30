import { useEffect, useState } from 'react';
export const pages = {
  overview: 'Overview',
  new: 'New Document',
  sessions: 'Document Sessions',
  flight: 'Flight Check',
  intelligence: 'Document Intelligence',
  actions: 'Action Center',
  letter: 'Letter Studio',
  ledger: 'Privacy Ledger',
  lab: 'Hybrid AI Lab',
  settings: 'Settings',
} as const;
export type Page = keyof typeof pages;
const read = (): Page => {
  const value = location.hash.slice(1);
  return value in pages ? (value as Page) : 'overview';
};
export function useNavigation() {
  const [page, setPage] = useState<Page>(read);
  useEffect(() => {
    const update = () => setPage(read());
    window.addEventListener('hashchange', update);
    return () => window.removeEventListener('hashchange', update);
  }, []);
  return {
    page,
    navigate: (next: Page) => {
      location.hash = next;
      setPage(next);
    },
  };
}
