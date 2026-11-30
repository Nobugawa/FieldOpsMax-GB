# Public preview

The free preview is https://nobugawa.github.io/FieldOpsMax-GB/

It is served from the `gh-pages` branch of `Nobugawa/FieldOpsMax-GB`. Unpack `site.tar.gz` at the root of that branch and push the branch. The archive is the static export itself (including `.nojekyll`), built with `NEXT_PUBLIC_BASE_PATH=/FieldOpsMax-GB`.

In the GitHub repo, set Settings → Pages → Build and deployment to **Deploy from a branch**, branch `gh-pages`, folder `/ (root)`.

The GitHub Actions workflow (`.github/workflows/pages.yml`) lives on Origin only for now. It is not in this source bundle. The token used to publish the public repo cannot upload workflow files.

Local `npm run dev` leaves `NEXT_PUBLIC_BASE_PATH` unset, so the app stays at `/`.
