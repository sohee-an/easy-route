-- 길 페이지의 "맞았어요 / 달랐어요" 저장용. 서버의 secret 키로만 쓴다.
create table road_feedback (
  id bigint generated always as identity primary key,
  road text not null,
  verdict text not null check (verdict in ('match', 'differ')),
  created_at timestamptz not null default now()
);
-- 정책을 만들지 않으므로 공개 키로는 읽지도 쓰지도 못한다.
alter table road_feedback enable row level security;
