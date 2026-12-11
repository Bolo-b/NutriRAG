-- 0006: edición de un registro de comidas en una sola transacción.
-- SECURITY INVOKER: la política RLS de update solo permite editar registros propios.

create function public.update_food_log(
  p_log_id uuid,
  p_logged_at timestamptz,
  p_meal_type text,
  p_notes text,
  p_items jsonb
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_item jsonb;
begin
  if auth.uid() is null then
    raise exception 'Debes iniciar sesión para editar una comida.';
  end if;

  if not exists (
    select 1 from public.food_logs f
    where f.id = p_log_id and f.patient_id = auth.uid()
  ) then
    raise exception 'No se encontró el registro.';
  end if;

  if jsonb_typeof(p_items) <> 'array'
     or jsonb_array_length(p_items) < 1
     or jsonb_array_length(p_items) > 30 then
    raise exception 'Debes registrar entre 1 y 30 alimentos.';
  end if;

  update public.food_logs
  set logged_at = p_logged_at,
      meal_type = p_meal_type,
      notes = nullif(trim(p_notes), '')
  where id = p_log_id;

  delete from public.food_log_items where food_log_id = p_log_id;

  for v_item in select * from jsonb_array_elements(p_items) loop
    insert into public.food_log_items (food_log_id, food_name, quantity, unit, is_estimated)
    values (
      p_log_id,
      trim(v_item ->> 'food_name'),
      nullif(v_item ->> 'quantity', '')::numeric,
      nullif(trim(v_item ->> 'unit'), ''),
      false
    );
  end loop;

  return p_log_id;
end;
$$;

revoke execute on function public.update_food_log(uuid, timestamptz, text, text, jsonb) from anon;
