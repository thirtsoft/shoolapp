
export interface Evaluation {
  id?: number;

  titre?: string;

  description?: string;

  dateEvaluation?: Date;

  dateRemise?: Date;

  enseignementId?: number;

  classeId?: number;

  evaluationType?: string;

  evaluationMode?: string;

  etatId?: number;

  periodeScolaireUuid?: string;

  matiereNiveauUuid?: string;

  composanteMatiereUuid?: string;

  heureDebut?: string;

  heureFin?: string;


  actif?: number;


}