import type { Metadata } from "next";
import { MotionProvider } from "@/components/MotionProvider";
import { PrivacyProvider } from "@/components/PrivacySheet";
import { Cursor } from "@/components/Cursor";
import { StoreProvider } from "@/components/loja/StoreProvider";
import { StoreHeader } from "@/components/loja/StoreHeader";
import { StoreFooter } from "@/components/loja/StoreFooter";
import { CartDrawer } from "@/components/loja/CartDrawer";
import { SearchOverlay } from "@/components/loja/SearchOverlay";
import { getCatalog } from "@/lib/loja/data";
import "./loja.css";

export const metadata: Metadata = {
  title: { default: "Loja | NXU — NEXT YOU", template: "%s | Loja NXU" },
  description: "Loja oficial NXU — NEXT YOU. Camisas, acessórios e lançamentos.",
  alternates: { canonical: "/loja" },
  // Fora do Google enquanto as fotos forem provisórias. Remova ao lançar a loja.
  robots: { index: false, follow: false },
};

export default async function LojaLayout({ children }: { children: React.ReactNode }) {
  const products = await getCatalog();
  return (
    <MotionProvider>
      <PrivacyProvider>
        <StoreProvider products={products}>
          <div className="lj">
            <StoreHeader />
            <main>{children}</main>
            <StoreFooter />
            <CartDrawer />
            <SearchOverlay />
          </div>
          <Cursor />
        </StoreProvider>
      </PrivacyProvider>
    </MotionProvider>
  );
}
