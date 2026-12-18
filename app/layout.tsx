import type { Metadata, Viewport } from 'next';
import { NextIntlClientProvider } from 'next-intl';
import { getLocale, getMessages } from 'next-intl/server';
import { cormorant, jost, directionFontVars } from '@/lib/fonts';
import { rtlLocales } from '@/i18n/request';
import { FlowProvider } from '@/components/FlowProvider';
import { DesignProvider } from '@/components/DesignProvider';
import LegacyChrome from '@/components/LegacyChrome';
import { BRAND } from '@/lib/brand';
import './globals.css';
import './ui.css';

export const metadata: Metadata = {
  title: `${BRAND.name} — ${BRAND.tagline}`,
  description:
    "Capture the voices, stories, and faces of everyone you love — so that a century from now, your great-grandchildren will know exactly who you were.",
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#FDFAF5',
};

// Applies the saved theme before first paint to avoid a flash of the default theme.
const THEME_INIT = `(function(){try{var t=localStorage.getItem('ank-theme');if(t&&t!=='heritage')document.body.setAttribute('data-theme',t);}catch(e){}})();`;

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const locale = await getLocale();
  const messages = await getMessages();
  const dir = rtlLocales.includes(locale) ? 'rtl' : 'ltr';

  return (
    <html lang={locale} dir={dir} className={`${cormorant.variable} ${jost.variable} ${directionFontVars}`}>
      <head>
        {/* Tabler icon webfont — matches the icon set used throughout the prototype. */}
        <link
          rel="stylesheet"
          href="https://cdn.jsdelivr.net/npm/@tabler/icons-webfont@3/dist/tabler-icons.min.css"
        />
      </head>
      <body>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT }} />
        <NextIntlClientProvider locale={locale} messages={messages}>
          <FlowProvider>
            <DesignProvider>
              <LegacyChrome>{children}</LegacyChrome>
            </DesignProvider>
          </FlowProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
