import type { Metadata } from "next";
import { siteConfig, isPreviewDeployment } from "@/lib/site-config";
import type { Route } from "@/lib/site-config";
import { loadPageContent } from "@/lib/content-loader";
import { PageRenderer } from "@/components/PageRenderer";

const route: Route = {
  path: "/print-labels-from-excel/",
  contentKey: "print-labels-from-excel",
  title: "Print Labels from Excel: Price List and Receiving Sheet",
  description: "Learn how to print labels from Excel when your price list and receiving sheet are on separate tabs. Keep leading zeros, match SKUs and print for units received.",
  index: true,
  canonical: "/print-labels-from-excel/",
  navLabel: "Print Labels from Excel",
  routeArchetype: "article_guide",
  coverageMode: "direct_screen",
  lastModified: "2026-12-30",
};

export async function generateMetadata(): Promise<Metadata> {
  const content = await loadPageContent(route.contentKey, route);
  return {
    title: content.title || route.title || content.h1,
    description: (content.description || route.description || content.heroText || content.h1).slice(0, 300),
    robots: isPreviewDeployment()
      ? { index: false, follow: false }
      : { index: route.index, follow: true },
  };
}

export default async function PrintLabelsFromExcelPage() {
  const content = await loadPageContent(route.contentKey, route);
  return <PageRenderer route={route} content={content} config={siteConfig} />;
}
