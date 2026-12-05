import { fileURLToPath } from 'node:url'
import { defineConfig, type PluginOption } from 'vite'
import react from '@vitejs/plugin-react'

// 两种产物：
//   pnpm build         -> dist/          常规静态站（部署到任意子目录都能跑，base 为相对路径）
//   pnpm build:single  -> dist-single/   单文件 HTML（双击就能开、可以微信发）
//   单文件模式依赖 vite-plugin-singlefile，未安装时会降级为普通构建。
//
// 从仓库根目录构建时，脚本会用 --outDir ../dist 把产物提到根目录，见根的 package.json。
export default defineConfig(async ({ mode }) => {
  const single = mode === 'single'
  const plugins: PluginOption[] = [react()]

  if (single) {
    try {
      const { viteSingleFile } = await import('vite-plugin-singlefile')
      plugins.push(viteSingleFile())
    } catch {
      console.warn('[build:single] 未安装 vite-plugin-singlefile，按普通模式构建')
    }
  }

  return {
    // 相对路径：产物放在 /some/sub/dir/ 下也不会 404
    base: './',
    resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
    plugins,
    build: {
      outDir: single ? 'dist-single' : 'dist',
      emptyOutDir: true,
      assetsInlineLimit: single ? 100_000_000 : 4096,
      chunkSizeWarningLimit: 2000,
    },
  }
})
