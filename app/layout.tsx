import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import { ServiceWorkerRegister } from "@/components/pwa/service-worker-register";
import { PwaInstallSheet } from "@/components/pwa/pwa-install-sheet";
import { VisualViewportInsets } from "@/components/pwa/visual-viewport-insets";
import { AuthGate } from "@/components/auth/auth-gate";
import { QueryProvider } from "@/lib/query-provider";
import { PushNotificationSync } from "@/components/notifications/push-notification-sync";
import "@fortawesome/fontawesome-free/css/fontawesome.css";
import "@fortawesome/fontawesome-free/css/solid.css";
import "@fortawesome/fontawesome-free/css/regular.css";
import "@fortawesome/fontawesome-free/css/brands.css";
import "./globals.css";

const jakartaSans = Plus_Jakarta_Sans({
  variable: "--font-sans",
  subsets: ["latin"],
  display: "swap",
});

export const viewport: Viewport = {
  themeColor: [
    { media: "(display-mode: fullscreen)", color: "#00000000" },
    { media: "(display-mode: standalone)", color: "#00000000" },
    { color: "#00000000" },
  ],
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
};

export const metadata: Metadata = {
  title: "Liga TopSkor",
  description: "LTS Apps — aplikasi PWA resmi Liga TopSkor",
  applicationName: "Liga TopSkor",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Liga TopSkor",
  },
  other: {
    "mobile-web-app-capable": "yes",
  },
  formatDetection: {
    telephone: false,
  },
  icons: {
    icon: [
      { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
      { url: "/favicon.png", type: "image/png" },
    ],
    apple: "/apple-touch-icon.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      className={`${jakartaSans.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  var _filterRegex = /bis_skin_checked|bis_register|bis_frame_id|M_ID|200\.js|chrome-extension|moz-extension/i;

                  var _filterMessage = function(args) {
                    try {
                      if (!args || !args.length) return false;
                      for (var i = 0; i < args.length; i++) {
                        var a = args[i];
                        if (!a) continue;
                        if (typeof a === 'string') {
                          if (_filterRegex.test(a)) return true;
                        } else if (typeof a === 'object') {
                          var m = (a.message || "") + " " + (a.stack || "") + " " + (a.componentStack || "") + " " + (a.reason ? (a.reason.message || a.reason.stack || "") : "");
                          if (_filterRegex.test(m)) return true;
                        }
                      }
                    } catch(e) {}
                    return false;
                  };

                  var _origError = console.error ? console.error.bind(console) : null;
                  var _origWarn = console.warn ? console.warn.bind(console) : null;

                  if (_origError) {
                    console.error = function() {
                      if (_filterMessage(arguments)) return;
                      return _origError.apply(console, arguments);
                    };
                  }
                  if (_origWarn) {
                    console.warn = function() {
                      if (_filterMessage(arguments)) return;
                      return _origWarn.apply(console, arguments);
                    };
                  }

                  // 2. Intercept window.reportError, error, and unhandledrejection
                  if (typeof window.reportError === 'function') {
                    var origReport = window.reportError;
                    window.reportError = function(err) {
                      var msg = (err && (err.message || err.stack || String(err))) || '';
                      if (_filterRegex.test(msg)) return;
                      return origReport.apply(this, arguments);
                    };
                  }

                  window.addEventListener('error', function(e) {
                    var msg = (e && (e.message || (e.error && (e.error.message || e.error.stack)))) || '';
                    if (typeof msg === 'string' && _filterRegex.test(msg)) {
                      e.preventDefault();
                      e.stopImmediatePropagation();
                    }
                  }, true);

                  window.addEventListener('unhandledrejection', function(e) {
                    var reason = e && (e.reason || e.detail);
                    var msg = (reason && (reason.message || reason.stack || String(reason))) || '';
                    if (typeof msg === 'string' && _filterRegex.test(msg)) {
                      e.preventDefault();
                      e.stopImmediatePropagation();
                    }
                  }, true);

                  // 3. Remove bis_ attributes from any DOM nodes immediately
                  var cleanNode = function(node) {
                    if (!node || node.nodeType !== 1) return;
                    if (node.hasAttribute && node.hasAttribute('bis_skin_checked')) node.removeAttribute('bis_skin_checked');
                    if (node.hasAttribute && node.hasAttribute('bis_register')) node.removeAttribute('bis_register');
                    if (node.querySelectorAll) {
                      try {
                        var list = node.querySelectorAll('[bis_skin_checked],[bis_register]');
                        for (var i = 0; i < list.length; i++) {
                          list[i].removeAttribute('bis_skin_checked');
                          list[i].removeAttribute('bis_register');
                        }
                      } catch(e) {}
                    }
                  };

                  cleanNode(document.documentElement);
                  if (typeof document !== 'undefined') {
                    document.addEventListener('DOMContentLoaded', function() { cleanNode(document.documentElement); });
                  }
                  if (typeof window !== 'undefined') {
                    window.addEventListener('load', function() { cleanNode(document.documentElement); });
                  }

                  if (typeof MutationObserver !== 'undefined') {
                    var obs = new MutationObserver(function(mutations) {
                      for (var i = 0; i < mutations.length; i++) {
                        var m = mutations[i];
                        if (m.type === 'attributes' && m.attributeName && m.attributeName.indexOf('bis_') === 0) {
                          try { m.target.removeAttribute(m.attributeName); } catch(e) {}
                        } else if (m.type === 'childList') {
                          for (var j = 0; j < m.addedNodes.length; j++) {
                            cleanNode(m.addedNodes[j]);
                          }
                        }
                      }
                    });
                    obs.observe(document.documentElement, { attributes: true, subtree: true, childList: true });
                  }
                } catch (e) {}
              })();
            `,
          }}
        />
      </head>
      <body
        className="min-h-full font-sans bg-slate-100 text-slate-800 flex justify-center selection:bg-red-100 selection:text-[#C91D2E]"
        suppressHydrationWarning
      >
        {/* Container pembungkus maksimal seukuran layar mobile APK agar tetap rapi saat dibuka di desktop maupun hp */}
        <div
          className="w-full max-w-md min-h-dvh bg-transparent shadow-xl flex flex-col relative overflow-x-hidden"
          suppressHydrationWarning
        >
          <QueryProvider>
            <PushNotificationSync />
            <AuthGate>{children}</AuthGate>
          </QueryProvider>
        </div>
        <PwaInstallSheet />
        <VisualViewportInsets />
        <ServiceWorkerRegister />
        <Toaster />
      </body>
    </html>
  );
}
