export interface PeriodeScolaireUpdateRequest {
  cycleUuid?: string;
  decoupageScolaireUuid?: string;
  dateDebut?: Date;
  dateFin?: Date;
  etatLibelle?: string;
  actif?: number;
}