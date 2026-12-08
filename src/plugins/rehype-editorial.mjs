/**
 * Small HAST transforms that let the Help Center read like a printed manual:
 * - numbered h2 sections (reusing an existing "1." prefix instead of doubling it)
 * - standalone images become plates with a caption from their alt text
 * - tables get a horizontal scroll container so wide rows never break the column
 *
 * No dependencies: the tree is a plain HAST object produced by Astro's markdown
 * pipeline.
 */

import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const publicRoot = fileURLToPath(new URL('../../public/', import.meta.url))

function firstText(node) {
  if (node.type === 'text') return node
  for (const child of node.children ?? []) {
    const found = firstText(child)
    if (found) return found
  }
}

function onlyImageChild(paragraph) {
  const meaningful = (paragraph.children ?? []).filter(
    (child) => child.type !== 'text' || child.value.trim() !== '',
  )
  if (meaningful.length !== 1) return null
  const child = meaningful[0]
  if (child.type !== 'element' || child.tagName !== 'img') return null
  return child
}

function imageDimensions(src) {
  if (typeof src !== 'string' || !src.startsWith('/')) return null

  try {
    const relativeSrc = decodeURIComponent(src.split('?')[0]).replace(/^\/+/, '')
    const file = join(publicRoot, relativeSrc)
    const bytes = readFileSync(file)

    if (bytes[0] === 0x89 && bytes.toString('ascii', 1, 4) === 'PNG') {
      return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) }
    }

    if (bytes[0] === 0xff && bytes[1] === 0xd8) {
      let offset = 2
      while (offset < bytes.length - 9) {
        if (bytes[offset] !== 0xff) {
          offset += 1
          continue
        }
        const marker = bytes[offset + 1]
        if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
          return { height: bytes.readUInt16BE(offset + 5), width: bytes.readUInt16BE(offset + 7) }
        }
        offset += 2 + bytes.readUInt16BE(offset + 2)
      }
    }
  } catch {
    // Keep rendering if an image is remote, generated, or missing at build time.
  }

  return null
}

function plateFromImage(image) {
  const alt = typeof image.properties?.alt === 'string' ? image.properties.alt.trim() : ''
  const dimensions = imageDimensions(image.properties?.src)
  image.properties = {
    ...image.properties,
    ...(dimensions ?? {}),
    decoding: 'async',
    loading: 'lazy',
  }

  const children = [
    {
      type: 'element',
      tagName: 'div',
      properties: {
        className: ['docs-figure__frame'],
        // Astro's image pipeline drops width/height attributes on public
        // images, so reserve the intrinsic ratio on our own frame instead.
        ...(dimensions
          ? { style: `aspect-ratio: ${dimensions.width} / ${dimensions.height}; box-sizing: content-box` }
          : {}),
      },
      children: [image],
    },
  ]

  if (alt) {
    children.push({
      type: 'element',
      tagName: 'figcaption',
      properties: { className: ['docs-figure__caption'] },
      children: [{ type: 'text', value: alt }],
    })
  }

  return {
    type: 'element',
    tagName: 'figure',
    properties: {
      className: ['docs-figure'],
    },
    children,
  }
}

function wrapTables(node) {
  if (!node.children) return

  node.children = node.children.map((child) => {
    if (child.type === 'element' && child.tagName === 'table') {
      return {
        type: 'element',
        tagName: 'div',
        properties: { className: ['docs-table-wrap'] },
        children: [child],
      }
    }
    return child
  })

  for (const child of node.children) {
    if (child.type !== 'element') continue
    if (child.properties?.className?.includes('docs-table-wrap')) continue
    wrapTables(child)
  }
}

function transform(tree) {
  wrapTables(tree)

  let section = 0

  const walk = (node) => {
    if (!node.children) return

    node.children = node.children.map((child) => {
      if (child.type === 'element' && child.tagName === 'p') {
        const image = onlyImageChild(child)
        if (image) return plateFromImage(image)
      }

      return child
    })

    for (const child of node.children) {
      if (child.type === 'element' && child.tagName === 'h2') {
        section += 1
        const text = firstText(child)
        const explicit = text?.value.match(/^\s*(\d{1,2})[.)]\s+/)
        if (explicit && text) {
          text.value = text.value.replace(explicit[0], '')
          child.properties = {
            ...child.properties,
            'data-section': explicit[1].padStart(2, '0'),
          }
        } else {
          child.properties = {
            ...child.properties,
            'data-section': String(section).padStart(2, '0'),
          }
        }
      }
      walk(child)
    }
  }

  walk(tree)
  return tree
}

// Astro 6's legacy `markdown.rehypePlugins` calls the plugin with the tree,
// while unified calls it as an attacher and expects the transformer back.
// Support both so the same plugin keeps working under either pipeline.
export function rehypeEditorial(tree) {
  if (tree?.type === 'root') return transform(tree)
  return (nextTree) => transform(nextTree)
}
