import { ArrowRight, Layers } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button, Card, Eyebrow } from '../ui';

/**
 * Clean Phase 1 route shell for modules scheduled in later phases.
 */
export function PhasePlaceholderPage({
  eyebrow = 'Module Shell',
  title,
  description,
  phaseLabel,
  plannedItems = [],
  primaryAction,
}) {
  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <Eyebrow>{eyebrow}</Eyebrow>
          <h1 className="mt-2 font-serif text-3xl font-semibold text-navy">{title}</h1>
          <p className="mt-1.5 max-w-2xl text-sm text-navy/70">{description}</p>
        </div>
        {phaseLabel ? (
          <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-sand bg-white px-3.5 py-1.5 text-xs font-semibold text-bronze shadow-sm">
            <Layers className="h-3.5 w-3.5" />
            {phaseLabel}
          </span>
        ) : null}
      </div>

      <Card className="space-y-5">
        <div className="flex flex-col justify-between gap-4 border-b border-sand/70 pb-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-serif text-lg font-semibold text-navy">
              Phase 1 Routing & Layout Ready
            </h2>
            <p className="mt-0.5 text-xs text-navy/60">
              This route is wired inside its dedicated layout and role guard. Feature logic will be built in {phaseLabel || 'upcoming phases'}.
            </p>
          </div>
          {primaryAction ? (
            <Link to={primaryAction.to}>
              <Button variant="primary" size="sm">
                {primaryAction.label}
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          ) : null}
        </div>

        {plannedItems.length > 0 ? (
          <div>
            <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-navy/60">
              Planned Capabilities
            </p>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {plannedItems.map((item) => (
                <div
                  key={item}
                  className="rounded-xl border border-sand/70 bg-cream-light/70 px-4 py-3 text-xs font-medium text-navy/85"
                >
                  {item}
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </Card>
    </div>
  );
}
