-- Llama a la función avisos cada 10 minutos, solo si a alguien le toca. Correr después de avisos.sql y de publicar la función.
create extension if not exists pg_cron;
create extension if not exists pg_net;
select cron.schedule('avisos-1paso', '*/10 * * * *', $$
  select net.http_post(url := 'https://embhutnrqsipynegldng.supabase.co/functions/v1/avisos', body := '{}'::jsonb)
  where exists (select 1 from public.avisos a where extract(hour from now() at time zone a.tz) between a.hora and a.hora + 1 and (a.ultimo is null or a.ultimo < (now() at time zone a.tz)::date));
$$);
