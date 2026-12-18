-- ============================================================
--  2026-12-18 추가: signature_exists
--  같은 휴대폰에서 [다시 서명하기]를 누른 사람이 이름을 고르고 [서명하러 가기]를
--  누를 때 호출한다. 오늘 이 연수에 그 이름의 서명 기록이 아직 있는지만
--  true/false로 알려 준다 (서명 그림·시각·부서는 돌려주지 않음).
--  Supabase 대시보드 → SQL Editor에 통째로 붙여 넣고 Run 한 번이면 된다.
--  여러 번 실행해도 안전하다.
-- ============================================================
create or replace function signature_exists(
  p_org_key text, p_sign_date date, p_training_title text, p_name text
)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object('exists', exists(
    select 1 from signatures
    where org_key = p_org_key
      and sign_date = p_sign_date
      and training_title = p_training_title
      and name = p_name
  ));
$$;

revoke execute on function signature_exists(text, date, text, text) from public, anon, authenticated;
grant  execute on function signature_exists(text, date, text, text) to anon, authenticated;

-- API가 새 함수를 바로 알아보도록
notify pgrst, 'reload schema';
