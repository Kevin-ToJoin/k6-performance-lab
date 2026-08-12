#!/usr/bin/env node
/**
 * Dead-link gate for the documentation.
 *
 * A README that links to a file somebody renamed is the repository equivalent
 * of shipping a 404, so it fails CI here instead of embarrassing a reader.
 * Relative links only — external URLs are checked by hand, not by a job that
 * turns red every time somebody else's site has a bad afternoon.
 */
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

const ROOT = path.resolve(fileURLToPath(new URL("..", import.meta.url)))
const SKIP_DIRS = new Set(["node_modules", ".git", "reports"])
const LINK_PATTERN = /\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g

function markdownFiles(dir = ".") {
  return readdirSync(path.join(ROOT, dir)).flatMap((entry) => {
    if (SKIP_DIRS.has(entry)) return []
    const relative = path.join(dir, entry)
    if (statSync(path.join(ROOT, relative)).isDirectory()) return markdownFiles(relative)
    return relative.endsWith(".md") ? [relative] : []
  })
}

const anchorsIn = (file) =>
  new Set(
    readFileSync(path.join(ROOT, file), "utf8")
      .split("\n")
      .filter((line) => line.startsWith("#"))
      .map((heading) =>
        heading
          .replace(/^#+\s*/, "")
          .toLowerCase()
          .replace(/[^\w\s-]/g, "")
          .trim()
          .replace(/\s+/g, "-"),
      ),
  )

const broken = []

for (const file of markdownFiles()) {
  const source = readFileSync(path.join(ROOT, file), "utf8")

  for (const [, target] of source.matchAll(LINK_PATTERN)) {
    if (/^(https?:|mailto:|#)/.test(target)) continue

    const [targetPath, anchor] = target.split("#")
    const resolved = path.normalize(path.join(path.dirname(file), targetPath))

    if (!existsSync(path.join(ROOT, resolved))) {
      broken.push(`${file} → ${target} (no such file)`)
      continue
    }
    if (anchor && resolved.endsWith(".md") && !anchorsIn(resolved).has(anchor)) {
      broken.push(`${file} → ${target} (no such heading)`)
    }
  }
}

if (broken.length > 0) {
  console.error(`Found ${broken.length} broken link(s):`)
  for (const failure of broken) console.error(`  ${failure}`)
  process.exit(1)
}

console.log(`All relative links resolve across ${markdownFiles().length} Markdown files.`)
