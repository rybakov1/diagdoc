import type { Metadata } from "next";
import { adsEnabled } from "@/lib/ads";
import { MetrikaNavigation } from "@/components/metrika-navigation";
import { WorkspaceProvider } from "@/platform/store";
import { PlatformShell } from "@/components/platform/shell";
import "@fontsource-variable/manrope";
import "./globals.css";
import "./platform.css";
import "@xyflow/react/dist/style.css";
import "./refinement.css";
import "./site-layout.css";

export const metadata: Metadata = { title: { default: "DiagDoc — платформа диагностических знаний", template: "%s | DiagDoc" }, description: "Алгоритмы, проверки и практические случаи автомобильной диагностики." };

const counterId = 114867511;
const metrikaEnabled = process.env.NODE_ENV === "production";

// Queue the first hit in the document head, without waiting for React hydration.
const metrikaLoader = `
  (function (w, d) {
    if (!['diagdoc.ru', 'www.diagdoc.ru'].includes(w.location.hostname) || w.diagDocMetrikaPage) return;

    var page = w.location.origin + w.location.pathname;
    var referrer = d.referrer.split(/[?#]/, 1)[0];
    w.diagDocMetrikaPage = page;
    if (!w.ym) {
      w.ym = function () { (w.ym.a = w.ym.a || []).push(arguments); };
      w.ym.l = Date.now();
    }

    w.ym(${counterId}, 'init', {
      ssr: true, defer: true, webvisor: true, clickmap: true, ecommerce: 'dataLayer',
      referrer: referrer, url: page, accurateTrackBounce: true, trackLinks: true
    });
    w.ym(${counterId}, 'hit', page, { referer: referrer });

    var tagUrl = 'https://mc.yandex.ru/metrika/tag.js?id=${counterId}';
    if (!Array.from(d.scripts).some(function (script) { return script.src === tagUrl; })) {
      var tag = d.createElement('script');
      tag.async = true;
      tag.src = tagUrl;
      d.head.appendChild(tag);
    }
  })(window, document);
`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru">
      {(metrikaEnabled || adsEnabled) && <head>
        {metrikaEnabled && <script id="yandex-metrika" dangerouslySetInnerHTML={{ __html: metrikaLoader }} />}
        {adsEnabled && <>
          <script id="yandex-rtb" dangerouslySetInnerHTML={{ __html: "window.yaContextCb=window.yaContextCb||[]" }} />
          <script src="https://yandex.ru/ads/system/context.js" async />
        </>}
      </head>}
      <body>
        {metrikaEnabled && <>
          <noscript><img src={`https://mc.yandex.ru/watch/${counterId}`} alt=""
            style={{ position: "absolute", left: -9999 }} referrerPolicy="origin" loading="lazy" /></noscript>
          <MetrikaNavigation counterId={counterId} />
        </>}
        <WorkspaceProvider><PlatformShell>{children}</PlatformShell></WorkspaceProvider>
      </body>
    </html>
  );
}

