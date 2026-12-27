-- 길 페이지의 "맞았어요 / 달랐어요" 저장용. Supabase 의 SQL Editor 에 통째로 붙여넣고 Run.
create table public.road_feedback (
  id bigint generated always as identity primary key,
  road text not null check (length(road) <= 60),
  verdict text not null check (verdict in ('match', 'differ')),
  reason text check (reason in ('easier', 'missed', 'route')),
  created_at timestamptz not null default now(),
  check ((verdict = 'differ') = (reason is not null))
);

-- 정책을 만들지 않으므로 공개 키로는 읽지도 쓰지도 못한다. 서버의 secret 키로만 쓴다.
alter table public.road_feedback enable row level security;
revoke all on public.road_feedback from anon, authenticated;
grant select, insert on public.road_feedback to service_role;

-- 길마다 모아 보는 표. 답이 많은 길이 위로 온다.
create view public.road_feedback_summary with (security_invoker = true) as
select
  road as "길",
  count(*) as "답",
  count(*) filter (where verdict = 'match') as "맞았어요",
  count(*) filter (where reason = 'easier') as "생각보다 쉬움",
  count(*) filter (where reason = 'missed') as "빠진 곳 있음",
  count(*) filter (where reason = 'route') as "길이 다름",
  max(created_at) as "마지막 답"
from public.road_feedback
group by road
order by count(*) desc;
revoke all on public.road_feedback_summary from anon, authenticated;
