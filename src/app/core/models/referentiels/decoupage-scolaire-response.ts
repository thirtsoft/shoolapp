import { TypePeriode } from "./type-periode";

export interface DecoupageScolaireResponse {
  uuid?: string;

  code?: string;

  libelle?: string;

  numero?: number;

  typePeriode?: TypePeriode;

  actif?: number;

}