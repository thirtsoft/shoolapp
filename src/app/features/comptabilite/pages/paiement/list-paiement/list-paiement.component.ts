import { Component, inject, OnInit } from '@angular/core';
import { DataResult } from '../../../../../core/datamodel/data-model';
import { IFilterConfig } from '../../../../../core/filtered-config/FiltreConfiguration';
import { GenericTableDossierComponent } from '../../../../../core/generic/generic-table-dossier/generic-table-dossier.component';
import { RechercherPaiement } from '../../../../../core/models/comptabilite/rechercher-paiement';
import { ClasseResponse } from '../../../../../core/models/planification/cours-calendrier-response';
import { MoyenPaiement } from '../../../../../core/models/referentiels/moyen-paiement';
import { CommonService } from '../../../../../core/services/common.service';
import { PlanificationResourceService } from '../../../../administration/planification/services/planification-resource.service';
import { ReferentielResourceService } from '../../../../administration/referentiel/service/referentiel-resource.service';
import { ComptabiliteResourceService } from '../../../services/comptabilite-resource.service';

@Component({
  selector: 'app-list-paiement',
  standalone: true,
  imports: [GenericTableDossierComponent],
  templateUrl: './list-paiement.component.html',
  styleUrls: ['./list-paiement.component.css']
})
export class ListPaiementComponent implements OnInit {

  errorMessage?: string;

  isEdit: boolean = false;
  isLoading: boolean = false;
  filteredPaiementData: any;
  isLockable: boolean = true;
  isTable: boolean = true;

  deleteEndpoint = 'paiement';

  columns: any = [];
  paiementData: any = [];

  isView: boolean = true;

  readonly String = String;

  currentPage = 0;
  pageSize = 30;
  totalElements = 0;
  tableSizes = [30, 40, 50, 100];

  anneeList: any[] = [];
  moisList: any[] = [];
  moyenPaiementList: MoyenPaiement[] = [];
  classeList: ClasseResponse[] = [];

  tableFilters: IFilterConfig[] = [];

  activeFilters: Partial<RechercherPaiement> = {};
  hasActiveFilters: boolean = false;

  typePaiement: string[] = [
    'FACTURE',
    'SALAIRE',
    'AUTRE'
  ];

  private readonly comptabiliteResource = inject(ComptabiliteResourceService);
  private readonly referentielResource = inject(ReferentielResourceService);
  private readonly commonService = inject(CommonService);
  private readonly planificationService = inject(PlanificationResourceService);


  ngOnInit(): void {
    this.chargerLesPaiements();
  }


  async chargerLesPaiements(): Promise<void> {

    this.chargerLesDonnees(false);

    await Promise.allSettled([
      this.getMoyenPaiementList(),
      this.getMoisList(),
      this.getAnneesList(),
      this.getClassList()
    ]);

    this.initialisationDesFiltres();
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


  getAnneesList(): Promise<any[]> {

    return new Promise((resolve) => {

      this.commonService.getAllAnnees().subscribe({

        next: (data) => {

          this.anneeList = data ?? [];

          resolve(this.anneeList);
        },

        error: (err) => {

          console.error(
            'Erreur chargement années:',
            err
          );

          this.anneeList = [];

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


  getMoyenPaiementList(): Promise<MoyenPaiement[]> {

    return new Promise((resolve) => {

      this.referentielResource
        .getResourceList('moyenpaiement')
        .subscribe({

          next: (data: any) => {

            this.moyenPaiementList = data ?? [];

            resolve(this.moyenPaiementList);
          },

          error: (err) => {

            console.error(
              'Erreur chargement moyens de paiement:',
              err
            );

            this.moyenPaiementList = [];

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
        placeholder: 'Rechercher un paiement...'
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
        key: 'beneficiaire',
        label: 'Bénéficiaire',
        type: 'text',
        placeholder: 'Rechercher un paiement...'
      },

      {
        key: 'moyen',
        label: 'Moyen paiement',
        type: 'select',
        options: this.moyenPaiementList.map(m => ({
          value: m.uuid,
          label: m.libelle
        }))
      },

      {
        key: 'type',
        label: 'Type',
        type: 'select',
        options: this.typePaiement.map(type => ({
          value: type,
          label: type
        }))
      },

      {
        key: 'mois',
        label: 'Mois',
        type: 'select',
        options: this.moisList.map(m => ({
          value: m.id,
          label: `${m.mois}`
        }))
      },

      {
        key: 'annee',
        label: 'Année',
        type: 'select',
        options: this.anneeList.map(a => ({
          value: a.annee,
          label: a.annee
        }))
      }

    ];
  }


  onFilterChange(filter: IFilterConfig, value: any): void {

    this.activeFilters[filter.key as keyof RechercherPaiement] = value;

    this.hasActiveFilters =
      Object.values(this.activeFilters).some(
        value =>
          value !== null &&
          value !== undefined &&
          value !== ''
      );

    this.currentPage = 0;

    this.chargerLesDonnees(this.hasActiveFilters);
  }


  chargerLesDonnees(useFilterApi: boolean): void {

    this.isLoading = true;

    if (useFilterApi) {

      const filtreParam = this.construireLesParametresDeFiltre();

      this.comptabiliteResource.filteredFilterDataTable<any, RechercherPaiement>(
        'payement', this.currentPage, this.pageSize, filtreParam
      )
        .subscribe({

          next: (response) => {
            this.traiterReponsePaiements(response);
          },

          error: (error) => {

            console.error(
              'Erreur chargement paiements filtrés:',
              error
            );

            this.isLoading = false;
          }

        });

    } else {

      this.comptabiliteResource.getResourcePaged<any>(
        'payement', this.currentPage, this.pageSize
      )
        .subscribe({

          next: (response) => {
            this.traiterReponsePaiements(response);
          },

          error: (error) => {

            console.error(
              'Erreur chargement paiements:',
              error
            );

            this.isLoading = false;
          }

        });
    }
  }


  private traiterReponsePaiements(response: DataResult<any>): void {
    this.paiementData = response.data?.content ?? [];
    this.totalElements = response.data?.totalElements ?? 0;
    this.paiementData = this.paiementData.map((item: any) => ({
      ...item,

      numeroDocument: item.typePaiement === 'SALAIRE' ? item.numeroPaie : item.facture,
      nomCompletBeneficiaire: item.typePaiement === 'SALAIRE' ? item.nomCompletPersonnel : item.nomCompletEleve,

      pay: ''
    }));

    this.columns = [

      {
        key: 'numeroDocument',
        header: 'N°'
      },

      {
        key: 'typePaiement',
        header: 'Type'
      },

      {
        key: 'nomCompletBeneficiaire',
        header: 'Bénéficiaire'
      },

      {
        key: 'moyenPaiement',
        header: 'Moyen'
      },

      {
        key: 'montant',
        header: 'Montant'
      },

      {
        key: 'pay',
        header: 'Reçu'
      },

      {
        key: 'datePaiement',
        header: 'Date'
      }

    ];

    this.isLoading = false;
  }


  construireLesParametresDeFiltre(): RechercherPaiement {

    const filtre: RechercherPaiement = {};

    const {
      numeroFacture,
      classe,
      beneficiaire,
      moyen,
      type,
      mois,
      annee
    } = this.activeFilters;

    if (numeroFacture?.trim()) {

      filtre.numeroFacture =
        numeroFacture.trim();
    }

    if (
      classe !== null &&
      classe !== undefined
    ) {

      filtre.classe = classe;
    }

    if (beneficiaire?.trim()) {

      filtre.beneficiaire =
        beneficiaire.trim();
    }

    if (moyen) {

      filtre.moyen = moyen;
    }

    if (type) {

      filtre.type = type;
    }

    if (
      mois !== null &&
      mois !== undefined &&
      mois !== ''
    ) {

      filtre.mois = mois;
    }

    if (
      annee !== null &&
      annee !== undefined &&
      annee !== ''
    ) {

      filtre.annee = annee;
    }

    return filtre;
  }


  get totalPages(): number {
    return Math.ceil(this.totalElements / this.pageSize);
  }


  changePage(pageNumber: number): void {

    if (pageNumber >= 0 && pageNumber < this.totalPages) {

      this.currentPage = pageNumber;

      this.chargerLesDonnees(this.hasActiveFilters);
    }
  }


  changeSize(size: number | string): void {

    const newSize = typeof size === 'string' ? parseInt(size, 10) : size;

    if (this.pageSize !== newSize) {

      this.pageSize = newSize;
      this.currentPage = 0;

      this.chargerLesDonnees(this.hasActiveFilters);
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