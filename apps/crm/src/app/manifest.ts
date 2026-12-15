import type { MetadataRoute } from "next";

/** Permite instalar Huginn en la pantalla de inicio del celular. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Huginn · Yggdrasil",
    short_name: "Huginn",
    description: "Anota lo que pasó, antes de que se olvide.",
    start_url: "/huginn",
    scope: "/",
    display: "standalone",
    background_color: "#0b1713",
    theme_color: "#0b1713",
    icons: [
      { src: "/iconos/192", sizes: "192x192", type: "image/png" },
      { src: "/iconos/512", sizes: "512x512", type: "image/png" },
      {
        src: "/iconos/512-maskable",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
