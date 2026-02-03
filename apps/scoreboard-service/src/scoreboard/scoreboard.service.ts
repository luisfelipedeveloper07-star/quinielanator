import { Injectable } from '@nestjs/common';
import axios from 'axios';
import { LeaderboardRow, Match, Pick } from './types';

function outcome(s: { home: number; away: number }) {
  if (s.home === s.away) return 'D';
  return s.home > s.away ? 'H' : 'A';
}

function pointsFor(guess: { home: number; away: number }, actual: { home: number; away: number }) {
  if (guess.home === actual.home && guess.away === actual.away) return { pts: 3, kind: 'exact' as const };
  if (outcome(guess) === outcome(actual)) return { pts: 1, kind: 'outcome' as const };
  return { pts: 0, kind: 'missed' as const };
}

@Injectable()
export class ScoreboardService {
  private matchesBaseUrl = process.env.MATCHES_BASE_URL || 'http://localhost:3001';
  private picksBaseUrl = process.env.PICKS_BASE_URL || 'http://localhost:3002';

  async getWeekLeaderboard(weekId: string) {
    // 1) Fetch matches
    const matchesResp = await axios.get<Match[]>(
      `${this.matchesBaseUrl}/matches`,
      { params: { weekId } },
    );
    const matches = matchesResp.data;

    // Only final matches can be scored
    const finalMatches = new Map<string, Match>();
    for (const m of matches) {
      if (m.status === 'final' && m.score) finalMatches.set(String(m._id), m);
    }

    // 2) Fetch all picks for the week (internal endpoint)
    const picksResp = await axios.get<Pick[]>(
      `${this.picksBaseUrl}/picks/internal/weeks/${weekId}`,
    );
    const picks = picksResp.data;

    // 3) Aggregate points
    const table = new Map<string, LeaderboardRow>();

    for (const p of picks) {
      const userId = p.userId;
      if (!table.has(userId)) {
        table.set(userId, {
          userId,
          points: 0,
          breakdown: { exact: 0, outcome: 0, missed: 0, pending: 0 },
        });
      }

      const row = table.get(userId)!;
      const match = finalMatches.get(p.matchId);

      if (!match || !match.score) {
        row.breakdown.pending += 1; // match not final yet
        continue;
      }

      const scored = pointsFor(p.guess, match.score);
      row.points += scored.pts;

      if (scored.kind === 'exact') row.breakdown.exact += 1;
      else if (scored.kind === 'outcome') row.breakdown.outcome += 1;
      else row.breakdown.missed += 1;
    }

    // 4) Sort leaderboard
    const leaderboard = Array.from(table.values()).sort((a, b) => {
      if (b.points !== a.points) return b.points - a.points;
      // tie-breakers: more exact, then more outcome
      if (b.breakdown.exact !== a.breakdown.exact) return b.breakdown.exact - a.breakdown.exact;
      if (b.breakdown.outcome !== a.breakdown.outcome) return b.breakdown.outcome - a.breakdown.outcome;
      return a.userId.localeCompare(b.userId);
    });

    return {
      weekId,
      matchesCount: matches.length,
      finalMatchesCount: finalMatches.size,
      picksCount: picks.length,
      leaderboard,
    };
  }
}
