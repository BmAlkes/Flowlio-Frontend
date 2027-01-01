import react from "@vitejs/plugin-react-swc";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";
import path from "path";
import { copyFileSync, cpSync } from "fs";

// Cloudflare Pages serves unknown paths (the app's own routes) from 404.html with a 404 status.
// Public pages get their own HTML, answering 200, from scripts/prerender-seo.mjs after the build.
const copyIndexTo404: import("vite").Plugin = {
  name: "copy-index-to-404",
  closeBundle() {
    copyFileSync("dist/index.html", "dist/404.html");
  },
};

// The whiteboard editor loads its fonts from /excalidraw-assets/ in production instead of a third-party CDN.
const copyExcalidrawFonts: import("vite").Plugin = {
  name: "copy-excalidraw-fonts",
  apply: "build",
  closeBundle() {
    cpSync("node_modules/@excalidraw/excalidraw/dist/prod/fonts", "dist/excalidraw-assets/fonts", { recursive: true });
  },
};

export default defineConfig({
  define: { "import.meta.env.VITE_APP_VERSION": JSON.stringify(process.env.CF_PAGES_COMMIT_SHA || process.env.APP_VERSION || "development") },
  plugins: [react(), tailwindcss(), copyIndexTo404, copyExcalidrawFonts],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  server: {
    port: 4000,
    open: "/",
  },
  build: {
    target: 'esnext',
    manifest: true, // read, then deleted, by scripts/prerender-seo.mjs
    minify: 'terser',
    terserOptions: {
      compress: {
        drop_console: true,
        drop_debugger: true,
      },
    },
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom'],
          ui: ['@radix-ui/react-accordion', '@radix-ui/react-aspect-ratio', '@radix-ui/react-avatar', '@radix-ui/react-checkbox', '@radix-ui/react-collapsible', '@radix-ui/react-dialog', '@radix-ui/react-dropdown-menu', '@radix-ui/react-label', '@radix-ui/react-menubar', '@radix-ui/react-popover', '@radix-ui/react-progress', '@radix-ui/react-scroll-area', '@radix-ui/react-select', '@radix-ui/react-separator', '@radix-ui/react-slot', '@radix-ui/react-switch', '@radix-ui/react-tabs', '@radix-ui/react-tooltip'],
          charts: ['recharts', 'react-calendar-timeline', '@rsagiev/gantt-task-react-19'],
          forms: ['@hookform/resolvers', 'react-hook-form', 'zod'],
          utils: ['clsx', 'class-variance-authority', 'tailwind-merge', 'date-fns', 'dayjs'],
          animations: ['framer-motion', 'gsap'],
          query: ['@tanstack/react-query', '@tanstack/react-query-devtools'],
        },
        chunkFileNames: 'assets/js/[name]-[hash].js',
        entryFileNames: 'assets/js/[name]-[hash].js',
        assetFileNames: 'assets/[ext]/[name]-[hash].[ext]',
      },
    },
    chunkSizeWarningLimit: 1000,
  },
  optimizeDeps: {
    include: ['react', 'react-dom'],
  },
});
