-- V7.0: operating administrator, separate from owner-only security controls.
-- Preserve all existing conditions and expand only explicitly enumerated operational policies.
do $policy$
declare r record; q text; c text; cmd text;
begin
 for r in select * from pg_policies where
 (schemaname='public' and policyname in ('rt_owner_stock_insert','rt_owner_stock_update','rt_owner_category_delete','rt_owner_category_insert','rt_owner_category_update','rt_owner_edit','rt_owner_create_draft','rt_owner_product_draft_insert','rt_owner_image_delete','rt_owner_image_insert','rt_owner_movements','rt_owner_customer_create','rt_owner_customer_read','rt_owner_customer_update','rt_owner_order_read','rt_owner_items_read'))
 or (schemaname='storage' and tablename='objects' and policyname in ('rt_catalog_upload','rt_catalog_download'))
 loop
  q:=replace(r.qual,'role = ''owner''::text','role IN (''owner''::text,''admin''::text)');
  c:=replace(r.with_check,'role = ''owner''::text','role IN (''owner''::text,''admin''::text)');
  if q is not distinct from r.qual and c is not distinct from r.with_check then
   if r.policyname='rt_catalog_upload' and coalesce(c,'') like '%v53_image_quota_ok%' then continue; end if;
   raise exception 'Unexpected authorization expression: %',r.policyname;
  end if;
  cmd:=format('alter policy %I on %I.%I',r.policyname,r.schemaname,r.tablename);
  if q is not null then cmd:=cmd||' using ('||q||')';end if;
  if c is not null then cmd:=cmd||' with check ('||c||')';end if;
  execute cmd;
 end loop;
 for r in select * from pg_policies where schemaname='public' and policyname='rt_staff_read' and tablename in ('rt_products','rt_categories','rt_product_images','rt_inventory','rt_retired_skus')
 loop
  execute format('alter policy %I on %I.%I using (exists(select 1 from public.rt_admin_members m where m.user_id=(select auth.uid()) and (m.role=''owner'' or (m.role=''admin'' and (select auth.jwt()->>''aal'')=''aal2''))))',r.policyname,r.schemaname,r.tablename);
 end loop;
end $policy$;
do $guard$
declare f record; d text; next_d text;
begin
 for f in select p.oid,p.proname from pg_proc p join pg_namespace n on n.oid=p.pronamespace where
 (n.nspname='rt_private' and p.proname in ('require_commerce_owner','v53_image_quota_ok'))
 or (n.nspname='public' and p.proname='rt_replace_product_images')
 loop
  d:=pg_get_functiondef(f.oid);
  next_d:=replace(replace(d,'role=''owner''','role in (''owner'',''admin'')'),'role = ''owner''','role in (''owner'',''admin'')');
  if d=next_d then raise exception 'Unexpected function guard: %',f.proname;end if;
  execute next_d;
 end loop;
end $guard$;
-- Owner-only team management. No direct membership grants for authenticated users.
create function rt_private.require_team_owner() returns void language plpgsql stable security definer set search_path='' as $$
begin
 if auth.uid() is null or (auth.jwt()->>'aal') is distinct from 'aal2' or not exists(select 1 from public.rt_admin_members where user_id=auth.uid() and role='owner') then raise exception 'owner MFA required' using errcode='42501';end if;
end $$;
create function rt_private.team_list() returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 perform rt_private.require_team_owner();
 return coalesce((select jsonb_agg(jsonb_build_object('id',m.user_id,'email',u.email,'role',m.role,'confirmed',u.email_confirmed_at is not null) order by m.role desc,m.created_at) from public.rt_admin_members m join auth.users u on u.id=m.user_id),'[]'::jsonb);
end $$;
create function rt_private.team_grant_admin(p_email text) returns uuid language plpgsql security definer set search_path='' as $$
declare v_id uuid; v_role text;
begin
 perform rt_private.require_team_owner();
 if p_email is null or length(p_email)>254 then raise exception 'invalid email';end if;
 lock table public.rt_admin_members in share row exclusive mode;
 select id into strict v_id from auth.users where lower(email)=lower(btrim(p_email)) and (email_confirmed_at is not null or invited_at is not null);
 select role into v_role from public.rt_admin_members where user_id=v_id;
 if v_role='owner' then raise exception 'owner cannot be modified' using errcode='42501';end if;
 if v_role='admin' then return v_id;end if;
 insert into public.rt_admin_members(user_id,role) values(v_id,'admin') on conflict(user_id) do update set role='admin';
 insert into public.rt_audit_log(actor,action,entity,entity_id,before_data,after_data) values(auth.uid(),'grant','rt_admin_members',v_id::text,jsonb_build_object('role',v_role),jsonb_build_object('role','admin'));
 return v_id;
end $$;
create function rt_private.team_revoke_admin(p_user_id uuid) returns void language plpgsql security definer set search_path='' as $$
begin
 perform rt_private.require_team_owner();
 delete from public.rt_admin_members where user_id=p_user_id and role='admin';
 if not found then raise exception 'administrator not found' using errcode='42501';end if;
 insert into public.rt_audit_log(actor,action,entity,entity_id,before_data,after_data) values(auth.uid(),'revoke','rt_admin_members',p_user_id::text,jsonb_build_object('role','admin'),null);
end $$;
revoke all on function rt_private.require_team_owner(),rt_private.team_list(),rt_private.team_grant_admin(text),rt_private.team_revoke_admin(uuid) from public,anon,authenticated;
grant execute on function rt_private.team_list(),rt_private.team_grant_admin(text),rt_private.team_revoke_admin(uuid) to authenticated;
create function public.rt_team_list() returns jsonb language sql stable security invoker set search_path='' as $$select rt_private.team_list()$$;
create function public.rt_team_grant_admin(p_email text) returns uuid language sql security invoker set search_path='' as $$select rt_private.team_grant_admin(p_email)$$;
create function public.rt_team_revoke_admin(p_user_id uuid) returns void language sql security invoker set search_path='' as $$select rt_private.team_revoke_admin(p_user_id)$$;
revoke all on function public.rt_team_list(),public.rt_team_grant_admin(text),public.rt_team_revoke_admin(uuid) from public,anon,authenticated;
grant execute on function public.rt_team_list(),public.rt_team_grant_admin(text),public.rt_team_revoke_admin(uuid) to authenticated;
