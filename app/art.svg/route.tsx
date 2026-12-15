import { CoverArt } from "@/components/cover-art";

export const dynamic = "force-static";

/** Draws every genre's artwork into one file while the site is being built */
export async function GET() {
  const { renderToStaticMarkup } = await import("react-dom/server");
  return new Response(renderToStaticMarkup(<CoverArt />), { headers: { "Content-Type": "image/svg+xml" } });
}
