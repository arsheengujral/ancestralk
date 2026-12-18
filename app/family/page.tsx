import { Suspense } from 'react';
import FamilyScreen from '@/components/app/FamilyScreen';

export const metadata = { title: 'Family' };

export default function Page() {
  return <Suspense><FamilyScreen /></Suspense>;
}
