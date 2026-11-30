import { spawnSync } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

/**
 * Vite 启动器：将 TMP/TEMP 指向项目内 node_modules/.tmp。
 * 部分 Windows 环境下 esbuild 清理系统临时文件会被拒绝（Access denied），
 * 统一切到项目内可避免构建/开发服务器异常退出；跨平台同样安全。
 */
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const tmpDir = path.join(root, 'node_modules', '.tmp')
mkdirSync(tmpDir, { recursive: true })

const env = { ...process.env, TMP: tmpDir, TEMP: tmpDir, TMPDIR: tmpDir }
const viteBin = path.join(root, 'node_modules', 'vite', 'bin', 'vite.js')
const result = spawnSync(process.execPath, [viteBin, ...process.argv.slice(2)], {
  cwd: root,
  stdio: 'inherit',
  env,
})

process.exit(result.status ?? 1)
