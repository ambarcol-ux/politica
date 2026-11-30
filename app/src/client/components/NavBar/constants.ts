import { routes } from "wasp/client/router";
import type { NavigationItem } from "./NavBar";

export const marketingNavigationItems: NavigationItem[] = [
  { name: "Funciones", to: "/#features" },
  { name: "Planes", to: routes.PricingPageRoute.to },
] as const;

// Menú dentro de la aplicación. Las secciones de la campaña (Resumen, Votantes,
// Líderes, Eventos) van como pestañas en CampaignLayout, así que aquí no se repiten.
export const demoNavigationitems: NavigationItem[] = [];
