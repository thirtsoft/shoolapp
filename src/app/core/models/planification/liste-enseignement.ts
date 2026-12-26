
export interface ListeEnseignement {
  id?: number;
  description?: string;
  enseignant?: string;
  classId?: number;
  classe?: string;
  classeUuid: string;
  anneeScolaireId?: number;
  anneeScolaire?: string;
  anneeScolaireUuid: string;
  matiereNiveauUuid?: string;
  matiereNiveauLibelle?: string;
  dateDebut?: Date;
  actif?: number;
}