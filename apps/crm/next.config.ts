import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  agentRules: false,
  // La sección se llamaba /embudo: las direcciones antiguas siguen llevando al lugar correcto.
  async redirects() {
    return [
      { source: "/embudo", destination: "/negocios", permanent: true },
      {
        source: "/embudo/:ruta*",
        destination: "/negocios/:ruta*",
        permanent: true,
      },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
