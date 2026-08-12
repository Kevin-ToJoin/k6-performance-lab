#!/usr/bin/env node
/**
 * Renders the SLO catalog into docs/service-level-objectives.md.
 *
 * The objectives live in code, because that is what the test gates on. Copying
 * them into a document by hand guarantees the document is wrong within a month,
 * so it is generated instead — and `--check` makes CI fail when the two have
 * drifted, which is the only way a claim like "the docs match the code" is
 * worth anything.
 *
 *   node scripts/render-slo-docs.mjs          # write
 *   node scripts/render-slo-docs.mjs --check  # verify, exit 1 on drift
 */
import { readFileSync, writeFileSync } from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

import {
  PORTFOLIO_AVAILABILITY_SLA,
  QUICKPIZZA_JOURNEY_SLA,
  QUICKPIZZA_STRESS_SLA,
} from "../src/domain/slo-catalog.js"

const ROOT = path.resolve(fileURLToPath(new URL("..", import.meta.url)))
const TARGET = path.join(ROOT, "docs/service-level-objectives.md")
const BEGIN = "<!-- generated:slo-catalog -->"
const END = "<!-- /generated:slo-catalog -->"

const SCENARIOS = [
  { sla: QUICKPIZZA_JOURNEY_SLA, scenarios: "`smoke.js`, `load.js`" },
  { sla: QUICKPIZZA_STRESS_SLA, scenarios: "`stress.js`" },
  { sla: PORTFOLIO_AVAILABILITY_SLA, scenarios: "`availability.js`" },
]

const generated = SCENARIOS.map(
  ({ sla, scenarios }) => `### ${sla.name}\n\nGates: ${scenarios}\n\n${sla.toMarkdownTable()}`,
).join("\n\n")

const existing = readFileSync(TARGET, "utf8")
const start = existing.indexOf(BEGIN)
const end = existing.indexOf(END)

if (start === -1 || end === -1) {
  console.error(`${path.relative(ROOT, TARGET)} is missing the ${BEGIN} markers`)
  process.exit(1)
}

const updated = `${existing.slice(0, start + BEGIN.length)}\n\n${generated}\n\n${existing.slice(end)}`

if (process.argv.includes("--check")) {
  if (updated !== existing) {
    console.error("docs/service-level-objectives.md is out of date — run `npm run docs:slo`")
    process.exit(1)
  }
  console.log("SLO documentation matches the catalog.")
} else {
  writeFileSync(TARGET, updated)
  console.log(`Wrote ${SCENARIOS.length} agreements to docs/service-level-objectives.md`)
}
