import Canvas from "@/components/Canvas";
import ArchivalWall from "@/components/ArchivalWall";
import { notFound } from "next/navigation";

const VALID_PAGES = ["grim", "spectacle", "sinphony"];
const ARCHIVAL_PAGES = ["spectacle", "sinphony"];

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
  if (ARCHIVAL_PAGES.includes(page)) {
    return <ArchivalWall pageName={page} />;
  }
  return <Canvas pageName={page} />;
}
