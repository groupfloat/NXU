import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { StoreProvider } from "@/components/loja/StoreProvider";
import { StoreHeader } from "@/components/loja/StoreHeader";
import { StoreFooter } from "@/components/loja/StoreFooter";
import { CartDrawer } from "@/components/loja/CartDrawer";
import { SearchOverlay } from "@/components/loja/SearchOverlay";
import "./loja.css";

// Inter variável com eixo óptico: em tamanhos grandes vira "Inter Display".
const inter = Inter({ subsets: ["latin"], axes: ["opsz"], variable: "--font-loja", display: "swap" });

export const metadata: Metadata = {
  title: { default: "Loja | NXU — NEXT YOU", template: "%s | Loja NXU" },
  description: "Loja oficial NXU — NEXT YOU. Camisas, acessórios e lançamentos.",
  alternates: { canonical: "/loja" },
  // Fora do Google enquanto as fotos forem provisórias. Remova ao lançar a loja.
  robots: { index: false, follow: false },
};

export default function LojaLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={`lj ${inter.variable}`}>
      <StoreProvider>
        <StoreHeader />
        <main>{children}</main>
        <StoreFooter />
        <CartDrawer />
        <SearchOverlay />
      </StoreProvider>
    </div>
  );
}
