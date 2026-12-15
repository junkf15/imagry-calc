# Imagery Calc CI/CD

Run locally from the repository root with Node.js 22 and Git:
```sh
bash scripts/fetch-background.sh
bash tests/source-checks.sh
npm exec --yes --package=eslint@9.39.1 -- eslint --max-warnings 0 .
node --test tests/*.test.mjs
```

The CI and Pages workflow runs on PRs to main, pushes to main, and manual dispatch. It executes ESLint (pinned top-level version 9.39.1, zero warnings), GREP checks, Node unit and simulated UI tests against the production modules, and Gitleaks. ESLint is a CI/development-only dependency and npm resolves its transitive dependencies at execution time; no lint library is shipped to users. Only a successful main-branch test job permits packaging and deployment. The artifact contains only the runtime application assets, including the four ES modules. Service worker cache v6 includes those modules.

**One-time repository setup:** Settings > Pages > Build and deployment > Source: GitHub Actions (not Deploy from a branch). Under Settings > Rules > Rulesets (or Branches), optionally require the test job to pass before merging into main. Without this rule, a merge may occur before CI passes, but the Actions-based deployment still waits for successful tests. If Pages environment approval is configured, deployment waits for that approval.

The tests use a simulated DOM; real Safari/iOS offline behavior still requires device testing. GREP checks are supplemental, not a substitute for Gitleaks. No secrets should be needed for deployment. For changes to default values, update their assertions and increment the service worker cache version when runtime assets change.

The background JPEG is fetched and validated in both test and package jobs. It is included in the deployment artifact and service-worker cache. The source is public-domain NPS photography; see README for attribution.
