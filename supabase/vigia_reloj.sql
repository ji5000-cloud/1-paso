-- Cada hora. Correr después de vigia.sql y de publicar la función vigia.
select cron.schedule('vigia-1paso', '23 * * * *', $$
  select net.http_post(url := 'https://embhutnrqsipynegldng.supabase.co/functions/v1/vigia', body := '{}'::jsonb, timeout_milliseconds := 140000);
$$);
