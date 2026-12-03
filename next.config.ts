import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // pdfjs-dist 含 Node 专用代码，服务端运行时直接 require，不打包
  serverExternalPackages: ["pdfjs-dist"],
};

export default nextConfig;
