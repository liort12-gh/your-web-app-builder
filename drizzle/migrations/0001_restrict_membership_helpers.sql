CREATE OR REPLACE FUNCTION public.is_app_owner(_user_id uuid)
 RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
  SELECT _user_id = auth.uid() AND EXISTS (
    SELECT 1 FROM public.team_members
    WHERE user_id = _user_id AND is_owner AND status = 'approved'
  )
$$;
CREATE OR REPLACE FUNCTION public.is_approved_member(_user_id uuid)
 RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
  SELECT _user_id = auth.uid() AND EXISTS (
    SELECT 1 FROM public.team_members
    WHERE user_id = _user_id AND status = 'approved'
  )
$$;