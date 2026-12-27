import { useEffect, useState } from 'react';

// Room for two columns: the same line the stylesheets draw.
export const DESKTOP = '(min-width: 900px) and (min-height: 500px)';
export const isDesktop = () => window.matchMedia?.(DESKTOP).matches ?? false;

// false until the browser says otherwise, so phones and the server render the same page
export function useDesktop() {
  const [desktop, setDesktop] = useState(false);
  useEffect(() => {
    const query = window.matchMedia?.(DESKTOP);
    if (!query) return;
    const read = () => setDesktop(query.matches);
    read();
    query.addEventListener('change', read);
    return () => query.removeEventListener('change', read);
  }, []);
  return desktop;
}
