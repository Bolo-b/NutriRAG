import { useEffect, useState } from 'react';
import DashboardLayout from '../../components/DashboardLayout';
import EducationalContentList from '../../components/EducationalContentList';
import { navLinksFor } from '../../utils/nav';
import { fetchApprovedContent } from '../../services/patientData';
import type { EducationalItem } from '../../types/data';

export default function PatientLibraryPage() {
  const [items, setItems] = useState<EducationalItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchApprovedContent()
      .then(setItems)
      .catch((err: unknown) => setError(err instanceof Error ? err.message : 'No pudimos cargar la biblioteca.'));
  }, []);

  return (
    <DashboardLayout links={navLinksFor('patient')}>
      <div className="flex flex-col gap-6">
        <div>
          <h1 className="text-2xl font-bold text-sage-700">Biblioteca educativa</h1>
          <p className="mt-1 text-sm text-slate-600">
            Contenido revisado por tu nutriólogo. No reemplaza las indicaciones de tu plan.
          </p>
        </div>
        {error && (
          <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </p>
        )}
        {!items && !error && <p className="text-slate-500">Cargando contenido...</p>}
        {items && (
          <EducationalContentList items={items} emptyMessage="Todavía no hay contenido aprobado para mostrar." />
        )}
      </div>
    </DashboardLayout>
  );
}
