import assert from 'node:assert/strict'
import { readdir, readFile } from 'node:fs/promises'
import test from 'node:test'

const distDir = new URL('../dist/', import.meta.url)
const astroAssetsDir = new URL('_astro/', distDir)

async function readDist(relativePath) {
  return readFile(new URL(relativePath, distDir), 'utf8')
}

function readJsonLd(html) {
  const match = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)
  assert.ok(match, 'expected a JSON-LD script in built HTML')

  return JSON.parse(match[1])
}

async function readBuiltCss() {
  const files = await readdir(astroAssetsDir)
  const cssFiles = files.filter((file) => file.endsWith('.css'))
  const css = await Promise.all(cssFiles.map((file) => readFile(new URL(file, astroAssetsDir), 'utf8')))
  return css.join('\n')
}

test('docs build emits SEO and crawler artifacts for docs.acorny.io', async () => {
  const robots = await readDist('robots.txt')
  assert.match(robots, /User-agent: \*/)
  assert.match(robots, /Allow: \//)
  assert.match(robots, /User-agent: GPTBot\s+Allow: \//)
  assert.match(robots, /User-agent: ClaudeBot\s+Allow: \//)
  assert.doesNotMatch(robots, /User-agent: GPTBot\s+Disallow: \//)
  assert.doesNotMatch(robots, /User-agent: ClaudeBot\s+Disallow: \//)
  assert.match(robots, /Sitemap: https:\/\/docs\.acorny\.io\/sitemap-index\.xml/)

  const llms = await readDist('llms.txt')
  assert.match(llms, /# Acorny Documentation/)
  assert.match(llms, /https:\/\/docs\.acorny\.io\/getting-started\/quick-start\//)
  assert.match(llms, /Supported Sources/)

  const sitemapIndex = await readDist('sitemap-index.xml')
  assert.match(sitemapIndex, /https:\/\/docs\.acorny\.io\/sitemap-0\.xml/)

  const sitemap = await readDist('sitemap-0.xml')
  for (const route of [
    '/',
    '/getting-started/quick-start/',
    '/import-sync/overview/',
    '/import-sync/weread/',
    '/import-sync/readwise/',
    '/import-sync/moon-reader/',
    '/import-sync/readest/',
    '/import-sync/cubox/',
    '/import-sync/diigo/',
    '/import-sync/kindle/',
    '/import-sync/pdf/',
    '/import-sync/csv/',
    '/import-sync/acorny-export/',
    '/import-sync/instapaper/',
    '/import-sync/inoreader/',
    '/export-sync/obsidian/',
    '/export-sync/siyuan/',
    '/integrations/claude-chatgpt/',
    '/account-data/privacy-beta-pricing/',
    '/getting-started/what-is-acorny/',
    '/review-recall/how-spaced-repetition-works/',
    '/account-data/contact-support/',
    '/account-data/pricing/',
    '/troubleshooting/highlights-not-showing/',
    '/zh/',
    '/zh/import-sync/kindle/',
    '/zh/export-sync/obsidian/',
    '/zh/export-sync/siyuan/',
    '/zh/integrations/claude-chatgpt/',
    '/zh/getting-started/quick-start/',
  ]) {
    assert.match(sitemap, new RegExp(`<loc>https://docs\\.acorny\\.io${route.replaceAll('/', '\\/')}</loc>`))
  }

  const home = await readDist('index.html')
  assert.match(home, /<title>Turn highlights into a reviewable reading memory \| Acorny Help Center<\/title>/)
  assert.match(home, /<link rel="canonical" href="https:\/\/docs\.acorny\.io\/" ?\/?>/)
  assert.match(home, /Acorny helps you capture highlights, import existing reading notes, and review important ideas as recall cards with spaced repetition\./)
  assert.match(home, /property="og:image" content="https:\/\/docs\.acorny\.io\/acorny_og-image\.png"/)
  assert.match(home, /rel="shortcut icon" href="\/favicon\.ico"/)
  assert.doesNotMatch(home, /class="docs-footer__legal"[\s\S]{0,300}Built with Starlight/)

  const kindleEn = await readDist('import-sync/kindle/index.html')
  assert.match(kindleEn, /Last updated:/)
  assert.match(kindleEn, /hreflang="zh-CN"/)
  assert.match(kindleEn, /hreflang="en"/)
  assert.match(kindleEn, /hreflang="x-default"/)

  const notFound = await readDist('404.html')
  assert.match(notFound, /<link rel="canonical" href="https:\/\/docs\.acorny\.io\/" ?\/?>/)
  assert.match(notFound, /name="robots" content="noindex"/)
})

test('article header exposes the resolved git date in visible post metadata', async () => {
  const kindle = await readDist('import-sync/kindle/index.html')
  const postMeta = kindle.match(/<p class="docs-post-meta">([\s\S]*?)<\/p>/)

  assert.ok(postMeta, 'expected visible post metadata')
  assert.match(postMeta[1], /Updated [A-Z][a-z]{2} \d{1,2}, \d{4}/)
})

test('docs UI uses the Acorny editorial help-center shell', async () => {
  const css = await readBuiltCss()

  assert.match(css, /--paper:\s*#fbf8f3/)
  assert.match(css, /--ink:\s*#1f1d1a/)
  assert.match(css, /--ac-doc-shell-width:\s*70rem/)
  assert.match(css, /--ac-doc-sidebar-width:\s*13\.5rem/)
  assert.match(css, /--ac-doc-content-width:\s*39rem/)
  assert.match(css, /--sl-content-width:\s*var\(--ac-doc-content-width\)/)
  assert.match(css, /--sl-content-margin-inline:\s*0 auto/)
  assert.match(css, /\.docs-header-top/)
  assert.match(css, /\.docs-brand-mark/)
  assert.match(css, /\.docs-home-hero/)
  assert.match(css, /\.docs-breadcrumb/)
  assert.match(css, /\.docs-figure/)
  assert.match(css, /\.docs-table-wrap/)
  assert.doesNotMatch(css, /--acorny-marktext-docs-polish/)

  const home = await readDist('index.html')
  assert.match(home, /class="docs-header-frame"/)
  assert.match(home, /class="docs-brand-mark"[^>]*>ACORNY<\/span>/)
  assert.match(home, /<span class="docs-brand-sub">Help Center<\/span>/)
  assert.match(home, /class="docs-home-hero"/)
  assert.match(home, /class="docs-home-hero__kicker"[^>]*>ACORNY HELP CENTER<\/p>/)
  assert.match(home, /Browse the help center/)
})

test('home section labels do not inherit Starlight heading borders or padding', async () => {
  const css = await readBuiltCss()
  const sectionHeadRule = css.match(/\.docs-home-section-head h2[^{]*\{[^}]*\}/)

  assert.ok(sectionHeadRule, 'expected a .docs-home-section-head h2 rule in the built CSS')
  assert.match(sectionHeadRule[0], /border:\s*0/)
  assert.match(sectionHeadRule[0], /padding:\s*0/)
})

test('mobile article hides the default Starlight on-this-page bar', async () => {
  const css = await readBuiltCss()
  assert.match(css, /mobile-starlight-toc\{display:none/)
})

test('sidebar nested items draw a single guide line, not a doubled rule', async () => {
  const css = await readBuiltCss()
  assert.match(css, /\.sidebar-content li\{border-inline-start:0/)
  assert.match(css, /\.sidebar-content a\[aria-current=page\][^{]*\{[^}]*border-inline-start:2px solid var\(--accent\)/)
})

test('article pagination ends with an accent rule and left-aligns on phones', async () => {
  const css = await readBuiltCss()
  const pagerRule = css.match(/\.pagination-links\s*\{[^}]*\}/)

  assert.ok(pagerRule, 'expected a .pagination-links rule in the built CSS')
  assert.match(pagerRule[0], /border-bottom:\s*1px solid var\(--accent\)/)
  assert.match(css, /\.pagination-links a\{[^}]*padding:1\.125rem 1\.75rem 1\.25rem/)
  assert.match(css, /\.pagination-links a\+a\{[^}]*justify-content:start/)
})

test('missing pages offer real ways back instead of a dead end', async () => {
  const notFound = await readDist('404.html')

  assert.match(notFound, /class="docs-home-hero__actions"/)
  assert.match(notFound, /href="\/">\s*Back to home/)
  assert.match(notFound, /href="\/getting-started\/quick-start\/">\s*Quick start/)
  assert.doesNotMatch(notFound, /class="docs-home-hero__meta"/)
})

test('search modal styling uses locale-independent selectors', async () => {
  const css = await readBuiltCss()
  const dialogRule = css.match(/site-search dialog\{[^}]*\}/)
  const inputRule = css.match(/site-search dialog \.pagefind-ui__search-input\{[^}]*\}/)

  assert.ok(dialogRule, 'expected a locale-independent search dialog rule in the built CSS')
  assert.match(dialogRule[0], /border-radius:\s*0/)
  assert.match(dialogRule[0], /box-shadow:\s*none/)
  assert.ok(inputRule, 'expected a locale-independent search input rule in the built CSS')
  assert.match(inputRule[0], /border:0/)
  assert.match(inputRule[0], /border-bottom:1px solid var\(--rule\)/)
  assert.doesNotMatch(css, /dialog\[aria-label=Search\]/)

  const zh = await readDist('zh/import-sync/kindle/index.html')
  assert.match(zh, /<dialog[^>]*aria-label="搜索"/)
})

test('docs homepage renders one product-oriented hero heading', async () => {
  const home = await readDist('index.html')
  const h1Count = (home.match(/<h1\b/g) ?? []).length

  assert.equal(h1Count, 1)
  assert.match(home, /class="docs-home-hero"/)
  assert.match(home, /Turn highlights into a reviewable reading memory/)
  assert.match(home, /class="docs-home-hero__deck"/)
  assert.match(home, /class="docs-home-start"/)
  assert.match(home, /Start here/)
})
test('docs homepage renders the editorial catalog, daily loop, and most-read blocks', async () => {
  const home = await readDist('index.html')
  assert.equal((home.match(/class="docs-home-catalog__row"/g) ?? []).length, 7)
  assert.equal((home.match(/class="docs-home-loop__cell"/g) ?? []).length, 4)
  assert.equal((home.match(/class="docs-home-most__col"/g) ?? []).length, 3)
  assert.match(home, /29 entries/)
  assert.match(home, /The daily loop/)
  assert.match(home, /Most read/)
  assert.match(home, /class="docs-footer__legal"/)
  assert.doesNotMatch(home, /docs-home-intro|docs-home-quick__link|data-copy-target/)
})
test('docs homepage keeps claims scoped and routes to canonical task pages', async () => {
  const home = await readDist('index.html')
  for (const text of [
    'Capture from web pages',
    'Import your reading notes',
    'Review with spaced repetition',
    'href="/getting-started/quick-start/"',
    'href="/import-sync/overview/"',
    'href="/review-recall/how-review-works/"',
  ]) {
    assert.match(home, new RegExp(text))
  }
  assert.doesNotMatch(
    home,
    /SM-2|scheduler\.ts|encrypted at rest|within 24 hours|Connect Amazon account|folder watch|The beta is free|export ZIP|JSON \+ Markdown|generic CSV files/i,
  )
})
test('docs shell renders synchronized theme toggles', async () => {
  const home = await readDist('index.html')
  assert.equal((home.match(/<button[^>]*data-theme-toggle/g) ?? []).length, 2)
  const source = await readFile(new URL('../src/components/ThemeToggle.astro', import.meta.url), 'utf8')
  assert.match(source, /starlight-theme/)
  assert.doesNotMatch(home, /<starlight-theme-select>/)
})
test('docs header exposes guides and developer destinations', async () => {
  const home = await readDist('index.html')
  for (const label of ['Guides', 'Developers']) {
    assert.match(home, new RegExp(`>\\s*${label}\\s*<`))
  }
  assert.match(home, /href="https:\/\/acorny\.io\/developers"/)
  assert.match(home, /class="docs-mobile-drawer"/)

  const config = await readFile(new URL('../astro.config.mjs', import.meta.url), 'utf8')
  assert.match(config, /label: 'Import & Sync',[\s\S]{0,120}collapsed: true/)
  assert.match(config, /label: 'Account & Data',[\s\S]{0,120}collapsed: true/)
})
test('phase 3 structured data renders JSON-LD for web pages, breadcrumbs, and how-to guides', async () => {
  const home = await readDist('index.html')
  assert.match(home, /"@type":"WebPage"/)
  assert.match(home, /"name":"Turn highlights into a reviewable reading memory"/)
  assert.match(home, /name="theme-color" content="#FBF8F3"/)
  assert.match(home, /"url":"https:\/\/docs\.acorny\.io\/"/)
  assert.match(home, /"@type":"WebSite"/)
  assert.match(home, /"@type":"Organization"/)

  const kindle = await readDist('import-sync/kindle/index.html')
  assert.match(kindle, /"@type":"WebPage"/)
  assert.match(kindle, /"name":"Import from Kindle"/)
  assert.match(kindle, /"url":"https:\/\/docs\.acorny\.io\/import-sync\/kindle\/"/)
  assert.match(kindle, /"@type":"BreadcrumbList"/)
  assert.match(kindle, /"position":1,"name":"Home","item":"https:\/\/docs\.acorny\.io\/"/)
  assert.match(kindle, /"position":2,"name":"Import & Sync","item":"https:\/\/docs\.acorny\.io\/import-sync\/overview\/"/)
  assert.match(kindle, /"position":3,"name":"Import from Kindle","item":"https:\/\/docs\.acorny\.io\/import-sync\/kindle\/"/)
  assert.match(kindle, /"@type":"HowTo"/)
  assert.match(kindle, /"name":"Import from Kindle"/)
  assert.match(kindle, /"@type":"HowToStep"/)
  assert.match(kindle, /"name":"Get My Clippings.txt"/)
  assert.match(kindle, /"name":"Import into Acorny"/)
})

test('audited task pages emit complete visible HowTo steps and dateModified', async () => {
  const quickStart = readJsonLd(await readDist('getting-started/quick-start/index.html'))
  const quickStartGraph = Object.fromEntries(quickStart['@graph'].map((node) => [node['@type'], node]))
  assert.equal(quickStartGraph.WebPage.dateModified, '2026-07-16')
  assert.deepEqual(
    quickStartGraph.HowTo.step.map((step) => step.name),
    [
      '1. Create or sign in to your account',
      '2. Install the browser extension',
      '3. Save your first highlight',
      '4. Check your highlights',
      '5. Start your first review',
      '6. Import existing highlights',
      '7. Know what "caught up" means',
    ],
  )

  const readwise = readJsonLd(await readDist('import-sync/readwise/index.html'))
  const readwiseHowTo = readwise['@graph'].find((node) => node['@type'] === 'HowTo')
  assert.deepEqual(
    readwiseHowTo.step.map((step) => step.name),
    ['Import options', 'Large migrations', 'After import'],
  )

  const quickStartZh = readJsonLd(await readDist('zh/getting-started/quick-start/index.html'))
  const quickStartHowToZh = quickStartZh['@graph'].find((node) => node['@type'] === 'HowTo')
  assert.equal(quickStartHowToZh.step.length, 7)
  assert.match(quickStartHowToZh.step[6].url, /#7-了解caught-up复习完是什么意思$/)
})


test('required first-wave pages render as static HTML', async () => {
  const requiredFiles = [
    'getting-started/quick-start/index.html',
    'import-sync/overview/index.html',
    'import-sync/weread/index.html',
    'import-sync/readwise/index.html',
    'import-sync/moon-reader/index.html',
    'import-sync/readest/index.html',
    'import-sync/cubox/index.html',
    'import-sync/diigo/index.html',
    'import-sync/kindle/index.html',
    'import-sync/pdf/index.html',
    'import-sync/csv/index.html',
    'import-sync/acorny-export/index.html',
    'import-sync/instapaper/index.html',
    'import-sync/inoreader/index.html',
    'export-sync/obsidian/index.html',
    'export-sync/siyuan/index.html',
    'integrations/claude-chatgpt/index.html',
    'account-data/privacy-beta-pricing/index.html',
    'getting-started/what-is-acorny/index.html',
    'review-recall/how-spaced-repetition-works/index.html',
    'account-data/contact-support/index.html',
    'account-data/pricing/index.html',
    'troubleshooting/highlights-not-showing/index.html',
    'zh/index.html',
    'zh/import-sync/kindle/index.html',
    'zh/export-sync/obsidian/index.html',
    'zh/export-sync/siyuan/index.html',
    'zh/integrations/claude-chatgpt/index.html',
    'zh/getting-started/quick-start/index.html',
    'zh/account-data/contact-support/index.html',
  ]

  for (const file of requiredFiles) {
    const html = await readDist(file)
    assert.match(html, /<main/)
    assert.match(html, /Acorny/)
  }
})

test('editorial markdown renders numbered sections, figure plates, and scrollable tables', async () => {
  const quickStart = await readDist('getting-started/quick-start/index.html')
  assert.match(quickStart, /<h2 data-section="01" id="create-or-sign-in-to-your-account"/)
  assert.match(quickStart, /class="docs-figure"/)
  assert.match(quickStart, /class="docs-figure__caption"/)
  assert.match(quickStart, /<img[^>]*step3-list\.png[^>]*width="1000"[^>]*height="700"/)
  assert.match(quickStart, /class="docs-figure__frame" style="aspect-ratio: 1000 \/ 700/)

  const overview = await readDist('import-sync/overview/index.html')
  assert.match(overview, /<div class="docs-table-wrap">[\s\S]*?<table/)
})

test('provider guides include setup-specific instructions', async () => {
  const cubox = await readDist('import-sync/cubox/index.html')
  assert.match(cubox, /Cubox Exporter/)
  assert.match(cubox, /https:\/\/github\.com\/momadacoding\/cubox-exporter\/releases/)
  assert.match(cubox, /https:\/\/gitee\.com\/acorny_0\/cubox-exporter\/releases/)

  const moonReader = await readDist('import-sync/moon-reader/index.html')
  assert.match(moonReader, /api\/v2\/highlights/)
  assert.match(moonReader, /Import API tokens/)
  assert.match(moonReader, /Readwise sync settings/)

  const readest = await readDist('import-sync/readest/index.html')
  assert.match(readest, /https:\/\/acorny\.io\/api\/v2\//)
  assert.match(readest, /Settings/)
  assert.match(readest, /Integrations/)
  assert.match(readest, /Advanced/)
  assert.match(readest, /Custom URL/)

  const weread = await readDist('import-sync/weread/index.html')
  assert.match(weread, /weread-export\.json/)
  assert.match(weread, /WeRead Debug Bundle/)

  const obsidian = await readDist('export-sync/obsidian/index.html')
  assert.match(obsidian, /Export tokens/)
  assert.match(obsidian, /Community plugins/)
  assert.match(obsidian, /one-way/)

  const siyuan = await readDist('export-sync/siyuan/index.html')
  assert.match(siyuan, /Export tokens/)
  assert.match(siyuan, /https:\/\/github\.com\/acornyio\/siyuan-note-sync/)
  assert.match(siyuan, /one-way/)

  const obsidianZh = await readDist('zh/export-sync/obsidian/index.html')
  assert.match(obsidianZh, /导出令牌/)

  // Claude / ChatGPT 接入页：MCP 地址、两边的入口名、在 Acorny 里断开的位置
  const aiApps = await readDist('integrations/claude-chatgpt/index.html')
  assert.match(aiApps, /https:\/\/api\.acorny\.io\/mcp/)
  assert.match(aiApps, /Add custom connector/)
  assert.match(aiApps, /Add custom MCP server/)
  assert.match(aiApps, /Connected apps/)
  assert.match(aiApps, /search_highlights/)

  const aiAppsZh = await readDist('zh/integrations/claude-chatgpt/index.html')
  assert.match(aiAppsZh, /https:\/\/api\.acorny\.io\/mcp/)
  assert.match(aiAppsZh, /已连接的应用/)

  const siyuanZh = await readDist('zh/export-sync/siyuan/index.html')
  assert.match(siyuanZh, /导出令牌/)
  assert.match(siyuanZh, /集市/)
  assert.match(siyuanZh, /https:\/\/github\.com\/acornyio\/siyuan-note-sync/)
})

test('phase 2 content foundation includes screenshots and expanded search-intent sections', async () => {
  const quickStart = await readDist('getting-started/quick-start/index.html')
  assert.match(quickStart, /src="\/images\/quick-start\/step1-toolbar\.png"/)
  assert.match(quickStart, /src="\/images\/quick-start\/step2-popup\.png"/)
  assert.match(quickStart, /src="\/images\/quick-start\/step3-list\.png"/)
  assert.match(quickStart, /alt="Acorny browser extension toolbar button"/)
  assert.match(quickStart, /alt="Acorny browser extension popup for saving a highlight"/)
  assert.match(quickStart, /alt="Acorny highlights list showing saved highlights"/)

  const whatIsAcorny = await readDist('getting-started/what-is-acorny/index.html')
  assert.match(whatIsAcorny, /Readwise alternative/)
  assert.match(whatIsAcorny, /capture/)
  assert.match(whatIsAcorny, /recall cards/)
  assert.match(whatIsAcorny, /spaced repetition/)

  const readwise = await readDist('import-sync/readwise/index.html')
  assert.match(readwise, /What transfers/)
  assert.match(readwise, /What does not transfer/)
  assert.match(readwise, /Large migrations/)
  assert.match(readwise, /src="\/images\/import-sync\/readwise\/readwise-csv\.png"/)
  assert.match(readwise, /src="\/images\/import-sync\/readwise\/readwise-token\.png"/)
  assert.match(readwise, /alt="Readwise export page with the CSV export button"/)
  assert.match(readwise, /alt="Readwise access token page with the token field"/)

  const kindle = await readDist('import-sync/kindle/index.html')
  assert.match(kindle, /What transfers/)
  assert.match(kindle, /My Clippings\.txt/)

  const moonReader = await readDist('import-sync/moon-reader/index.html')
  assert.match(moonReader, /Readwise-compatible sync/)
  assert.match(moonReader, /What transfers/)
  assert.match(moonReader, /src="\/images\/import-sync\/moon-reader\/export_moon_reader\.jpg"/)
  assert.match(moonReader, /src="\/images\/import-sync\/moon-reader\/sync_step1\.jpg"/)
  assert.match(moonReader, /src="\/images\/import-sync\/moon-reader\/sync_step2\.jpg"/)
  assert.match(moonReader, /src="\/images\/import-sync\/moon-reader\/sync_step3\.jpg"/)
  assert.match(moonReader, /alt="Moon\+ Reader share menu with notes and highlights export options"/)
  assert.match(moonReader, /alt="Moon\+ Reader bookmarks screen with the settings button highlighted"/)
  assert.match(moonReader, /alt="Moon\+ Reader bookmark settings with Readwise sharing enabled"/)
  assert.match(moonReader, /alt="Moon\+ Reader Readwise sync settings with Acorny token and URL fields"/)

  const cubox = await readDist('import-sync/cubox/index.html')
  assert.match(cubox, /What transfers/)
  assert.match(cubox, /Cubox Exporter/)
  assert.match(cubox, /src="\/images\/import-sync\/cubox\/cubox-api\.png"/)
  assert.match(cubox, /src="\/images\/import-sync\/cubox\/cubox-exporter-tool\.png"/)
  assert.match(cubox, /alt="Cubox settings page with API extension enabled"/)
  assert.match(cubox, /alt="Cubox Exporter tool for exporting highlights to JSON"/)

  const diigo = await readDist('import-sync/diigo/index.html')
  assert.match(diigo, /What transfers/)
  assert.match(diigo, /Sticky notes/)

  const spacedRepetition = await readDist('review-recall/how-spaced-repetition-works/index.html')
  assert.match(spacedRepetition, /spaced repetition/)
  assert.match(spacedRepetition, /rating buttons/)
  assert.match(spacedRepetition, /review interval/)

  const pricing = await readDist('account-data/pricing/index.html')
  assert.match(pricing, /Acorny is free/)
  assert.match(pricing, /monthly allowance/)
  assert.match(pricing, /saved highlights/)

  const support = await readDist('account-data/contact-support/index.html')
  assert.match(support, /Do not send passwords/)
  assert.match(support, /source name/)
})

test('zh pages are built with translated titles and content', async () => {
  const zhKindle = await readDist('zh/import-sync/kindle/index.html')
  assert.match(zhKindle, /从 Kindle 导入/)
  assert.match(zhKindle, /My Clippings\.txt/)
  assert.match(zhKindle, /Acorny/)

  const zhHome = await readDist('zh/index.html')
  assert.match(zhHome, /把高亮变成可复习的阅读记忆/)
  assert.match(zhHome, /Acorny 帮助中心/)
  // The zh homepage mirrors the English editorial shell (components, not the
  // old plain-markdown page), so the translated section headings are present.
  assert.match(zhHome, /每日循环/)
  assert.match(zhHome, /class="docs-home-body not-content"/)
  assert.match(zhHome, /浏览帮助中心/)
  assert.doesNotMatch(zhHome, /通用 CSV 文件/)
})

test('zh pages emit locale-aware structured data', async () => {
  const zhKindle = await readDist('zh/import-sync/kindle/index.html')
  assert.match(zhKindle, /"@type":"WebPage"/)
  assert.match(zhKindle, /"inLanguage":"zh-CN"/)
  assert.match(zhKindle, /"@type":"BreadcrumbList"/)
  assert.match(zhKindle, /"name":"首页"/)
  assert.match(zhKindle, /"item":"https:\/\/docs\.acorny\.io\/zh\/import-sync\/overview\/"/)
  assert.match(zhKindle, /"name":"导入与同步"/)
  assert.match(zhKindle, /"@type":"HowTo"/)
})

test('browser extension and import overview expose complete bilingual task paths', async () => {
  const browserEn = await readDist('extensions/browser-extension/index.html')
  for (const copy of [
    'Supported browsers',
    'Chrome',
    'Edge',
    'Firefox',
    'Safari',
    'Confirm the highlight reached your library',
    'Permissions',
    'If saving fails',
  ]) {
    assert.match(browserEn, new RegExp(copy))
  }
  for (const image of [
    ['step1-toolbar.png', 'Acorny browser extension toolbar button'],
    ['step2-popup.png', 'Acorny browser extension popup for saving a highlight'],
    ['step3-list.png', 'Acorny highlights list showing saved highlights'],
  ]) {
    assert.match(browserEn, new RegExp(`src="/images/quick-start/${image[0]}"`))
    assert.match(browserEn, new RegExp(`alt="${image[1]}"`))
  }
  assert.match(browserEn, /href="\/review-recall\/how-review-works\/"/)
  assert.match(browserEn, /href="\/import-sync\/overview\/"/)
  assert.match(browserEn, /href="\/troubleshooting\/highlights-not-showing\/"/)

  const browserZh = await readDist('zh/extensions/browser-extension/index.html')
  for (const copy of ['支持的浏览器', '确认高亮已进入你的库', '权限', '如果保存失败']) {
    assert.match(browserZh, new RegExp(copy))
  }
  assert.match(browserZh, /href="\/zh\/review-recall\/how-review-works\/"/)
  assert.match(browserZh, /href="\/zh\/import-sync\/overview\/"/)

  const providerRoutes = [
    'acorny-export',
    'csv',
    'cubox',
    'diigo',
    'inoreader',
    'instapaper',
    'kindle',
    'koodo-reader',
    'moon-reader',
    'pdf',
    'readest',
    'readwise',
    'weread',
  ]
  const overviewEn = await readDist('import-sync/overview/index.html')
  const overviewZh = await readDist('zh/import-sync/overview/index.html')
  assert.match(overviewEn, /<table/)
  assert.match(overviewZh, /<table/)
  for (const route of providerRoutes) {
    assert.match(overviewEn, new RegExp(`href="/import-sync/${route}/"`))
    assert.match(overviewZh, new RegExp(`href="/zh/import-sync/${route}/"`))
  }
  assert.match(overviewEn, /href="\/export-sync\/obsidian\/"/)
  assert.match(overviewEn, /href="\/export-sync\/siyuan\/"/)
  assert.match(overviewZh, /href="\/zh\/export-sync\/obsidian\/"/)
  assert.match(overviewZh, /href="\/zh\/export-sync\/siyuan\/"/)
  assert.match(overviewEn, /href="\/import-sync\/manual-sync\/"/)
  assert.match(overviewEn, /href="\/import-sync\/troubleshooting\/"/)
  assert.match(overviewEn, /href="\/review-recall\/how-review-works\/"/)
})

test('thin integration guides match the current import and sync implementation', async () => {
  const csv = await readDist('import-sync/csv/index.html')
  assert.match(csv, /does not provide arbitrary column mapping/i)
  assert.match(csv, /Acorny export CSV/)
  assert.match(csv, /Readwise CSV/)
  assert.match(csv, /Diigo CSV/)
  assert.match(csv, /href="\/import-sync\/overview\/"/)
  assert.match(csv, /href="\/import-sync\/troubleshooting\/"/)

  const acornyExport = await readDist('import-sync/acorny-export/index.html')
  assert.doesNotMatch(acornyExport, /generic CSV file/i)

  const acornyExportZh = await readDist('zh/import-sync/acorny-export/index.html')
  assert.doesNotMatch(acornyExportZh, /通用 CSV 文件/)

  const instapaper = await readDist('import-sync/instapaper/index.html')
  assert.match(instapaper, /xAuth/)
  assert.match(instapaper, /discard[^.]*password/i)
  assert.match(instapaper, /encrypted access token/i)
  assert.match(instapaper, /Sync now/)
  assert.match(instapaper, /href="\/import-sync\/manual-sync\/"/)
  assert.match(instapaper, /href="\/import-sync\/troubleshooting\/"/)

  const inoreader = await readDist('import-sync/inoreader/index.html')
  assert.match(inoreader, /OAuth/)
  assert.match(inoreader, /annotated highlights/i)
  assert.match(inoreader, /one-time note backfill/i)
  assert.match(inoreader, /Sync now/)
  assert.match(inoreader, /href="\/import-sync\/manual-sync\/"/)

  const manualSync = await readDist('import-sync/manual-sync/index.html')
  assert.match(manualSync, /Instapaper/)
  assert.match(manualSync, /Inoreader/)
  for (const result of ['Imported', 'Backfilled', 'Skipped', 'Restored', 'Failed']) {
    assert.match(manualSync, new RegExp(result))
  }
  assert.match(manualSync, /href="\/import-sync\/overview\/"/)
  assert.match(manualSync, /href="\/import-sync\/troubleshooting\/"/)

  const csvZh = await readDist('zh/import-sync/csv/index.html')
  assert.match(csvZh, /不提供任意列映射/)
  const instapaperZh = await readDist('zh/import-sync/instapaper/index.html')
  assert.match(instapaperZh, /xAuth/)
  assert.match(instapaperZh, /不会保存密码/)
  const inoreaderZh = await readDist('zh/import-sync/inoreader/index.html')
  assert.match(inoreaderZh, /OAuth/)
  assert.match(inoreaderZh, /一次性笔记回填/)
})

async function listBuiltHtml(dir = distDir, prefix = '') {
  const entries = await readdir(dir, { withFileTypes: true })
  const files = []
  for (const entry of entries) {
    const relativePath = `${prefix}${entry.name}`
    if (entry.isDirectory()) {
      files.push(...await listBuiltHtml(new URL(`${entry.name}/`, dir), `${relativePath}/`))
    } else if (entry.name.endsWith('.html')) {
      files.push(relativePath)
    }
  }
  return files
}

// 只看读者能看到的文字：去掉 script / style 与标签属性，避免 URL slug（privacy-beta-pricing）误报
function visibleText(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]*>/g, ' ')
}

// Acorny 已结束公测、免费提供（web PR #426）；App Store 2026-11-27 曾因页面写 beta 按 2.2 拒审
test('no page tells readers that Acorny is in beta', async () => {
  const offenders = []
  for (const file of await listBuiltHtml()) {
    const text = visibleText(await readDist(file))
    const hit = /\bbeta\b|公测|测试版/i.exec(text)
    if (hit) offenders.push(`${file}: ${text.slice(Math.max(0, hit.index - 40), hit.index + 40).replace(/\s+/g, ' ')}`)
  }
  assert.deepEqual(offenders, [])
})

test('zh pricing page says Acorny is free', async () => {
  const pricing = await readDist('zh/account-data/pricing/index.html')
  assert.match(pricing, /Acorny 免费使用/)
  assert.match(pricing, /每月自动重置/)
})
