-- 0008: permite al paciente crear sus propias solicitudes (create_support_ticket es SECURITY INVOKER).
create policy tickets_insert_patient
on public.tickets for insert to authenticated
with check (patient_id = auth.uid() and created_by = auth.uid());
