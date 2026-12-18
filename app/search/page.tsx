import { Suspense } from 'react';
import SearchScreen from '@/components/app/SearchScreen';

export const metadata = { title: 'Search' };

export default function Page() {
  return <Suspense><SearchScreen /></Suspense>;
}
