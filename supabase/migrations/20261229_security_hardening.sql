-- 2026-12-29: protect legacy whole-product JSON and consolidate read policies.
drop policy if exists "Public can read Mamlaka products" on public.mamlaka_products;
drop policy if exists "Admins can read Mamlaka products" on public.mamlaka_products;
create policy "Admins can read Mamlaka products" on public.mamlaka_products
 for select to authenticated using (exists(select 1 from public.admin_users a where a.user_id=(select auth.uid())));

drop policy if exists "Public can read non-sensitive Mamlaka settings" on public.mamlaka_settings;
drop policy if exists "Admins can read all Mamlaka settings" on public.mamlaka_settings;
create policy "Public and admins can read Mamlaka settings" on public.mamlaka_settings
 for select to anon, authenticated using (
   (key !~* '(pin|password|token|secret|credential)'
    and key !~* '(inventory|accounting|profit|cost|purchase|ledger|expense|movement|sales|margin|orders?|requests?|customer|client)'
    and key !~* '^mamlaka_supplier_catalog(_v[0-9]+)?$')
   or exists(select 1 from public.admin_users a where a.user_id=(select auth.uid()))
 );
drop policy if exists "public can read public settings" on public.app_settings;
drop policy if exists "admins can read all settings" on public.app_settings;
drop policy if exists "public or admins can read settings" on public.app_settings;
create policy "public and admins can read app settings" on public.app_settings
 for select to anon, authenticated using (
   key in ('public_site','theme','contact','social_links','store_hours')
   or exists(select 1 from public.admin_users a where a.user_id=(select auth.uid()))
 );