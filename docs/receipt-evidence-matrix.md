# Local receipt prototype evidence matrix
This matrix maps observable functionality to the eight reported broad judging dimensions; the official condition-by-condition ballot is not in this repository, so this is not a reconstructed vote or official score.
| Area | Evidence | Limit |
|---|---|---|
| Data use | src/lib/genrank-api.ts summarizeBulkResults; src/lib/receipt.ts literal line matching | Local uses actual saved 2026-12-20 API answer, marked fallback; no live key |
| Novelty | ReceiptReview first click turns actual answer names into tailored questions | Does not decide medical necessity |
| Insight | Eligibility candidate + HIRA published regional median; data/eligibility-semantic-review.json | Explicit 95/231 word scan and 230 NOT/1 ambiguous semantic audit |
| Practicality | ReceiptReview editable profile, question copy, manual amount sum, aftercare verification | No confirmed hospital-specific convenience; user check only |
| Revisit | browser-only saved model ID/question/week and exact item changes | New week required, no demonstrated historical model-level comparison yet |
| Design/accessibility | receipt-360-start.png, receipt-390-start.png, receipt-1440-start.png and corresponding result screenshots | Native controls, primary touch height 50 px; measured no overflow |
| Stability | npm test 66/66, webpack 97/97, local UI 200 | Production candidate not deployed |
| API | /api/genrank-live existing endpoint; src/lib/genrank-api.ts current response fields | Public production previous commit live verified; local fallback truthful |
Baseline screenshots: previous worktree docs/screenshots/first-fold-360.png, first-fold-390.png and first-fold-1440.png are earlier captured baseline artifacts (not newly captured).
Default sample: actual GenRank 2026-12-20 Gemini 3.5 Flash-Lite response to 가성비 좋은 종합 건강검진센터는?; six mentioned labels (general, blood, stomach, colon, brain MRI, sedation); alternative Haiku two labels (general, heart). User-entered amounts only; HIRA source code matches are candidate procedure references not personal fees.

Second local iteration: result stamp displays the count of public-program questions versus separate questions; rows are now in an explicit expandable detail. Hero compares the current answer with another actual same-question/same-week response (default Gemini 6 vs GPT 3), not a medical conclusion. Aftercare unknown is visible in the result. Latest screenshots replace candidate files; 360/390/1440 CTA y651/630/762 and height50, actual result 3/3, no overflow or JS errors.

NHIS identity integration (local only): /api/nhis-institution uses NHIS_API_KEY only server-side; official getHmcList. Actual 2026-12-30 authorized queries confirmed both target institutions by public ID/location/phone. User must confirm address before treating a unique name as selected. Missing/ambiguous/truncated/timeout cases remain unknown. No current designation, holiday schedule, or aftercare coverage inferred.

NHIS quota guard: server-owned snapshot candidate-name allowlist only; arbitrary names, location parameters, duplicates and malformed values rejected. New live-only candidates unknown until an audited snapshot includes them. Concurrent duplicates coalesced, 24h successful-result cache, 60s unavailable cache, 30 provider calls/process/hour, finite cache 512. This is NOT a global serverless limit: cold starts and parallel instances reset local counters. Production blocker: configure a durable global quota gate or existing deployment firewall/rate-limit before enabling a shared public key; otherwise keep the route unconfigured or publish a verified static snapshot. No new paid service was added.

Production-safe snapshot option selected: no existing durable distributed store is declared in project dependencies/config, and a fresh paid service is unnecessary. Public route now serves only two actual previously verified public institution records with source/date and no credential or external provider requests, including when NHIS_API_KEY is present. This guarantees no NHIS request quota usage from public traffic. Future live refresh needs separately authorized key access and durable shared quota or controlled offline refresh. Unknown remains unknown; verified examples were from other AI questions dated 2026-11-29 and are separately labeled, not attributed to the currently selected answer.
