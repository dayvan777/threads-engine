import "../../globals.css";
import { fontClasses } from "../../fonts";
import { loadPublicScan } from "@/server/publicScan";

export default async function ShareLayout({ children, params }: LayoutProps<"/s/[slug]">) {
  const { slug } = await params;
  const scan = await loadPublicScan(slug);
  return (
    <html lang={scan?.locale ?? "de"} className={`${fontClasses} h-full antialiased`}>
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
