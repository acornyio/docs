import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { isAbsolute, resolve } from 'node:path'

function runGit(cwd, args) {
  const result = spawnSync('git', args, { cwd, encoding: 'utf8' })
  if (result.error || result.status !== 0) return null
  return result.stdout
}

/**
 * 判断 git 能否给 dir 下的页面算出正确的「最后更新」日期。
 *
 * Starlight 的 `lastUpdated` 在构建时用 `git log --name-status -- <docsPath>` 取每个页面最近
 * 一次提交的时间。浅克隆（Vercel 固定 `git clone --depth=10`，actions/checkout 默认 depth=1）
 * 的边界提交会被当成根提交，`--name-status` 把它树里的所有文件都列为「新增」。帮助站在 monorepo
 * 里，最近 10 个提交大多与它无关，于是每个没改过的页面都会被标成某个无关提交的日期。
 *
 * 判据：`git log -- <dir>` 里出现了浅克隆边界提交，就说明 dir 的历史被截断，日期不可信。
 * 只看「仓库是否浅克隆」太粗——边界早于帮助站导入时（本机常见），帮助站历史其实是完整的。
 *
 * @param {string} dir 帮助站目录
 * @returns {boolean} 日期可信返回 true；历史被截断、不在 git 仓库里或 git 不可用都返回 false
 */
export function hasReliableGitDates(dir) {
  const shallowPathOutput = runGit(dir, ['rev-parse', '--git-path', 'shallow'])
  if (shallowPathOutput === null) return false

  const shallowPath = shallowPathOutput.trim()
  const shallowFile = isAbsolute(shallowPath) ? shallowPath : resolve(dir, shallowPath)
  if (!existsSync(shallowFile)) return true

  const boundaries = new Set(readFileSync(shallowFile, 'utf8').split(/\s+/).filter(Boolean))
  if (boundaries.size === 0) return true

  const commitsTouchingDir = runGit(dir, ['log', '--format=%H', '--', '.'])
  if (commitsTouchingDir === null) return false

  return !commitsTouchingDir.split(/\s+/).some((sha) => boundaries.has(sha))
}
