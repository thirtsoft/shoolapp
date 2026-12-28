export interface Cycle {
  id?: number;

  libelle?: string;

}

export interface CycleResponse {
  uuid?: string;
  code?: string;
  libelle?: string;
  actif?: number;
}