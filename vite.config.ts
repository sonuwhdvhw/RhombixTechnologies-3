import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  optimizeDeps: {
    // Pre-bundle heavy 3D libs so they don't block first load
    include: [
      'three',
      '@react-three/fiber',
      '@react-three/drei',
    ],
    exclude: ['epubjs', 'react-pdf'],
  },
  build: {
    rollupOptions: {
      output: {
        // Split heavy libs into separate chunks
        manualChunks: {
          'three-vendor': ['three', '@react-three/fiber', '@react-three/drei'],
          'pdf-vendor':   ['react-pdf'],
          'epub-vendor':  ['epubjs'],
          'charts':       ['recharts'],
        },
      },
    },
    chunkSizeWarningLimit: 1000,
  },
})
