/** @type {import('next').NextConfig} */
const nextConfig = {
  // Que ninguna otra web pueda meter la nuestra en un marco (engaños) ni adivinar tipos de archivo
  poweredByHeader: false,
  headers: async () => [
    {
      source: "/:path*",
      headers: [
        { key: "X-Frame-Options", value: "SAMEORIGIN" },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      ],
    },
  ],
  // Fotos que la Dra. Gaby manda desde "Mensajes" (ya reducidas en el navegador)
  experimental: { serverActions: { bodySizeLimit: "5mb" } },
};

export default nextConfig;
