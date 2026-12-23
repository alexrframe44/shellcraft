import { AlertTriangle, ShieldAlert, ShieldCheck } from 'lucide-react';
import type { DryRunResult, RiskAssessment } from '../types/shell';

interface RiskBannerProps {
  risk: RiskAssessment;
  dryRun: DryRunResult | null;
}

export function RiskBanner({ risk, dryRun }: RiskBannerProps) {
  const Icon =
    risk.level === 'safe'
      ? ShieldCheck
      : risk.level === 'modify'
        ? AlertTriangle
        : ShieldAlert;

  return (
    <>
      <section className={`risk-banner ${risk.level}`} aria-label="Command safety profile">
        <div className="risk-top">
          <span className={`risk-badge ${risk.level}`}>
            <Icon size={15} />
            {risk.label}
          </span>
        </div>
        <p className="risk-desc">{risk.reason}</p>
        {risk.warnings.map((w, i) => (
          <p className="risk-undo" key={i}>
            • {w}
          </p>
        ))}
        {risk.undoHint && (
          <p className="risk-undo">
            <strong>Safety net:</strong> {risk.undoHint}
          </p>
        )}
      </section>

      {dryRun && (
        <section className="diff-panel" aria-label="Dry-run preview">
          <div className="diff-header">
            <span>Dry-Run Preview</span>
            <span style={{ color: 'var(--risk-safe)' }}>{dryRun.changes.length} item(s)</span>
          </div>
          <div className="diff-list">
            <div className="diff-row" style={{ color: 'var(--text-secondary)', fontFamily: 'var(--font-sans)' }}>
              {dryRun.summary}
            </div>
            {dryRun.changes.map((c, idx) => (
              <div className="diff-row" key={idx}>
                <span className="diff-action">{c.action}</span>
                <div>
                  <div>{c.source}</div>
                  {c.target && (
                    <div style={{ color: 'var(--text-muted)' }}>→ {c.target}</div>
                  )}
                  {c.note && (
                    <div style={{ color: 'var(--text-muted)', fontSize: '11px' }}>{c.note}</div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </>
  );
}
