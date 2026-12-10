-- Dataservice Condutor Enterprise 6.1: invitation lifecycle and membership privacy.
-- This migration is limited to dc5_* objects in the shared Lima Redator project.

ALTER TABLE public.dc5_members
  ADD COLUMN IF NOT EXISTS invitation_pending boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS invite_sent_at timestamptz,
  ADD COLUMN IF NOT EXISTS invite_accepted_at timestamptz,
  ADD COLUMN IF NOT EXISTS invited_by uuid REFERENCES auth.users(id) ON DELETE SET NULL;

COMMENT ON COLUMN public.dc5_members.invitation_pending IS
  'True only while a Dataservice workspace invitation has not yet been accepted.';
COMMENT ON COLUMN public.dc5_members.invite_sent_at IS
  'Timestamp when the Dataservice invitation email was requested.';
COMMENT ON COLUMN public.dc5_members.invite_accepted_at IS
  'Timestamp when the invited user confirmed the email and completed first access.';
COMMENT ON COLUMN public.dc5_members.invited_by IS
  'Authenticated Dataservice owner/admin who issued the workspace invitation.';

DROP POLICY IF EXISTS dc5_member_read ON public.dc5_members;
CREATE POLICY dc5_member_read
  ON public.dc5_members
  FOR SELECT
  TO authenticated
  USING (
    user_id = (SELECT auth.uid())
    OR dc5_private.member_role(workspace_id) = ANY (ARRAY['owner'::text, 'admin'::text])
  );

CREATE OR REPLACE FUNCTION dc5_private.accept_workspace_invitation(p_workspace_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_user_id uuid := auth.uid();
  v_email_confirmed_at timestamptz;
  v_updated integer := 0;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Sessão não autenticada.' USING errcode = '42501';
  END IF;

  SELECT u.email_confirmed_at
    INTO v_email_confirmed_at
    FROM auth.users u
   WHERE u.id = v_user_id
     AND u.deleted_at IS NULL;

  IF v_email_confirmed_at IS NULL THEN
    RAISE EXCEPTION 'Confirme o endereço de e-mail antes de aceitar o convite.'
      USING errcode = '42501';
  END IF;

  UPDATE public.dc5_members
     SET active = true,
         invitation_pending = false,
         invite_accepted_at = now()
   WHERE workspace_id = p_workspace_id
     AND user_id = v_user_id
     AND active = false
     AND invitation_pending = true;

  GET DIAGNOSTICS v_updated = ROW_COUNT;

  IF v_updated <> 1 THEN
    RAISE EXCEPTION 'Não existe convite pendente para esta conta nesta organização.'
      USING errcode = 'P0002';
  END IF;

  RETURN jsonb_build_object('accepted', true, 'workspace_id', p_workspace_id);
END;
$function$;

REVOKE ALL ON FUNCTION dc5_private.accept_workspace_invitation(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION dc5_private.accept_workspace_invitation(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.dc5_accept_workspace_invitation(p_workspace_id uuid)
RETURNS jsonb
LANGUAGE sql
SECURITY INVOKER
SET search_path TO ''
AS $function$
  SELECT dc5_private.accept_workspace_invitation(p_workspace_id);
$function$;

REVOKE ALL ON FUNCTION public.dc5_accept_workspace_invitation(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.dc5_accept_workspace_invitation(uuid) TO authenticated;

COMMENT ON FUNCTION public.dc5_accept_workspace_invitation(uuid) IS
  'Accepts one pending Dataservice workspace invitation for the authenticated, email-confirmed user.';
