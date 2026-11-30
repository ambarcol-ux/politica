export const VOTER_STATUSES = ["simpatizante", "confirmado", "voto"] as const;
export type VoterStatus = (typeof VOTER_STATUSES)[number];

export const VOTER_STATUS_LABELS: Record<VoterStatus, string> = {
  simpatizante: "Simpatizante",
  confirmado: "Voto confirmado",
  voto: "Ya votó",
};
