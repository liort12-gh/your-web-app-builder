import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { answerQuestion, listMyQuestions, submitFeedback } from "@/lib/feedback.functions";

const MIN = 15;

export function FeedbackButton() {
  const [open, setOpen] = useState(false);
  const loadQuestions = useServerFn(listMyQuestions);
  const { data: questions = [] } = useQuery({
    queryKey: ["my-feedback-questions"],
    queryFn: () => loadQuestions({ data: undefined }),
    refetchInterval: 120_000,
  });

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="relative text-foreground hover:text-primary"
      >
        Feedback
        {questions.length > 0 && (
          <span className="absolute -right-3 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-semibold text-primary-foreground">
            {questions.length}
          </span>
        )}
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-lg">
          {open && <FeedbackForm questions={questions} onDone={() => setOpen(false)} />}
        </DialogContent>
      </Dialog>
    </>
  );
}

function FeedbackForm({
  questions,
  onDone,
}: {
  questions: { id: string; what: string; followUp: string }[];
  onDone: () => void;
}) {
  const queryClient = useQueryClient();
  const submit = useServerFn(submitFeedback);
  const answer = useServerFn(answerQuestion);
  const [what, setWhat] = useState("");
  const [solves, setSolves] = useState("");
  const [sent, setSent] = useState(false);
  const [err, setErr] = useState("");
  const [replies, setReplies] = useState<Record<string, string>>({});

  const send = useMutation({
    mutationFn: () =>
      submit({
        data: { what, solves, context: window.location.pathname.replace("/", "") || undefined },
      }),
    onSuccess: () => setSent(true),
    onError: () => setErr("Versturen mislukt, probeer opnieuw"),
  });

  const reply = useMutation({
    mutationFn: (v: { id: string; reply: string }) => answer({ data: v }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["my-feedback-questions"] }),
  });

  if (sent) {
    return (
      <div className="space-y-4">
        <DialogHeader>
          <DialogTitle>Bedankt!</DialogTitle>
          <DialogDescription>Je suggestie is verstuurd naar de beheerder.</DialogDescription>
        </DialogHeader>
        <button
          onClick={onDone}
          className="w-full rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground"
        >
          Sluiten
        </button>
      </div>
    );
  }

  const valid = what.trim().length >= MIN && solves.trim().length >= MIN;

  return (
    <div className="space-y-5">
      <DialogHeader>
        <DialogTitle>Feedback op de tool</DialogTitle>
        <DialogDescription>Twee vragen, zodat je voorstel direct concreet is.</DialogDescription>
      </DialogHeader>

      {questions.map((q) => (
        <div key={q.id} className="rounded-md border border-primary/40 bg-primary/5 p-3">
          <p className="text-xs text-muted-foreground">Vraag van de beheerder over: “{q.what}”</p>
          <p className="mt-1 text-sm font-medium text-foreground">{q.followUp}</p>
          <textarea
            value={replies[q.id] ?? ""}
            onChange={(e) => setReplies({ ...replies, [q.id]: e.target.value })}
            rows={2}
            className="mt-2 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
            placeholder="Je antwoord"
          />
          <button
            disabled={(replies[q.id] ?? "").trim().length < 2 || reply.isPending}
            onClick={() => reply.mutate({ id: q.id, reply: replies[q.id] ?? "" })}
            className="mt-2 rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground disabled:opacity-50"
          >
            Antwoord versturen
          </button>
        </div>
      ))}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          setErr("");
          if (valid) send.mutate();
        }}
        className="space-y-4"
      >
        <div>
          <label htmlFor="fb-what" className="text-sm font-medium text-foreground">
            Wat wil je toevoegen of aanpassen?
          </label>
          <p className="text-xs text-muted-foreground">
            Beschrijf de gewenste aanpassing zo concreet mogelijk, en leg uit waarom dit nodig is.
          </p>
          <textarea
            id="fb-what"
            value={what}
            onChange={(e) => setWhat(e.target.value)}
            rows={4}
            maxLength={2000}
            placeholder="Bijv.: Voeg een toggle toe voor ... want op dit moment moeten we ..."
            className="mt-2 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label htmlFor="fb-solves" className="text-sm font-medium text-foreground">
            Wat lost dit op?
          </label>
          <p className="text-xs text-muted-foreground">
            Welke frictie of fouten neemt dit weg in het salestraject, of hoeveel tijd bespaart het?
          </p>
          <textarea
            id="fb-solves"
            value={solves}
            onChange={(e) => setSolves(e.target.value)}
            rows={3}
            maxLength={2000}
            placeholder="Bijv.: Dit voorkomt dat we handmatig tarieven moeten narekenen bij ..."
            className="mt-2 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
          />
        </div>
        {!valid && (what || solves) && (
          <p className="text-xs text-muted-foreground">
            Beantwoord beide vragen met minimaal {MIN} tekens.
          </p>
        )}
        {err && <p className="text-xs text-destructive">{err}</p>}
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onDone}
            className="rounded-md border border-input px-3 py-2 text-sm"
          >
            Annuleren
          </button>
          <button
            type="submit"
            disabled={!valid || send.isPending}
            className="rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground disabled:opacity-50"
          >
            {send.isPending ? "Versturen…" : "Versturen"}
          </button>
        </div>
      </form>
    </div>
  );
}
