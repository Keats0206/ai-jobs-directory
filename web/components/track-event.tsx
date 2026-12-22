'use client';

import { useEffect } from 'react';
import { track } from '@/lib/analytics';

/** Fires one analytics event when a server-rendered page loads, e.g. a confirmation screen. */
export function TrackEvent({ name }: { name: string }) {
  useEffect(() => { track(name); }, [name]);
  return null;
}
