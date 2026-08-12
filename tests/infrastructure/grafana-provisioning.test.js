import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { describe, it } from "node:test"

import { CUSTOM_METRIC_NAMES } from "../../src/domain/model/metric-name.js"

/**
 * The dashboards are provisioned from files, which means nobody clicks through
 * a wizard that would have caught a typo. These checks stand in for that: a
 * panel pointing at a datasource uid that is never provisioned renders as
 * "datasource not found", and a panel querying a metric the scenarios do not
 * record renders as an empty graph — both of which look like a broken test run
 * rather than a broken dashboard.
 */

const ROOT = path.resolve(fileURLToPath(new URL("../..", import.meta.url)))
const read = (relative) => readFileSync(path.join(ROOT, relative), "utf8")

const dashboard = JSON.parse(read("grafana/provisioning/dashboards/k6-load-test.json"))
const datasourceYaml = read("grafana/provisioning/datasources/influxdb.yml")

const K6_BUILT_IN_METRICS = ["http_req_duration", "http_req_failed", "http_reqs", "checks", "vus", "iterations"]

describe("the provisioned Grafana dashboard", () => {
  it("declares the identity Grafana needs to keep it stable across restarts", () => {
    assert.ok(dashboard.uid, "a dashboard without a uid is re-created on every provision")
    assert.ok(dashboard.title)
  })

  it("points every panel at a datasource that is actually provisioned", () => {
    const provisionedUid = datasourceYaml.match(/^\s*uid:\s*(\S+)/m)?.[1]
    assert.ok(provisionedUid, "the datasource provisioning file pins no uid")

    const panels = dashboard.panels.filter((panel) => panel.type !== "row")
    assert.ok(panels.length > 0)

    for (const panel of panels) {
      assert.equal(panel.datasource?.uid, provisionedUid, `panel "${panel.title}" points at an unknown datasource`)
    }
  })

  it("only queries metrics the scenarios actually record", () => {
    const known = new Set([...K6_BUILT_IN_METRICS, ...CUSTOM_METRIC_NAMES])

    for (const panel of dashboard.panels.filter((p) => p.targets)) {
      for (const target of panel.targets) {
        const measurement = target.query.match(/FROM "([^"]+)"/)?.[1]
        assert.ok(measurement, `panel "${panel.title}" has a target with no measurement`)
        assert.ok(known.has(measurement), `panel "${panel.title}" queries unknown metric "${measurement}"`)
      }
    }
  })

  it("charts every custom per-step metric somewhere", () => {
    const queries = dashboard.panels.flatMap((panel) => (panel.targets ?? []).map((target) => target.query)).join(" ")

    for (const metric of CUSTOM_METRIC_NAMES) {
      assert.ok(queries.includes(metric), `no panel charts "${metric}" — it is recorded but never seen`)
    }
  })

  it("gives every panel a title so the dashboard reads without guesswork", () => {
    for (const panel of dashboard.panels) {
      assert.ok(panel.title, `panel ${panel.id} has no title`)
    }
  })
})
