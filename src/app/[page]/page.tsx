import Canvas from "@/components/Canvas";
import { notFound } from "next/navigation";

const VALID_PAGES = ["grim", "spectacle", "sinphony"];

export function generateStaticParams() {
  return VALID_PAGES.map((page) => ({ page }));
}

export default async function CanvasPage({
  params,
}: {
  params: Promise<{ page: string }>;
}) {
  const { page } = await params;
  if (!VALID_PAGES.includes(page)) {
    notFound();
  }
  return <Canvas pageName={page} />;
}
