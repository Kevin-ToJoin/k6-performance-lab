import { renderRunReport } from "../../application/reporting/render-run-report.js"
import { REPORT_DIR } from "../config/environment.js"

/**
 * Driving adapter for k6's end-of-test hook.
 *
 * Every scenario exports `handleSummary = createSummaryHandler(…)`, which gives
 * each run three artefacts:
 *
 *   stdout                     — objectives table, pass/fail, at a glance.
 *   reports/<name>.md          — the same table, uploaded by CI as a job summary.
 *   reports/<name>.json        — the raw k6 payload, for diffing runs over time.
 *
 * Reports are generated, never transcribed: no number in this repository's
 * documentation was typed by hand.
 *
 * @param {object} context
 * @param {string} context.name  Slug used for the artefact filenames.
 * @param {string} context.title
 * @param {string} context.target
 * @returns {(summary: any) => Record<string, string>}
 */
export function createSummaryHandler({ name, title, target }) {
  return function handleSummary(summary) {
    const markdown = renderRunReport(summary, {
      title,
      target,
      completedAt: new Date().toISOString(),
    })

    return {
      stdout: `\n${markdown}\n`,
      [`${REPORT_DIR}/${name}.md`]: markdown,
      [`${REPORT_DIR}/${name}.json`]: JSON.stringify(summary, null, 2),
    }
  }
}
