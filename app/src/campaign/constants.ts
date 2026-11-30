export const VOTER_STATUSES = ["simpatizante", "confirmado", "voto"] as const;
export type VoterStatus = (typeof VOTER_STATUSES)[number];

export const VOTER_STATUS_LABELS: Record<VoterStatus, string> = {
  simpatizante: "Simpatizante",
  confirmado: "Voto confirmado",
  voto: "Ya votó",
};

// Roles dentro de una campaña.
export const ROLES = ["owner", "coordinador", "digitador", "lider"] as const;
export type Role = (typeof ROLES)[number];

export const ROLE_LABELS: Record<Role, string> = {
  owner: "Dueño de la campaña",
  coordinador: "Coordinador",
  digitador: "Digitador",
  lider: "Líder",
};

export const ROLE_DESCRIPTIONS: Record<Role, string> = {
  owner: "Ve y administra todo, incluido el equipo y los datos de la campaña.",
  coordinador: "Maneja votantes, líderes y eventos. Puede agregar digitadores y líderes.",
  digitador: "Registra y actualiza votantes. No borra ni ve eventos.",
  lider: "Solo ve y registra a los votantes de su propio grupo.",
};

// Quién puede administrar líderes, eventos y equipo.
export const MANAGER_ROLES: readonly Role[] = ["owner", "coordinador"];

export const OFFICES = [
  "alcaldia",
  "concejo",
  "gobernacion",
  "asamblea",
  "congreso",
  "otro",
] as const;
export type Office = (typeof OFFICES)[number];

export const OFFICE_LABELS: Record<Office, string> = {
  alcaldia: "Alcaldía",
  concejo: "Concejo municipal",
  gobernacion: "Gobernación",
  asamblea: "Asamblea departamental",
  congreso: "Congreso",
  otro: "Otro cargo",
};

export const officeLabel = (office: string) =>
  OFFICE_LABELS[office as Office] ?? office;
export const roleLabel = (role: string) => ROLE_LABELS[role as Role] ?? role;
