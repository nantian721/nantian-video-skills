import { defineConfig } from 'vite'

// Keep the reviewed index and covers in docs/. A checkout works without npm.
export default defineConfig({
  base: './',
  publicDir: false,
  build: {
    outDir: 'docs', emptyOutDir: false,
    rollupOptions: { output: {
      entryFileNames: 'assets/gallery.js',
      assetFileNames: 'assets/gallery.[ext]'
    }}
  }
})
