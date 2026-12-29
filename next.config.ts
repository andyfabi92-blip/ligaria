import path from 'node:path';
import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // Fija la raíz del proyecto (evita que Next la deduzca del package-lock de la carpeta padre).
  outputFileTracingRoot: path.join(__dirname)
};

export default nextConfig;
