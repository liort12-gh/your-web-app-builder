<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Keep agreement language variants in the generator document and select them through `agreementText`; this keeps preview and PDF content on the same language path.
- Tool feedback lives in public.tool_feedback, reachable only via server functions in src/lib/feedback.functions.ts (RLS on, no policies); approve/reject status stays owner-only, colleagues only see follow-up questions to answer.
- Generator French: L(nl,en,fr) falls back to the FR map keyed by the English text, then English; add a third argument only for computed strings. Keeps ~130 call sites untouched.
- POS order forms use docType 'order' and S.order; orderSetupFields defines conditional questions for both sidebar and document so saved data and PDF exports follow the same variant; older orders default to existing partner.
- POS domestic country switches use each row's existing `on` flag; missing flags mean enabled, preserving saved rates and positional edit references.
- Map access-request weak-password errors separately from other signup failures; keep account-related errors generic to avoid revealing registered accounts.
- Generator "Nieuwe stijl (test)" template (`S.tpl==='nieuw'`, default unset = classic) is rebuilt read-only into `#preview2` from the classic `#preview` pages, which stay rendered offscreen; keeps one content path and positional edit capture intact. Exports must use `previewPages()`.
