// The sky follows Chennai time, as on the main Arumbu site.
import { useEffect, useState } from 'react';

export type Sky = 'm' | 'd' | 'e';

export function useSky() {
  const [sky, setSky] = useState<Sky>('d');
  useEffect(() => {
    const read = () => {
      const h = Number(new Intl.DateTimeFormat('en-GB', { hour: 'numeric', hourCycle: 'h23', timeZone: 'Asia/Kolkata' }).format(new Date()));
      setSky(h >= 5 && h < 10 ? 'm' : h >= 10 && h < 16 ? 'd' : 'e');
    };
    read();
    const timer = setInterval(read, 60_000);
    return () => clearInterval(timer);
  }, []);
  return sky;
}
