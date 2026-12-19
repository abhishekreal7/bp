import { permanentRedirect } from "next/navigation";
export default async function Product({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  permanentRedirect("/p/" + encodeURIComponent((await params).slug));
}
