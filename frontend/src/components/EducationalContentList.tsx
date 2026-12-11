import type { ReactNode } from 'react';
import type { EducationalItem } from '../types/data';
import { formatDate } from '../utils/format';

interface EducationalContentListProps {
  items: EducationalItem[];
  renderActions?: (item: EducationalItem) => ReactNode;
  emptyMessage: string;
}

const STATUS_LABELS: Record<EducationalItem['status'], string> = {
  pendiente: 'Pendiente de revisión',
  aprobado: 'Aprobado',
  rechazado: 'Rechazado',
};

export default function EducationalContentList({ items, renderActions, emptyMessage }: EducationalContentListProps) {
  if (items.length === 0) {
    return (
      <p className="rounded-2xl bg-white p-6 text-sm text-slate-500 shadow-sm ring-1 ring-sage-100">{emptyMessage}</p>
    );
  }

  return (
    <ul className="flex flex-col gap-4">
      {items.map((item) => (
        <li key={item.id} className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-sage-100">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-slate-800">{item.title}</p>
              <p className="mt-1 text-xs text-slate-500">
                {STATUS_LABELS[item.status]} · {formatDate(item.created_at)}
                {item.source_name ? ` · Fuente: ${item.source_name}` : ''}
              </p>
            </div>
            {renderActions && <div className="flex shrink-0 gap-2">{renderActions(item)}</div>}
          </div>
          <p className="mt-3 text-sm text-slate-700">{item.summary}</p>
          {item.source_url && (
            <a href={item.source_url} target="_blank" rel="noreferrer" className="mt-2 inline-block text-sm font-semibold text-sage-600">
              Ver fuente
            </a>
          )}
          {item.tags.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {item.tags.map((tag) => (
                <span key={tag} className="rounded-full bg-sage-50 px-2 py-0.5 text-xs text-sage-700">
                  {tag}
                </span>
              ))}
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}
