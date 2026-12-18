import { TypePeriode } from "./type-periode";

export interface DecoupageScolaireRequest {

  code?: string;

  libelle?: string;

  numero?: number;

  typePeriode?: TypePeriode;

  actif?: number;


}