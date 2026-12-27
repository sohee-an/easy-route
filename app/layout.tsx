import type { Metadata, Viewport } from "next";
import { SiteHeader } from "@/components/SiteHeader";
import { VisitorCount } from "@/components/VisitorCount";
import { CATCH_INSTALL } from "@/lib/catchInstall";
import { siteUrl } from "@/lib/site";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: "초보운전 길찾기, 어려운 곳 미리 보기 | 쉬운 길",
  appleWebApp: { title: "쉬운 길" },
  description:
    "초보운전자가 처음 가는 길에서 고속도로 합류, 유턴, 차로 변경이 어디쯤 나오는지 출발 전에 미리 보여드립니다. 덜 어려운 길도 찾아드립니다.",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f7f8f4" },
    { media: "(prefers-color-scheme: dark)", color: "#1a211d" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className="h-full antialiased">
      <body className="min-h-full flex flex-col">
        <script dangerouslySetInnerHTML={{ __html: CATCH_INSTALL }} />
        <SiteHeader />
        {children}
        <VisitorCount />
      </body>
    </html>
  );
}
