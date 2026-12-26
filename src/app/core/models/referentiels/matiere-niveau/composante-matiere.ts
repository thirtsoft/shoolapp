export interface ComposanteMatiere {
  uuid: string;
  matiereNiveauUuid: string;
  matiereNiveauCode?: string;
  matiereNiveauLibelle?: string;
  code?: string;
  libelle?: string;
  ordre?: number;
  actif: number;
}