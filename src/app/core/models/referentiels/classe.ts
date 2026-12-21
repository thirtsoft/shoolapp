export interface Classe {
    id?: number;
    libelle?: string;
    niveau?: number;
    capacite?: number;
    serie?: number;
    anneeScolaire?: number;
    actif?: number;

}

export interface ListeClasse {
    id?: number;

    libelle?: string;

    niveau?: string;

    capacite?: number;

    cycleId?: number;

}


export interface ClasseListResponse {
    id?: number;

    uuid?: string;

    libelle?: string;

    capacite?: number;

    cycleId?: number;

}