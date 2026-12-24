export interface DetailsMatiereNiveau {
  uuid: string;
  matiereId: number;
  matiereCode?: string;

  matiereLibelle?: string;

  niveauId?: number;
  niveauCode?: string;

  niveauLibelle?: string;

  bareme?: number;

  actif: number;

  composanteMatiereListDTOList: ComposanteMatiereList[];

  coefficientPedagogiqueListDTOList: CoefficientPedagogiqueList[];

}

export interface ComposanteMatiereList {
  uuid: string;
  matiereNiveauUuid?: string;
  code?: string;
  libelle?: string;
  ordre?: number;

  bareme?: number;
  actif: number;

}

export interface CoefficientPedagogiqueList {
  uuid: string;
  matiereNiveauUuid?: string;
  composanteMatiereUuid?: string;
  serieDeClasseCode?: string;
  serieDeClasseLibelle?: string;
  coefficient?: number;

  actif: number;


}