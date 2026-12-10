-- Make Dataservice invitation acceptance safe to retry after a browser/network interruption.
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

  IF v_updated = 1 THEN
    RETURN jsonb_build_object('accepted', true, 'already_accepted', false, 'workspace_id', p_workspace_id);
  END IF;

  IF EXISTS (
    SELECT 1
      FROM public.dc5_members m
     WHERE m.workspace_id = p_workspace_id
       AND m.user_id = v_user_id
       AND m.active = true
       AND m.invitation_pending = false
       AND m.invite_accepted_at IS NOT NULL
  ) THEN
    RETURN jsonb_build_object('accepted', true, 'already_accepted', true, 'workspace_id', p_workspace_id);
  END IF;

  RAISE EXCEPTION 'Não existe convite pendente para esta conta nesta organização.'
    USING errcode = 'P0002';
END;
$function$;
