-- 0005: registro de comidas por texto en una sola transacción.
-- Si client_request_id ya existe para el paciente, devuelve el registro existente (idempotencia).
-- SECURITY INVOKER: las políticas RLS de food_logs y food_log_items siguen aplicando.

create function public.create_food_log(
  p_logged_at timestamptz,
  p_meal_type text,
  p_notes text,
  p_client_request_id text,
  p_items jsonb
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_log_id uuid;
  v_item jsonb;
begin
  if auth.uid() is null then
    raise exception 'Debes iniciar sesión para registrar una comida.';
  end if;

  select f.id into v_log_id
  from public.food_logs f
  where f.patient_id = auth.uid()
    and f.client_request_id = p_client_request_id;

  if found then
    return v_log_id;
  end if;

  if jsonb_typeof(p_items) <> 'array'
     or jsonb_array_length(p_items) < 1
     or jsonb_array_length(p_items) > 30 then
    raise exception 'Debes registrar entre 1 y 30 alimentos.';
  end if;

  insert into public.food_logs (patient_id, logged_at, meal_type, input_method, notes, client_request_id)
  values (auth.uid(), p_logged_at, p_meal_type, 'texto', nullif(trim(p_notes), ''), p_client_request_id)
  returning id into v_log_id;

  for v_item in select * from jsonb_array_elements(p_items) loop
    insert into public.food_log_items (food_log_id, food_name, quantity, unit, is_estimated)
    values (
      v_log_id,
      trim(v_item ->> 'food_name'),
      nullif(v_item ->> 'quantity', '')::numeric,
      nullif(trim(v_item ->> 'unit'), ''),
      false
    );
  end loop;

  return v_log_id;
end;
$$;

revoke execute on function public.create_food_log(timestamptz, text, text, text, jsonb) from anon;
