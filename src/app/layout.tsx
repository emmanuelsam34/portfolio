import "@/once-ui/styles/index.scss";
import "@/once-ui/tokens/index.scss";
import "./theme.scss";

import classNames from "classnames";
import { Caveat, Figtree, Fraunces, Source_Code_Pro } from "next/font/google";

import { Footer, Header, RouteGuard } from "@/components";
import { Motion } from "@/components/Motion";
import { Loader } from "@/components/Loader";
import { SiteChrome } from "@/components/SiteChrome";
import { baseURL, style } from "@/app/resources";
import { person, home, social, work } from "@/app/resources/content";

export async function generateMetadata() {
  return {
    metadataBase: new URL(`https://${baseURL}`),
    title: home.title,
    description: home.description,
    openGraph: {
      title: home.title,
      description: home.description,
      url: baseURL,
      siteName: person.name,
      locale: "en_US",
      type: "website",
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        "max-video-preview": -1,
        "max-image-preview": "large",
        "max-snippet": -1,
      },
    },
  };
}

const primary = Figtree({
  variable: "--font-primary",
  subsets: ["latin"],
  display: "swap",
});

const secondary = Fraunces({
  variable: "--font-secondary",
  subsets: ["latin"],
  display: "swap",
  style: ["normal", "italic"],
  axes: ["SOFT", "WONK", "opsz"],
});

const tertiary = Caveat({
  variable: "--font-tertiary",
  subsets: ["latin"],
  display: "swap",
  weight: ["700"],
});

const code = Source_Code_Pro({
  variable: "--font-code",
  subsets: ["latin"],
  display: "swap",
});

interface RootLayoutProps {
  children: React.ReactNode;
}

export default function RootLayout({ children }: RootLayoutProps) {
  return (
    <html
      lang="en"
      data-neutral={style.neutral}
      data-brand={style.brand}
      data-accent={style.accent}
      data-solid={style.solid}
      data-solid-style={style.solidStyle}
      data-theme={style.theme}
      data-border={style.border}
      data-surface={style.surface}
      data-transition={style.transition}
      className={classNames(primary.variable, secondary.variable, tertiary.variable, code.variable)}
      data-loading=""
    >
      <body>
        {/* Without JavaScript there is no loader: show and scroll the page normally */}
        <noscript>
          <style>{`[data-site-loader]{display:none!important}html[data-loading] body{overflow:auto!important}`}</style>
        </noscript>
        <Loader
          name={person.name}
          role={`Engineer, ${person.location.split(",")[0]}`}
          lines={home.loaderLines}
          shots={home.loaderShots
            .map((slug) => work.featuredProjects.find((p) => p.slug === slug)?.images[0])
            .filter((src): src is string => Boolean(src))
            .map((src) => src.replace("w=1600", "w=520"))}
        />
        <div className="paper" aria-hidden="true" />
        <div className="grain" aria-hidden="true" />
        <Header />
        <main style={{ flex: 1, position: "relative" }}>
          <RouteGuard>{children}</RouteGuard>
        </main>
        <SiteChrome
          footer={<Footer />}
          email={person.email}
          availability={person.availability}
          socials={social.map(({ name, link }) => ({ name, link }))}
        />
        <Motion word={person.firstName.toUpperCase()} />
      </body>
    </html>
  );
}
