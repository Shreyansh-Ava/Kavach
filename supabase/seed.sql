-- 40 invented rows so the dashboard is not empty. The dashboard labels each one "demo data".
-- Run once in the Supabase SQL editor. To remove them: delete from public_feed where is_seed;
insert into public.public_feed (masked_target, scam_type, is_seed, created_at)
select
  (array['ref', 'kyc', 'hel', 'pay', 'sup', 'win', 'off', 'car'])[1 + (n * 5) % 8] || '****@example' || (1 + n % 9),
  (array['refund_qr', 'electricity', 'kyc', 'refund_qr', 'fake_collect', 'electricity', 'job', 'refund_qr', 'prize', 'wrong_transfer'])[1 + n % 10],
  true,
  now() - n * interval '23 minutes'
from generate_series(1, 40) as n;
