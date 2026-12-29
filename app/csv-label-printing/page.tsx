import type { Metadata } from "next";
import { siteConfig, isPreviewDeployment } from "@/lib/site-config";
import type { Route } from "@/lib/site-config";
import { loadPageContent } from "@/lib/content-loader";
import { PageRenderer } from "@/components/PageRenderer";

const route: Route = {
  path: "/csv-label-printing/",
  contentKey: "csv-label-printing",
  title: "CSV Label Printing From a Price List and a Receiving Sheet",
  description: "Match SKU to SKU across two original CSVs. TEA-054 is $8.75, ordered 5 and received 2, so print 2 Code 128 labels, not 5.",
  index: true,
  canonical: "/csv-label-printing/",
  navLabel: "CSV Label Printing",
  routeArchetype: "article_guide",
  coverageMode: "direct_screen",
  lastModified: "2026-12-29",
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

export default async function CsvLabelPrintingPage() {
  const content = await loadPageContent(route.contentKey, route);
  return <PageRenderer route={route} content={content} config={siteConfig} />;
}
