# M06-2 review: facts and case studies (#134)

## What changed
- UP Barber: role is the manager dashboard, the tests and the documentation; the API and the mobile app are the team's. No linked repository documents the documentation (the dashboard repository has no README or docs; the API repository is private), so it is recorded as the author's own statement of 2026-12-22 (evidence `owner-statement`, a private document).
- Delphos: built during his software engineering internship at Alfabra Elevadores, deployed as a pilot, individual work under supervision. Source: the public résumé (evidence `resume`).
- Columbina: `experience-employment` is now a known answer from the résumé (employer, title and dates only). Availability for hire stays "not documented" (entry `contact`, test in `contact.test.ts` unchanged).
- Case studies: a `summary` (role, technologies, status) on every project, shown under the title; at the end "Next project" and "Write to me" (`/#horizon`). Vetor opens with the CLI image (it exists), then the logo.
- No number from the résumé (lines of code, test counts, services) was used: the content rules need a source for each and the résumé's counts are not verifiable from the repositories.

## Companion eval
Before: 44/58 (76%). After: 48/62 (77%); 4 experience cases added (all pass), 1 contact case added (passes). Remaining failures are the 14 that failed before. `npm run companion:check`: corpus ok, 52 entries, 8 documented gaps (was 9).

## Captures (headless Brave over CDP, static build, tab visible)
`delphos-` and `up-barber-` and `vetor-` at `1440x900` and `390x844` (full page). The capture of Columbina's answer was removed: on 2026-12-22 the owner chose that she names only the internship and points to the résumé for the earlier jobs, and the capture showed the first wording, which listed them.

## Not done
The résumé PDF still says UP Barber was "Mainly backend" and "client contact and project documentation"; it is the owner's document and was not edited, so it disagrees with the site until the owner corrects it.
