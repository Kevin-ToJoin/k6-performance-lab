import assert from "node:assert/strict"
import { readFileSync, readdirSync, statSync } from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { describe, it } from "node:test"

/**
 * Architecture fitness tests.
 *
 * A layered diagram in a README is a wish; this is the enforcement. These tests
 * fail the build the moment someone imports `k6/http` into the domain or
 * short-circuits the composition root from a scenario — which is exactly how
 * hexagonal architectures usually decay: not in one bad commit, but in twenty
 * small convenient ones.
 */

const ROOT = path.resolve(fileURLToPath(new URL("../..", import.meta.url)))

const IMPORT_PATTERN = /(?:^|\n)\s*import\s[^;]*?from\s*["']([^"']+)["']/g

/** @returns {string[]} every .js file under `dir`, relative to the repo root. */
function jsFilesIn(dir) {
  const absolute = path.join(ROOT, dir)
  const entries = readdirSync(absolute)
  return entries.flatMap((entry) => {
    const relative = path.join(dir, entry)
    if (statSync(path.join(ROOT, relative)).isDirectory()) return jsFilesIn(relative)
    return relative.endsWith(".js") ? [relative] : []
  })
}

/** @returns {string[]} module specifiers imported by `file`. */
function importsOf(file) {
  const source = readFileSync(path.join(ROOT, file), "utf8")
  return [...source.matchAll(IMPORT_PATTERN)].map((match) => match[1])
}

const domainFiles = jsFilesIn("src/domain")
const applicationFiles = jsFilesIn("src/application")
const scenarioFiles = jsFilesIn("scenarios")

describe("the inside of the hexagon knows nothing about the runtime", () => {
  it("finds the layers it is supposed to be guarding", () => {
    assert.ok(domainFiles.length >= 4, "no domain files found — the guard would pass vacuously")
    assert.ok(applicationFiles.length >= 2, "no application files found")
    assert.ok(scenarioFiles.length >= 4, "no scenarios found")
  })

  for (const file of [...domainFiles, ...applicationFiles]) {
    it(`${file} imports no k6 module`, () => {
      const k6Imports = importsOf(file).filter((specifier) => specifier === "k6" || specifier.startsWith("k6/"))
      assert.deepEqual(k6Imports, [], `${file} reaches into the runtime it is supposed to be independent of`)
    })
  }
})

describe("dependencies point inwards", () => {
  for (const file of domainFiles) {
    it(`${file} depends on nothing outside the domain`, () => {
      const escapes = importsOf(file).filter(
        (specifier) => specifier.includes("/application/") || specifier.includes("/infrastructure/"),
      )
      assert.deepEqual(escapes, [], `${file} depends on an outer layer`)
    })
  }

  for (const file of applicationFiles) {
    it(`${file} depends on no infrastructure`, () => {
      const escapes = importsOf(file).filter((specifier) => specifier.includes("/infrastructure/"))
      assert.deepEqual(escapes, [], `${file} depends on an adapter instead of a port`)
    })
  }
})

describe("scenarios are thin driving adapters", () => {
  const ALLOWED = [
    "src/domain/slo-catalog.js",
    "src/infrastructure/composition-root.js",
    "src/infrastructure/reporting/handle-summary.js",
  ]

  for (const file of scenarioFiles) {
    it(`${file} only declares load shape and wiring`, () => {
      const disallowed = importsOf(file)
        .map((specifier) => path.normalize(path.join(path.dirname(file), specifier)))
        .filter((resolved) => !ALLOWED.includes(resolved))

      assert.deepEqual(
        disallowed,
        [],
        `${file} builds its own dependencies — scenarios describe load, the composition root builds the journey`,
      )
    })

    it(`${file} gates on a declared service level agreement`, () => {
      const source = readFileSync(path.join(ROOT, file), "utf8")
      assert.match(source, /thresholds:\s*[A-Z_]+\.toK6Thresholds\(\)/, `${file} runs without an SLO gate`)
    })
  }
})
