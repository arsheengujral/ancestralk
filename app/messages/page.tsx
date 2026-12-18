import { Suspense } from 'react';
import MessagesScreen from '@/components/app/MessagesScreen';

export const metadata = { title: 'Messages' };

export default function Page() {
  return <Suspense><MessagesScreen /></Suspense>;
}
