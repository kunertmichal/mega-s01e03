// Problems hiding inside merged ticket #4471. Counts follow the kb export:
// causes.ts for parser/hint, desk-notes.json for the reports the desk read as a one-day move.

import { causeOf, uniqueById, type Cause, type Report, type Tenant } from '#lib/kb/causes';
import notes from '#lib/data/desk-notes.json';

export type Problem = Cause | 'one-day';

const ONE_DAY = new Set(notes.oneDayMove);

export function problemOf(r: Pick<Report, 'id' | 'channel'>, t: Tenant | undefined): Problem | null {
  // Desk notes are counted where they are filed (causes.ts / CauseTable), and also listed as one-day.
  return causeOf(r, t);
}

export function oneDayReports(reports: Report[]): Report[] {
  return uniqueById(reports).filter((r) => r.mergedInto === 4471 && ONE_DAY.has(r.id));
}

export type ProblemGroup = {
  problem: Problem;
  reports: Report[];
  tenants: number;
  firstSeen: string;
  lastSeen: string;
};

export function groupByProblem(reports: Report[], tenantOf: (r: Report) => Tenant | undefined): ProblemGroup[] {
  const byProblem = new Map<Problem, Report[]>();
  for (const r of uniqueById(reports).filter((row) => row.mergedInto === 4471)) {
    const problem = problemOf(r, tenantOf(r));
    if (!problem) continue;
    byProblem.set(problem, [...(byProblem.get(problem) ?? []), r]);
  }
  return [...byProblem.entries()]
    .map(([problem, rs]) => {
      const days = rs.map((r) => r.receivedAt.slice(0, 10)).sort();
      return {
        problem,
        reports: rs,
        tenants: new Set(rs.map((r) => r.tenant)).size,
        firstSeen: days[0],
        lastSeen: days[days.length - 1],
      };
    })
    .sort((a, b) => b.reports.length - a.reports.length);
}
