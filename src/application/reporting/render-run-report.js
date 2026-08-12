/**
 * Turns a finished run into a Markdown report.
 *
 * Pure function, no runtime imports: it takes the summary object k6 hands to
 * `handleSummary` and returns a string. That keeps it unit-testable (see
 * `tests/application/render-run-report.test.js`) and means the same renderer
 * produces the CI job summary, the artifact and the numbers quoted in the docs.
 * Nobody hand-copies a metric into Markdown in this repository.
 */

const MILLISECOND_METRICS = /duration|waiting|blocked|sending|receiving/

/** k6's own trends. Ours are whatever is left — those are the per-step timings. */
const BUILT_IN_TRENDS = /^(http_req_|iteration_duration$|group_duration$|data_)/

/**
 * @param {any} summary Raw k6 `handleSummary` payload.
 * @param {object} context
 * @param {string} context.title
 * @param {string} context.target
 * @param {string} [context.scenario]
 * @param {string} [context.completedAt] ISO timestamp; injected so output is deterministic in tests.
 * @returns {string} Markdown.
 */
export function renderRunReport(summary, { title, target, scenario = "", completedAt = "" }) {
  const metrics = summary?.metrics ?? {}
  const thresholds = collectThresholds(metrics)
  const breached = thresholds.filter((threshold) => !threshold.ok)

  const lines = [
    `## ${title}`,
    "",
    breached.length === 0
      ? `**All ${thresholds.length} ${pluralise("objective", thresholds.length)} met.**`
      : `**${breached.length} of ${thresholds.length} ${pluralise("objective", thresholds.length)} breached.**`,
    "",
    `- Target: \`${target}\``,
  ]
  if (scenario) lines.push(`- Scenario: \`${scenario}\``)
  if (completedAt) lines.push(`- Completed: ${completedAt}`)
  lines.push("")

  lines.push("### Objectives", "", "| Metric | Objective | Observed | Result |", "| --- | --- | --- | --- |")
  for (const threshold of thresholds) {
    lines.push(
      `| \`${threshold.metric}\` | \`${threshold.expression}\` | ${threshold.observed} | ${
        threshold.ok ? "pass" : "**FAIL**"
      } |`,
    )
  }
  if (thresholds.length === 0) lines.push("| — | no thresholds declared | — | — |")
  lines.push("")

  const headline = headlineNumbers(metrics)
  if (headline.length > 0) {
    lines.push("### Key numbers", "", "| Metric | Value |", "| --- | --- |")
    for (const [label, value] of headline) lines.push(`| ${label} | ${value} |`)
    lines.push("")
  }

  return lines.join("\n")
}

/**
 * @param {Record<string, any>} metrics
 * @returns {{metric: string, expression: string, ok: boolean, observed: string}[]}
 */
function collectThresholds(metrics) {
  const collected = []
  for (const [metric, data] of Object.entries(metrics)) {
    for (const [expression, result] of Object.entries(data?.thresholds ?? {})) {
      collected.push({
        metric,
        expression,
        // k6 renamed this field between versions; accept either rather than
        // silently reporting every threshold as failed after an upgrade.
        ok: /** @type {any} */ (result)?.ok ?? /** @type {any} */ (result)?.passed ?? false,
        observed: observedValueFor(metric, expression, data),
      })
    }
  }
  // Stable order: two runs of the same scenario must produce diffable reports,
  // and map iteration order over metrics is not something to rely on.
  return collected.sort(
    (a, b) => a.metric.localeCompare(b.metric) || a.expression.localeCompare(b.expression),
  )
}

/** Pull the statistic the expression actually talks about, so the row is comparable. */
function observedValueFor(metric, expression, data) {
  const values = data?.values ?? {}
  const percentile = expression.match(/^p\((\d+(?:\.\d+)?)\)/)
  const key = percentile ? `p(${percentile[1]})` : expression.match(/^(rate|avg|med|min|max|count)/)?.[1]
  const value = key !== undefined ? values[key] : undefined
  if (value === undefined) return "—"
  return formatValue(metric, key, value)
}

function formatValue(metric, key, value) {
  if (key === "rate") return `${(value * 100).toFixed(2)}%`
  if (MILLISECOND_METRICS.test(metric)) return `${round(value)}ms`
  return `${round(value)}`
}

/** @param {Record<string, any>} metrics */
function headlineNumbers(metrics) {
  const rows = []
  const requests = metrics.http_reqs?.values
  if (requests) rows.push(["Requests", `${round(requests.count)} (${round(requests.rate)}/s)`])

  const duration = metrics.http_req_duration?.values
  if (duration) {
    for (const statistic of ["med", "p(95)", "p(99)"]) {
      // Only report statistics k6 actually computed for this run; a dash in a
      // results table invites the reader to guess.
      if (duration[statistic] !== undefined) {
        rows.push([`Request duration ${statistic}`, `${round(duration[statistic])}ms`])
      }
    }
  }

  const failed = metrics.http_req_failed?.values
  if (failed) rows.push(["Failed requests", `${(failed.rate * 100).toFixed(2)}%`])

  const checks = metrics.checks?.values
  if (checks) {
    rows.push(["Checks passed", `${round(checks.passes)} / ${round(checks.passes + checks.fails)}`])
  }

  const peakVus = metrics.vus_max?.values?.max ?? metrics.vus?.values?.max
  if (peakVus !== undefined) rows.push(["Peak VUs", `${round(peakVus)}`])

  for (const [name, data] of Object.entries(metrics)) {
    if (data?.type === "trend" && !BUILT_IN_TRENDS.test(name) && data.values?.["p(95)"] !== undefined) {
      rows.push([`\`${name}\` p95`, `${round(data.values["p(95)"])}ms`])
    }
  }
  return rows
}

function pluralise(word, count) {
  return count === 1 ? word : `${word}s`
}

function round(value) {
  if (typeof value !== "number" || Number.isNaN(value)) return "—"
  return Math.round(value * 100) / 100
}
