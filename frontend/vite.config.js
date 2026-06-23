import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react({
      babel: {
        plugins: [['babel-plugin-react-compiler']],
      },
    }),
  ],

  optimizeDeps: {
    // onnxruntime-web and transformers self-load assets/WASM — keep excluded to avoid bundling issues
    exclude: ['onnxruntime-web', '@xenova/transformers'],
  },

  resolve: {
    alias: {
      'onnxruntime-web': 'onnxruntime-web/dist/ort.min.js',
    },
  },

  build: {
    target: 'esnext',
  },

  // Required for certain dependencies like ONNX that expect node-like globals
  define: {
    global: 'window',
    'process.env': {},
  },

  // SharedArrayBuffer required for WASM threads (MediaPipe GPU delegate)
  server: {
    headers: {
      'Cross-Origin-Opener-Policy':   'same-origin',
      'Cross-Origin-Embedder-Policy': 'require-corp',
    },
  },
})
