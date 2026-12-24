export interface MatiereNiveau {
  uuid: string;
  matiereId: number;
  matiereCode?: string;

  matiereLibelle?: string;

  niveauId?: number;
  niveauCode?: string;

  niveauLibelle?: string;

  bareme?: number;

  actif: number;

}