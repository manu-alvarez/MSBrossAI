import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig(({mode})=>({
  plugins: [react()],
  base: '/app/gas-station/',
  build: mode==='practice'?{assetsDir:'assets-base/assets',outDir:'dist-practice'}:undefined,
}))
