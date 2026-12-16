import type { Metadata } from "next";
import { Cormorant_Garamond, Inter } from "next/font/google";
import { esDemo } from "@/modules/heimdall/entorno";
import "./globals.css";

const titulos = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-cormorant",
});
const textos = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: "Yggdrasil CRM",
  description: "Seguimiento de clientes y oportunidades",
  // La demo se comparte por enlace: que los buscadores no la indexen.
  ...(esDemo() && { robots: { index: false, follow: false } }),
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="es"
      className={`${titulos.variable} ${textos.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
