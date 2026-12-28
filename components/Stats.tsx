'use client';

import { Analytics } from '@vercel/analytics/next';

// Everything after # is the bouquet itself, names and note included, so it is never sent
export default function Stats() {
  return <Analytics beforeSend={(event) => ({ ...event, url: event.url.split('#')[0] })} />;
}
