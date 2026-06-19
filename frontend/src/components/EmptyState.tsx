import type { ReactNode } from "react";

type EmptyStateProps = {
  title: string;
  description?: string;
  icon?: ReactNode;
  action?: ReactNode;
  /** Extra classes (e.g. grid column spans when placed inside a grid). */
  className?: string;
};

/**
 * Shared empty-state card: a dashed-border panel with a serif title and
 * optional description / icon / action. Replaces the ~10 hand-rolled copies
 * that previously lived across the pages so empty states stay consistent.
 */
export default function EmptyState({ title, description, icon, action, className = "" }: EmptyStateProps) {
  return (
    <div className={`rounded-2xl border border-dashed border-stone-300 bg-white p-10 text-center ${className}`}>
      {icon && <div className="mb-3 flex justify-center text-stone-400">{icon}</div>}
      <p className="font-serif text-2xl font-semibold text-stone-950">{title}</p>
      {description && <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-stone-600">{description}</p>}
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  );
}
