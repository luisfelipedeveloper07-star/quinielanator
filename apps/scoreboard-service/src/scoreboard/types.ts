export type Match = {
    _id: string;
    weekId: string;
    homeTeam: string;
    awayTeam: string;
    kickoff: string;
    status: 'scheduled' | 'final';
    score?: { home: number; away: number } | null;
  };
  
  export type Pick = {
    _id: string;
    weekId: string;
    matchId: string;
    userId: string;
    guess: { home: number; away: number };
  };
  
  export type LeaderboardRow = {
    userId: string;
    points: number;
    breakdown: {
      exact: number;
      outcome: number;
      missed: number;
      pending: number;
    };
  };
  