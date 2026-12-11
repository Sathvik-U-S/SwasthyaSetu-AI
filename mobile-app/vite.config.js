import fs from 'node:fs'
import path from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'
import basicSsl from '@vitejs/plugin-basic-ssl'

function copyOnnxWasmToDist() {
  return {
    name: 'copy-onnx-wasm-to-dist',
    apply: 'build',
    generateBundle() {
      const srcDir = path.resolve('node_modules/onnxruntime-web/dist')
      if (!fs.existsSync(srcDir)) return
      for (const file of fs.readdirSync(srcDir)) {
        if (file.startsWith('ort-wasm')) {
          this.emitFile({
            type: 'asset',
            fileName: `assets/${file}`,
            source: fs.readFileSync(path.join(srcDir, file)),
          })
        }
      }
    },
  }
}

export default defineConfig({
  plugins: [
    basicSsl(),
    react(),
    tailwindcss(),
    copyOnnxWasmToDist(),
    VitePWA({
      registerType: 'autoUpdate',
      workbox: {
        globPatterns: ['**/*.{js,css,html,onnx,wasm,mjs,json,png,svg}'],
        maximumFileSizeToCacheInBytes: 40 * 1024 * 1024,
      },
    }),
  ],
  optimizeDeps: {
    exclude: ['onnxruntime-web'],
  },
  server: {
    host: true,
    port: 5176,
  },
})
