import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', 'NEXT_PUBLIC_BASE_PATH')
  const mount = env.NEXT_PUBLIC_BASE_PATH || '/'
  return {
    base: mount.endsWith('/') ? mount : `${mount}/`,
    plugins: [react(), tailwindcss()],
    build: {
      // 已烘焙的帧图由 public 原样复制，保持按需加载。
      assetsInlineLimit: 0,
    },
  }
})
