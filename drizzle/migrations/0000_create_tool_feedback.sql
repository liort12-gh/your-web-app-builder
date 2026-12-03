CREATE TABLE public.tool_feedback (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  author_name text,
  author_email text NOT NULL,
  what_text text NOT NULL,
  solves_text text NOT NULL,
  context text,
  status text NOT NULL DEFAULT 'new',
  follow_up text,
  reply text,
  owner_seen boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.tool_feedback TO service_role;
ALTER TABLE public.tool_feedback ENABLE ROW LEVEL SECURITY;
CREATE TRIGGER tool_feedback_updated_at BEFORE UPDATE ON public.tool_feedback
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();