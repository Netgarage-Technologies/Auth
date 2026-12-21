-- Covers every session deletion, including direct ERP SQL and bulk revocation.
-- Revoke before the provider FKs can turn a browser grant into a sessionless one.
CREATE OR REPLACE FUNCTION public.netgarage_revoke_provider_tokens()
RETURNS trigger LANGUAGE plpgsql SET search_path = pg_catalog AS $$
BEGIN
    DELETE FROM public.ba_oauth_access_token WHERE "sessionId" = OLD.id;
    DELETE FROM public.ba_oauth_refresh_token WHERE "sessionId" = OLD.id;
    RETURN OLD;
END;
$$;

DROP TRIGGER IF EXISTS netgarage_revoke_provider_tokens ON public.ba_session;
CREATE TRIGGER netgarage_revoke_provider_tokens
BEFORE DELETE ON public.ba_session
FOR EACH ROW EXECUTE FUNCTION public.netgarage_revoke_provider_tokens();
