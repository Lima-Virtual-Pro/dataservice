-- Index the inviter foreign key introduced by Dataservice 6.1.
CREATE INDEX IF NOT EXISTS dc5_members_invited_by_idx
  ON public.dc5_members (invited_by);
