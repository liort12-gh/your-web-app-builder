import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";

import type { FeedbackItem, FeedbackStatus } from "@/lib/feedback.functions";
import { listFeedback, reviewFeedback } from "@/lib/feedback.functions";

const label: Record<FeedbackStatus, string> = {
  new: "Nieuw",
  question: "Vraag gesteld",
  approved: "Goedgekeurd",
  rejected: "Afgewezen",
};

export function FeedbackReview() {
  const load = useServerFn(listFeedback);
  const { data, isLoading } = useQuery({
    queryKey: ["feedback"],
    queryFn: () => load({ data: undefined }),
  });

  return (
    <section id="feedback" className="mt-10">
      <h2 className="text-lg font-semibold text-foreground">Feedback & wensen</h2>
      <p className="mt-1 text-sm text-muted-foreground">Alleen zichtbaar voor jou.</p>
      {isLoading && <p className="mt-4 text-sm text-muted-foreground">Laden…</p>}
      {data && data.length === 0 && (
        <p className="mt-4 text-sm text-muted-foreground">Nog geen suggesties.</p>
      )}
      <div className="mt-4 space-y-3">
        {data?.map((f) => <Item key={f.id} f={f} />)}
      </div>
    </section>
  );
}

function Item({ f }: { f: FeedbackItem }) {
  const queryClient = useQueryClient();
  const review = useServerFn(reviewFeedback);
  const [asking, setAsking] = useState(false);
  const [question, setQuestion] = useState("");
  const m = useMutation({
    mutationFn: (v: { action: "seen" | "approved" | "rejected" | "question"; followUp?: string }) =>
      review({ data: { id: f.id, ...v } }),
    onSuccess: () => {
      setAsking(false);
      setQuestion("");
      queryClient.invalidateQueries({ queryKey: ["feedback"] });
      queryClient.invalidateQueries({ queryKey: ["feedback-unseen"] });
    },
  });

  return (
    <article
      className={`rounded-lg border bg-card p-4 ${f.ownerSeen ? "border-border" : "border-primary"}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <span>
          {f.authorName ?? f.authorEmail} · {new Date(f.createdAt).toLocaleString("nl-NL")}
          {f.context ? ` · ${f.context}` : ""}
        </span>
        <span className="rounded-full bg-muted px-2 py-0.5 font-medium text-foreground">
          {label[f.status]}
        </span>
      </div>
      <p className="mt-3 text-xs font-medium text-muted-foreground">Wat & waarom</p>
      <p className="whitespace-pre-wrap text-sm text-foreground">{f.what}</p>
      <p className="mt-2 text-xs font-medium text-muted-foreground">Wat lost dit op</p>
      <p className="whitespace-pre-wrap text-sm text-foreground">{f.solves}</p>
      {f.followUp && (
        <div className="mt-3 rounded-md bg-muted/60 p-3 text-sm">
          <p>
            <span className="font-medium">Jouw vraag:</span> {f.followUp}
          </p>
          <p className="mt-1">
            <span className="font-medium">Antwoord:</span>{" "}
            {f.reply ?? <span className="text-muted-foreground">nog geen antwoord</span>}
          </p>
        </div>
      )}
      {asking && (
        <div className="mt-3">
          <textarea
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            rows={2}
            placeholder="Je vervolgvraag aan de collega"
            className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
          />
        </div>
      )}
      <div className="mt-3 flex flex-wrap gap-2">
        {asking ? (
          <>
            <button
              disabled={question.trim().length < 2 || m.isPending}
              onClick={() => m.mutate({ action: "question", followUp: question })}
              className="rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground disabled:opacity-50"
            >
              Vraag versturen
            </button>
            <button onClick={() => setAsking(false)} className="rounded-md border px-3 py-1.5 text-xs">
              Annuleren
            </button>
          </>
        ) : (
          <>
            <button
              disabled={m.isPending}
              onClick={() => m.mutate({ action: "approved" })}
              className="rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground"
            >
              Goedkeuren
            </button>
            <button
              disabled={m.isPending}
              onClick={() => m.mutate({ action: "rejected" })}
              className="rounded-md border border-destructive px-3 py-1.5 text-xs font-medium text-destructive"
            >
              Afwijzen
            </button>
            <button onClick={() => setAsking(true)} className="rounded-md border px-3 py-1.5 text-xs">
              Vraag stellen
            </button>
            {!f.ownerSeen && (
              <button
                disabled={m.isPending}
                onClick={() => m.mutate({ action: "seen" })}
                className="rounded-md px-3 py-1.5 text-xs text-muted-foreground hover:text-foreground"
              >
                Markeer als gelezen
              </button>
            )}
          </>
        )}
      </div>
    </article>
  );
}
