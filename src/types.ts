export type AppStatus = {
  status: string;
  engine: string;
  monitoring: boolean;
  stats: {
    phishDetected: number;
    phishImageDetected: number;
    emailsTrashed: number;
    lastCheck: string;
  };
};

export type AnalysisResult = {
  score: number;
  judgment: 'CLEAN' | 'SUSPICIOUS' | 'THREAT';
  reasons: string[];
};
