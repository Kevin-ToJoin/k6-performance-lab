/**
 * A Service Level Objective, expressed as a value object.
 *
 * The point of modelling an SLO instead of writing `"p(95)<800"` inline is that
 * an SLO carries *intent* — which metric, which statistic, what limit, and why
 * that limit was chosen. The k6 threshold string is then a rendering of the
 * objective, not the objective itself. That lets the same definition drive the
 * test gate, the report and the documentation without them drifting apart.
 */

const STATISTICS = Object.freeze(["p", "rate", "avg", "med", "min", "max", "count"])
const COMPARISONS = Object.freeze(["<", "<=", ">", ">="])

export class ServiceLevelObjective {
  /**
   * @param {object} spec
   * @param {string} spec.metric      Metric the objective is measured on.
   * @param {string} spec.statistic   One of STATISTICS.
   * @param {number} [spec.percentile] Required when statistic is "p" (e.g. 95).
   * @param {string} spec.comparison  One of COMPARISONS.
   * @param {number} spec.limit       The budget the statistic must respect.
   * @param {string} spec.rationale   Why this number. Never leave it empty.
   * @param {string} [spec.unit]      "ms", "%" … used for human-readable output.
   */
  constructor({ metric, statistic, percentile, comparison, limit, rationale, unit = "" }) {
    if (!metric) throw new Error("An SLO needs a metric")
    if (!STATISTICS.includes(statistic)) {
      throw new Error(`Unsupported statistic "${statistic}" (expected one of ${STATISTICS.join(", ")})`)
    }
    if (statistic === "p" && !Number.isFinite(percentile)) {
      throw new Error(`SLO on "${metric}" uses a percentile statistic but no percentile was given`)
    }
    if (!COMPARISONS.includes(comparison)) {
      throw new Error(`Unsupported comparison "${comparison}" (expected one of ${COMPARISONS.join(", ")})`)
    }
    if (!Number.isFinite(limit)) throw new Error(`SLO on "${metric}" needs a numeric limit`)
    if (!rationale) throw new Error(`SLO on "${metric}" needs a rationale — an unexplained budget is a guess`)

    this.metric = metric
    this.statistic = statistic
    this.percentile = percentile
    this.comparison = comparison
    this.limit = limit
    this.rationale = rationale
    this.unit = unit
    Object.freeze(this)
  }

  /** @returns {string} e.g. `p(95)<800` — the form the k6 runtime understands. */
  toThresholdExpression() {
    const statistic = this.statistic === "p" ? `p(${this.percentile})` : this.statistic
    return `${statistic}${this.comparison}${this.limit}`
  }

  /** @returns {string} e.g. `http_req_duration p(95) < 800ms` — the form humans read. */
  describe() {
    const statistic = this.statistic === "p" ? `p(${this.percentile})` : this.statistic
    return `${this.metric} ${statistic} ${this.comparison} ${this.limit}${this.unit}`
  }
}

/**
 * A named set of objectives — the contract a scenario is held to.
 */
export class ServiceLevelAgreement {
  /**
   * @param {string} name
   * @param {ServiceLevelObjective[]} objectives
   */
  constructor(name, objectives) {
    if (!name) throw new Error("A service level agreement needs a name")
    if (!Array.isArray(objectives) || objectives.length === 0) {
      throw new Error(`"${name}" has no objectives — a test with nothing to breach cannot fail`)
    }
    this.name = name
    this.objectives = Object.freeze([...objectives])
    Object.freeze(this)
  }

  /**
   * Render to k6's `options.thresholds` shape: `{ metric: [expression, …] }`.
   * Several objectives on the same metric collapse into one array, which is
   * exactly how k6 expects them.
   */
  toK6Thresholds() {
    return this.objectives.reduce((thresholds, objective) => {
      const expressions = thresholds[objective.metric] ?? []
      expressions.push(objective.toThresholdExpression())
      thresholds[objective.metric] = expressions
      return thresholds
    }, /** @type {Record<string, string[]>} */ ({}))
  }

  /**
   * The trend statistics a summary has to contain for this agreement to be
   * reportable. k6 computes a fixed default set (no p99 among them), so an
   * objective on an uncommon percentile would be enforced but never shown.
   * Deriving the list from the objectives keeps the report honest by
   * construction.
   *
   * @param {string[]} [baseline]
   * @returns {string[]}
   */
  summaryTrendStats(baseline = ["avg", "min", "med", "max"]) {
    const percentiles = this.objectives
      .filter((objective) => objective.statistic === "p")
      .map((objective) => `p(${objective.percentile})`)
    return [...new Set([...baseline, ...percentiles])]
  }

  /** Markdown table of the agreement — used in reports so the gate is self-documenting. */
  toMarkdownTable() {
    const rows = this.objectives.map((o) => `| \`${o.metric}\` | ${o.describe()} | ${o.rationale} |`)
    return ["| Metric | Objective | Rationale |", "| --- | --- | --- |", ...rows].join("\n")
  }

  /** A relaxed copy — used by stress tests, which explore failure instead of gating on it. */
  relaxedTo(name, overrides) {
    const objectives = this.objectives
      .filter((objective) => overrides[objective.metric] !== undefined)
      .map(
        (objective) =>
          new ServiceLevelObjective({
            ...objective,
            limit: overrides[objective.metric].limit,
            rationale: overrides[objective.metric].rationale,
          }),
      )
    return new ServiceLevelAgreement(name, objectives)
  }
}
