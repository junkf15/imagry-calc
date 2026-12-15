# Release and rollback

1. Track planned changes using GitHub Issues. Develop on a feature branch.
2. Update VERSION in config.mjs (MAJOR.MINOR.PATCH), CHANGELOG.md and the service-worker cache version for a release. Run CI and review the PR.
3. Require the test check on main: Settings > Rules > Rulesets > New branch ruleset; target main, enable require pull request and require status checks, select the workflow's test check, enable enforcement. Do not require self-approval in a single-maintainer repository.
4. Merge after CI success. Pages packaging and deployment depend on the test job. Production smoke checks compare served runtime files to the merged source. The release job creates a version tag and generated release notes only after smoke checks pass.
5. For rollback, use GitHub's Revert PR operation or git revert of the squash commit on a new branch. Resolve conflicts, assign a new patch version (do not reuse a release tag), increment the service worker cache version, record rollback in CHANGELOG, run CI, merge, then verify production smoke checks. Existing browser caches refresh online. Keep previous tags intact.
6. Investigate failing smoke tests before announcing release. Do not bypass CI. Settings > Pages must use GitHub Actions.

The connected repository interface may not support editing branch rules directly; confirm enforcement in repository settings.
