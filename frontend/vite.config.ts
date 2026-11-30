import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// 开发服务器：5173，接口统一代理到后端 8001（本机 8000 被代理软件占用），避免跨域
export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        // 拆分第三方大包，避免单个 chunk 过大
        manualChunks: {
          react: ['react', 'react-dom', 'react-router-dom'],
          echarts: ['echarts'],
          query: ['@tanstack/react-query'],
        },
      },
    },
    // echarts 已单独分包，放宽该 chunk 的体积告警阈值
    chunkSizeWarningLimit: 700,
  },
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8001',
        changeOrigin: true,
      },
    },
  },
})
