import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import test from 'node:test'

import { hasReliableGitDates } from './git-history.mjs'

function git(cwd, ...args) {
  const result = spawnSync('git', args, { cwd, encoding: 'utf8' })
  assert.equal(result.status, 0, `git ${args.join(' ')} failed: ${result.stderr}`)
}

function commitFile(repo, relativePath, content) {
  writeFileSync(join(repo, relativePath), content)
  git(repo, 'add', relativePath)
  git(repo, 'commit', '-q', '-m', `write ${relativePath}: ${content.trim()}`)
}

/**
 * 模拟 monorepo：先有一个与帮助站无关的提交，再在 docs/ 下建帮助站，之后又有两个无关提交。
 * 历史（新→旧）：other-2, other-1, docs-page, base
 */
function makeMonorepo(root) {
  const repo = join(root, 'origin')
  git(root, 'init', '-q', repo)
  git(repo, 'config', 'user.email', 'test@example.com')
  git(repo, 'config', 'user.name', 'test')
  commitFile(repo, 'base.txt', 'base\n')
  mkdirSync(join(repo, 'docs'))
  commitFile(repo, 'docs/page.md', 'page\n')
  commitFile(repo, 'other.txt', 'other 1\n')
  commitFile(repo, 'other.txt', 'other 2\n')
  return repo
}

/** file:// 才会真的按 depth 浅克隆；本地路径 clone 会忽略 --depth */
function shallowClone(root, repo, depth) {
  const target = join(root, `shallow-${depth}`)
  git(root, 'clone', '-q', `--depth=${depth}`, pathToFileURL(repo).href, target)
  return target
}

test('full clone: git dates are reliable', (t) => {
  const root = mkdtempSync(join(tmpdir(), 'help-docs-git-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))

  const repo = makeMonorepo(root)
  assert.equal(hasReliableGitDates(join(repo, 'docs')), true)
})

test('shallow clone whose boundary commit contains the docs dir: unreliable (Vercel --depth=10 in a busy monorepo)', (t) => {
  const root = mkdtempSync(join(tmpdir(), 'help-docs-git-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))

  // depth=1：唯一的提交 other-2 是浅克隆边界，被当成根提交，
  // `git log --name-status` 会把 docs/page.md 当作在 other-2 里「新增」，日期就错了
  const clone = shallowClone(root, makeMonorepo(root), 1)
  assert.equal(hasReliableGitDates(join(clone, 'docs')), false)
})

test('shallow clone whose boundary predates the docs dir: still reliable (local clone shallow before the import)', (t) => {
  const root = mkdtempSync(join(tmpdir(), 'help-docs-git-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))

  // depth=4 时边界是 base，它的树里还没有 docs/，docs 的真实历史完整
  const clone = shallowClone(root, makeMonorepo(root), 4)
  assert.equal(hasReliableGitDates(join(clone, 'docs')), true)
})

test('outside a git repository: unreliable', (t) => {
  const root = mkdtempSync(join(tmpdir(), 'help-docs-git-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))

  // 前提：系统临时目录本身不在任何 git 仓库里
  assert.equal(hasReliableGitDates(root), false)
})
