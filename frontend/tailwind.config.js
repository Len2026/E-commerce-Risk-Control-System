/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: {
          950: '#080d18',
          900: '#0b1220',
          850: '#0e1626',
          800: '#111a2e',
        },
        card: '#131c2e',
        line: 'rgba(148,163,184,0.15)',
        // 更明显的分隔/悬停描边
        'line-strong': 'rgba(148,163,184,0.3)',
        brand: {
          DEFAULT: '#22d3ee',
          dim: '#0e7490',
        },
        // 统一风险光谱：低 / 中 / 高
        risk: {
          low: '#2dd4bf',
          medium: '#f59e0b',
          mid: '#f59e0b',
          high: '#fb7185',
        },
        // 辅助紫，仅用于数据对比
        aux: '#a78bfa',
        compare: '#a78bfa',
        // 抬高中性文字的亮度，确保深色背景下正文/辅助信息满足 AA 对比度
        slate: {
          400: '#a3b1c6',
          500: '#8b9bb4',
          600: '#7284a0',
          700: '#5b6c88',
        },
        danger: '#ef4444',
        warn: '#f59e0b',
        ok: '#10b981',
      },
      fontFamily: {
        sans: [
          'Inter',
          '-apple-system',
          'BlinkMacSystemFont',
          'Segoe UI',
          'PingFang SC',
          'Hiragino Sans GB',
          'Microsoft YaHei',
          'sans-serif',
        ],
        mono: ['JetBrains Mono', 'SFMono-Regular', 'Consolas', 'Menlo', 'monospace'],
      },
      boxShadow: {
        // 双层描边 + 顶部内高光 + 柔和外投影
        card:
          'inset 0 1px 0 rgba(255,255,255,0.045), inset 0 0 0 1px rgba(255,255,255,0.015), 0 1px 0 rgba(255,255,255,0.02), 0 24px 50px -34px rgba(0,0,0,0.95)',
        'card-hover':
          'inset 0 1px 0 rgba(255,255,255,0.06), inset 0 0 0 1px rgba(255,255,255,0.02), 0 0 0 1px rgba(34,211,238,0.12), 0 28px 60px -34px rgba(0,0,0,1)',
        glow: '0 0 24px -6px rgba(34,211,238,0.55)',
        'glow-sm': '0 0 14px -2px rgba(34,211,238,0.5)',
        panel: '0 30px 80px -44px rgba(0,0,0,0.95)',
      },
      // 开启 0~100 全量透明度刻度，支持 /12、/15、/45 等细粒度透明度
      opacity: Object.fromEntries(
        Array.from({ length: 101 }, (_, index) => [String(index), String(index / 100)]),
      ),
      keyframes: {
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'slide-in': {
          '0%': { opacity: '0', transform: 'translateX(24px)' },
          '100%': { opacity: '1', transform: 'translateX(0)' },
        },
        'pulse-dot': {
          '0%': { boxShadow: '0 0 0 0 rgba(34,211,238,0.45)' },
          '70%': { boxShadow: '0 0 0 8px rgba(34,211,238,0)' },
          '100%': { boxShadow: '0 0 0 0 rgba(34,211,238,0)' },
        },
        shimmer: {
          '100%': { transform: 'translateX(100%)' },
        },
        // 雷达扫描环 / 巡回光环
        scan: {
          '0%': { transform: 'rotate(0deg)' },
          '100%': { transform: 'rotate(360deg)' },
        },
        // 轻柔漂浮，用于装饰光斑
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-6px)' },
        },
        // 点阵背景缓慢呼吸
        'grid-fade': {
          '0%, 100%': { opacity: '0.5' },
          '50%': { opacity: '0.9' },
        },
        // 列表逐条进入
        stagger: {
          '0%': { opacity: '0', transform: 'translateY(6px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: {
        'fade-up': 'fade-up 0.35s ease-out both',
        'slide-in': 'slide-in 0.25s ease-out both',
        'pulse-dot': 'pulse-dot 1.6s ease-out infinite',
        shimmer: 'shimmer 1.8s ease-in-out infinite',
        scan: 'scan 14s linear infinite',
        float: 'float 7s ease-in-out infinite',
        'grid-fade': 'grid-fade 9s ease-in-out infinite',
        stagger: 'stagger 0.4s ease-out both',
      },
    },
  },
  plugins: [],
}
