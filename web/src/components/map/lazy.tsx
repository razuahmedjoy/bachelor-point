'use client';

import dynamic from 'next/dynamic';

/**
 * Maps render in the browser only (WebGL) and load their code on demand, so
 * pages stay fast and fully server-rendered for SEO everywhere else.
 */
const placeholder = () => <div aria-hidden className="skeleton size-full min-h-64 rounded-lg" />;

export const ListingsMapLazy = dynamic(() => import('./listings-map'), { ssr: false, loading: placeholder });
export const MiniMapLazy = dynamic(() => import('./mini-map'), { ssr: false, loading: placeholder });
export const LocationPickerLazy = dynamic(() => import('./location-picker'), { ssr: false, loading: placeholder });
