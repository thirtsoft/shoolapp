export interface CreateMatiereNiveauRequest {
  matiereId: number;
  niveauId: number;
  bareme: number | null;
  actif: number;
  coefficients: CoefficientPedagogiqueRequest[];
  composantes: ComposanteMatiereRequest[];
}

export interface CoefficientPedagogiqueRequest {
  serieClasseId: number;
  coefficient: number;
}

export interface ComposanteMatiereRequest {
  code: string;
  libelle: string;
  bareme: number | null;
  ordre: number;
  actif: number;
  coefficients: CoefficientPedagogiqueRequest[];
}