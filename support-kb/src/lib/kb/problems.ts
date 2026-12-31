// Problems hiding inside merged ticket #4471. Pages explain them; this file counts them.

import { causeOf, uniqueById, type Cause, type Report, type Tenant } from '#lib/kb/causes';

export type Problem = Cause | 'one-day' | 'timezone' | 'invite-before';

export const PROBLEMS: readonly Problem[] = ['parser', 'hint', 'one-day', 'timezone', 'invite-before'];

const MONTHS: Record<string, number> = {
  january: 1, february: 2, march: 3, april: 4, may: 5, june: 6,
  july: 7, august: 8, september: 9, october: 10, november: 11, december: 12,
};

const DATE = /(?:(?:Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)\s+)?(\d{1,2})\s+(January|February|March|April|May|June|July|August|September|October|November|December)/gi;

function datesIn(body: string): { day: number; month: number }[] {
  return [...body.matchAll(DATE)].map((m) => ({ day: Number(m[1]), month: MONTHS[m[2].toLowerCase()] }));
}

// A report's problem comes from the tenant and the channel (causes.ts), unless the body
// shows a different failure: one calendar day, two local days, or an invite before the booking.
export function problemOf(r: Pick<Report, 'channel' | 'body'>, t: Tenant | undefined): Problem | null {
  const body = r.body.toLowerCase();
  if (body.includes('lisbon') && body.includes('toronto')) return 'timezone';
  if (body.includes('arrived before i made the booking')) return 'invite-before';
  if (body.includes('one day off')) return 'one-day';
  const dates = datesIn(r.body);
  if (dates.length === 1 && body.includes('showed as monday')) return 'one-day';
  if (dates.length >= 2 && dates[0].month === dates[1].month && Math.abs(dates[0].day - dates[1].day) === 1) {
    return 'one-day';
  }
  return causeOf(r, t);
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
