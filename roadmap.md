# Roadmap

- [x] Translate merchant and partner agreement pages according to the proposal language and verify both in the generator and PDF.

- [x] Show how each proposed top-bar option reorganizes existing controls and interactions.
- [x] Implement the approved top-bar direction without changing functionality.
- [ ] Refine the sidebar using the chosen structured direction, preserving every feature and keeping the long payment-method list neat.
- [x] Phase 1 build: sign in, forgot/reset password, sign out, request access, owner approval/rejection/deactivation, ownership transfer by user ID, proposal ownership per user, server-side authorization, protected generator and overview.
- [x] Phase 1 verification: owner bootstrap, save/open/delete round-trip, PDF download, pending block (UI + no data leak), signed-out redirects, unauthenticated server calls rejected (401).
- [ ] Publish Phase 1 to the public URL (app stays login-protected).
- [ ] Phase 2 (ON HOLD pending Compliance approval — plan saved in .lovable/plan.md): prospect signing flow with 6-digit email code gate + audit trail + signed PDF; mandatory revenue calculator before sending; Salesforce sync (stage "Proposal Sent"→"Closed Won/Signed" + Opportunity Amount); post-signing redirect to MSP account signup. Blocked on: Compliance approval, sender email domain, Salesforce connector, signup URLs.

## Open (3 Dec 2026)
- [x] Semi-blended card pricing on POS
- [x] French as third proposal language (incl. agreements)
- [x] New document type: POS Terminal Order form (quantities only, no prices)

## POS order variants (3 Dec 2026)
- [x] Add existing partner (default), new partner and single merchant selection, conditional Sunmi questions and complete PDF fields.
- [x] Verify conditional inputs, saved orders, PDF export and email subject for each variant.
