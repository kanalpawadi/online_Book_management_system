import { config } from '../config.js';

const DAY = 86_400_000;

export function todayUTC() {
  const n = new Date();
  return Date.UTC(n.getUTCFullYear(), n.getUTCMonth(), n.getUTCDate());
}

export function todayISO() {
  return new Date(todayUTC()).toISOString().slice(0, 10);
}

/** Decorate an issue row with live overdue / fine information. */
export function withFine(issue) {
  let daysOverdue = 0;
  let daysLeft = null;
  if (issue.status === 'issued' && issue.due_date) {
    const due = Date.parse(`${issue.due_date}T00:00:00Z`);
    const diff = Math.round((todayUTC() - due) / DAY);
    daysOverdue = Math.max(0, diff);
    daysLeft = Math.max(0, -diff);
  }
  const currentFine =
    issue.status === 'issued' ? daysOverdue * config.finePerDay : Number(issue.fine_amount) || 0;

  return {
    ...issue,
    is_overdue: issue.status === 'issued' && daysOverdue > 0,
    days_overdue: daysOverdue,
    days_left: daysLeft,
    current_fine: currentFine,
    fine_outstanding: issue.fine_paid ? 0 : currentFine,
  };
}
