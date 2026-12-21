import Link from 'next/link';
import { BRAND } from '@/lib/brand';

export default function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="site-wrap site-footer-row">
        <div>
          <div className="site-brand">{BRAND.name}</div>
          <p className="site-note" style={{ marginTop: 8 }}>{BRAND.tagline}</p>
        </div>
        <nav aria-label="Footer" className="site-footer-links">
          <Link href="/auth">Sign in</Link>
          <Link href="/learn">Help and guides</Link>
          <Link href="/settings">Privacy and data</Link>
        </nav>
      </div>
      <div className="site-wrap site-note" style={{ paddingBottom: 32 }}>© {new Date().getFullYear()} {BRAND.name}. All rights reserved.</div>
    </footer>
  );
}
