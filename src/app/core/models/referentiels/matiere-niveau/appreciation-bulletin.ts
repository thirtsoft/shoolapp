import { TypeAppreciationBulletin } from "./type-appreciation-bulletin";

export interface AppreciationBulletin {
  uuid: string;
  type: TypeAppreciationBulletin;
  moyenneMin?: string;
  moyenneMax?: string;
  libelle?: string;
  actif: number;
}