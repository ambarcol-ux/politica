import type { ReactNode } from "react";
import { officeLabel } from "./constants";

type Brand = {
  candidateName: string;
  office: string;
  municipality: string | null;
  slogan: string | null;
};

// Marco común de las páginas públicas: pensado para celular.
export function PublicShell({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto flex min-h-[80vh] max-w-md flex-col justify-center gap-6 px-4 py-10">
      {children}
    </div>
  );
}

export function CampaignBrandHeader({ campaign }: { campaign: Brand }) {
  return (
    <div className="text-center">
      <p className="text-primary text-sm font-semibold">{campaign.candidateName}</p>
      <p className="text-muted-foreground text-xs">
        {officeLabel(campaign.office)}
        {campaign.municipality && ` · ${campaign.municipality}`}
      </p>
      {campaign.slogan && (
        <p className="text-muted-foreground mt-1 text-xs italic">“{campaign.slogan}”</p>
      )}
    </div>
  );
}

// Autorización de tratamiento de datos personales (Ley 1581 de 2012).
export function ConsentCheckbox({ candidateName }: { candidateName: string }) {
  return (
    <label className="flex items-start gap-3 text-xs leading-relaxed">
      <input type="checkbox" name="consent" required className="mt-0.5 size-4 shrink-0" />
      <span>
        Autorizo a la campaña de <b>{candidateName}</b> a tratar mis datos
        personales (nombre, cédula, teléfono, barrio o vereda y puesto de
        votación) para organizar la campaña y contactarme, conforme a la Ley
        1581 de 2012. Puedo consultar, corregir o pedir que borren mis datos.
      </span>
    </label>
  );
}

export function SuccessCard({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="border-border bg-card rounded-xl border p-6 text-center">
      <div className="mx-auto mb-3 flex size-16 items-center justify-center rounded-full bg-green-600 text-3xl text-white">
        ✓
      </div>
      <p className="text-xl font-semibold">{title}</p>
      {children}
    </div>
  );
}

export function ErrorBox({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-md bg-red-50 p-3 text-center text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300">
      {children}
    </p>
  );
}
