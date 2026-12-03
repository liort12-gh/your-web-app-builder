import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";

import { countUnseenFeedback } from "@/lib/feedback.functions";

export function OwnerFeedbackBell() {
  const load = useServerFn(countUnseenFeedback);
  const { data: count = 0 } = useQuery({
    queryKey: ["feedback-unseen"],
    queryFn: () => load({ data: undefined }),
    refetchInterval: 60_000,
  });
  if (count === 0) return null;
  return (
    <Link
      to="/team"
      hash="feedback"
      className="rounded-full bg-primary px-3 py-1 text-xs font-semibold text-primary-foreground"
    >
      {count} nieuwe {count === 1 ? "suggestie" : "suggesties"}
    </Link>
  );
}
