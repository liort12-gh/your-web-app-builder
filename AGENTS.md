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
