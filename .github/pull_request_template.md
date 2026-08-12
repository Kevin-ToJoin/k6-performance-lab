## What changed

<!-- One paragraph. What is different after this PR that was not before? -->

## Why

<!-- The problem, not the solution. If it changes a threshold, justify the number. -->

## Evidence

<!-- Paste the objectives table from reports/*.md, or the CI job summary link.
     Numbers come from a run, not from memory. -->

## Checklist

- [ ] `npm test` passes (unit, application and architecture tests)
- [ ] `npm run check:links` passes
- [ ] If an SLO changed: `npm run docs:slo` was re-run and the rationale updated
- [ ] If the journey changed: a scenario was run against the live target and the result is above
- [ ] No secrets, tokens or private hostnames in the diff
