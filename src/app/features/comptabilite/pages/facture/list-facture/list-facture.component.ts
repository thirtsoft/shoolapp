import { Component, inject, OnInit } from '@angular/core';
import { DataResult } from '../../../../../core/datamodel/data-model';
import { IFilterConfig } from '../../../../../core/filtered-config/FiltreConfiguration';
import { GenericTableDossierComponent } from '../../../../../core/generic/generic-table-dossier/generic-table-dossier.component';
import { ListEtatResponse } from '../../../../../core/models/base/list-etat-response';
import { RechercherFacture } from '../../../../../core/models/comptabilite/rechercher-facture';
import { ClasseResponse } from '../../../../../core/models/planification/cours-calendrier-response';
import { AnneeScolaireEncoursResponse } from '../../../../../core/models/referentiels/annee-scolaire-encours-response';
import { CommonService } from '../../../../../core/services/common.service';
import { PlanificationResourceService } from '../../../../administration/planification/services/planification-resource.service';
import { ReferentielResourceService } from '../../../../administration/referentiel/service/referentiel-resource.service';
import { ComptabiliteResourceService } from '../../../services/comptabilite-resource.service';

@Component({
  selector: 'app-list-facture',
  standalone: true,
  imports: [GenericTableDossierComponent],
  templateUrl: './list-facture.component.html',
  styleUrls: ['./list-facture.component.css']
})
export class ListFactureComponent implements OnInit {

  isEdit: boolean = false;
  isLoading: boolean = false;
  filteredFactureData: any;
  isLockable: boolean = true;
  isTable: boolean = true;
  deleteEndpoint = 'facture';
  columns: any = [];
  factureData: any = [];
  isGeneratedFacture: boolean = true;

  isView: boolean = true;
  isViewPopup: boolean = false;

  currentPage = 0;
  pageSize = 30;
  totalElements = 0;
  tableSizes = [30, 40, 50, 100];

  etatfactureOptions: ListEtatResponse[] = [];
  moisList: any[] = [];
  anneeList: any[] = [];
  anneeScolaireList: AnneeScolaireEncoursResponse[] = [];
  classeList: ClasseResponse[] = [];

  tableFilters: IFilterConfig[] = [];
  activeFilters: Partial<RechercherFacture> = {};
  hasActiveFilters: boolean = false;

  private readonly comptabiliteResource = inject(ComptabiliteResourceService);
  private readonly commonService = inject(CommonService);
  private readonly referentielService = inject(ReferentielResourceService);
  private readonly planificationService = inject(PlanificationResourceService);


  ngOnInit(): void {
    this.chargerLesFactures();
  }


  async chargerLesFactures(): Promise<void> {

    this.chargerLesDonnees(false);

    await Promise.allSettled([
      this.getClassList(),
      this.getEtatsFactureList(),
      this.getMoisList(),
      this.getAnneesScolaireList()
    ]);

    this.initialisationDesFiltres();
  }


  getEtatsFactureList(): Promise<ListEtatResponse[]> {

    return new Promise((resolve) => {

      this.commonService.getEtatsFactures().subscribe({

        next: (data) => {
          this.etatfactureOptions = data ?? [];
          resolve(this.etatfactureOptions);
        },

        error: (err) => {
          console.error(
            'Erreur chargement états facture:',
            err
          );

          this.etatfactureOptions = [];
          resolve([]);
        }

      });

    });
  }


  getMoisList(): Promise<any[]> {

    return new Promise((resolve) => {

      this.commonService.getAllMois().subscribe({

        next: (data) => {
          this.moisList = data ?? [];
          resolve(this.moisList);
        },

        error: (err) => {
          console.error(
            'Erreur chargement mois:',
            err
          );

          this.moisList = [];
          resolve([]);
        }

      });

    });
  }


  getAnneesScolaireList(): Promise<AnneeScolaireEncoursResponse[]> {

    return new Promise((resolve) => {

      this.referentielService.getResourceList('anneescolaire/response').subscribe({

        next: (data) => {

          this.anneeScolaireList = (data ?? []) as AnneeScolaireEncoursResponse[];

          resolve(this.anneeScolaireList);
        },

        error: (err) => {

          console.error(
            'Erreur chargement années scolaires:',
            err
          );

          this.anneeScolaireList = [];
          resolve([]);
        }

      });

    });
  }


  getClassList(): Promise<ClasseResponse[]> {

    return new Promise((resolve) => {

      this.planificationService.getClassesDisponiblesPourAnneeScolaire().subscribe({

        next: (data: ClasseResponse[]) => {

          this.classeList = data ?? [];

          resolve(this.classeList);
        },

        error: (err: any) => {

          console.error(
            'Erreur chargement classes:',
            err
          );

          this.classeList = [];
          resolve([]);
        }

      });

    });
  }


  initialisationDesFiltres(): void {

    this.tableFilters = [

      {
        key: 'numeroFacture',
        label: 'N° facture',
        type: 'text',
        placeholder: 'Rechercher une facture...'
      },

      {
        key: 'classe',
        label: 'Classe',
        type: 'select',
        options: this.classeList.map(e => ({
          value: e.id,
          label: e.libelle
        }))
      },

      {
        key: 'nomPrenom',
        label: 'Élève',
        type: 'text',
        placeholder: 'Nom ou prénom...'
      },

      {
        key: 'etat',
        label: 'État',
        type: 'select',
        options: this.etatfactureOptions.map(e => ({
          value: e.etatUuid,
          label: e.libelle
        }))
      },

      {
        key: 'mois',
        label: 'Mois',
        type: 'select',
        options: this.moisList.map(m => ({
          value: m.id,
          label: m.mois
        }))
      },

      {
        key: 'anneeScolaire',
        label: 'Année scolaire',
        type: 'select',
        options: this.anneeScolaireList.map(a => ({
          value: a.anneeScolaireUuid,
          label: a.libelle
        }))
      }

    ];
  }

  onFilterChange(filter: IFilterConfig, value: any): void {

    this.activeFilters[filter.key as keyof RechercherFacture] = value;

    this.hasActiveFilters =
      Object.values(this.activeFilters).some(
        value =>
          value !== null &&
          value !== undefined &&
          value !== ''
      );

    this.currentPage = 0;

    this.chargerLesDonnees(
      this.hasActiveFilters
    );
  }


  chargerLesDonnees(useFilterApi: boolean): void {

    this.isLoading = true;

    if (useFilterApi) {

      const filtreParam = this.construireLesParametresDeFiltre();

      this.comptabiliteResource.filteredFilterDataTable<any, RechercherFacture>(
        'facture', this.currentPage, this.pageSize, filtreParam
      )
        .subscribe({

          next: (response) => {
            this.traiterReponseFactures(response);
          },

          error: (error) => {

            console.error(
              'Erreur chargement factures filtrées:',
              error
            );

            this.isLoading = false;
          }

        });

    } else {

      this.comptabiliteResource.getResourcePaged<any>(
        'facture', this.currentPage, this.pageSize
      )
        .subscribe({

          next: (response) => {
            this.traiterReponseFactures(response);
          },

          error: (error) => {

            console.error(
              'Erreur chargement factures:',
              error
            );

            this.isLoading = false;
          }

        });
    }
  }


  private traiterReponseFactures(response: DataResult<any>): void {
    this.factureData = response.data?.content ?? [];
    this.totalElements = response.data?.totalElements ?? 0;
    this.columns = [
      {
        key: 'numeroFacture',
        header: 'N° facture'
      },
      {
        key: 'nomCompletEleve',
        header: 'Élève'
      },
      {
        key: 'montant',
        header: 'Montant'
      },
      {
        key: 'etat',
        header: 'État'
      },
      {
        key: 'dateFacture',
        header: 'Date'
      }
    ];

    this.isLoading = false;
  }


  construireLesParametresDeFiltre(): RechercherFacture {

    const filtre: RechercherFacture = {};

    const {
      numeroFacture,
      classe,
      nomPrenom,
      etat,
      mois,
      anneeScolaire
    } = this.activeFilters;

    if (numeroFacture?.trim()) {
      filtre.numeroFacture =
        numeroFacture.trim();
    }

    if (classe !== null && classe !== undefined) {

      filtre.classe = classe;
    }

    if (nomPrenom?.trim()) {
      filtre.nomPrenom =
        nomPrenom.trim();
    }

    if (etat) {
      filtre.etat = etat;
    }

    if (
      mois !== null &&
      mois !== undefined &&
      mois !== ''
    ) {
      filtre.mois = mois;
    }

    if (
      anneeScolaire !== null &&
      anneeScolaire !== undefined &&
      anneeScolaire !== ''
    ) {
      filtre.anneeScolaire =
        anneeScolaire;
    }

    return filtre;
  }


  get totalPages(): number {
    return Math.ceil(
      this.totalElements / this.pageSize
    );
  }


  changePage(pageNumber: number): void {

    if (
      pageNumber >= 0 &&
      pageNumber < this.totalPages
    ) {
      this.currentPage = pageNumber;

      this.chargerLesDonnees(
        this.hasActiveFilters
      );
    }
  }


  changeSize(size: number | string): void {

    const newSize =
      typeof size === 'string'
        ? parseInt(size, 10)
        : size;

    if (this.pageSize !== newSize) {

      this.pageSize = newSize;
      this.currentPage = 0;

      this.chargerLesDonnees(
        this.hasActiveFilters
      );
    }
  }


  resetFilters(): void {

    this.activeFilters = {};
    this.hasActiveFilters = false;

    this.initialisationDesFiltres();

    this.currentPage = 0;

    this.chargerLesDonnees(false);
  }

}