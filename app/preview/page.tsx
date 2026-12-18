import { Suspense } from 'react';
import type { Metadata } from 'next';
import PreviewStudio from '@/components/preview/PreviewStudio';

export const metadata: Metadata = { title: 'Design directions — preview' };

export default function PreviewPage() {
  return (
    <Suspense>
      <PreviewStudio />
    </Suspense>
  );
}
