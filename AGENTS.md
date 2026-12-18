# Project Guidelines & Rules

## Ticket Completion & PR Workflow
Whenever you complete a ticket or ticket group:
1. Ensure the full CI verification suite passes locally (`npm run check:ci`).
2. Commit changes on a dedicated feature branch (`feature/<TICKET-IDS>`).
3. Automatically push the feature branch to `origin` and open a Pull Request using `gh pr create`.
4. Verify both GitHub Actions checks and the Cloudflare Pages Deploy Preview succeed before declaring complete:
   - Verify CI checks pass using `gh pr checks`.
   - Provide the user with the PR URL and the accompanying Cloudflare Pages Deploy Preview URL (e.g. `https://<branch>.copio-documents.pages.dev` or the preview URL from the PR comment / `Cloudflare Pages` check).
