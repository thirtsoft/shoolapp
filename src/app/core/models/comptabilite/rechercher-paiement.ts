
export interface RechercherPaiement {
  numeroFacture?: string | null;
  beneficiaire?: string | null;
  moyen?: string | null;
  mois?: string | number | null;
  annee?: string | number | null;
  type?: string | null;
  classe?: number;

}