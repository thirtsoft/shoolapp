import { Component, inject, OnInit } from '@angular/core';
import { GenericTableReferentielComponent } from '../../../../../../core/generic/generic-table-referentiel/generic-table-referentiel.component';
import { PeriodeScolaireList } from '../../../../../../core/models/referentiels/periode-scolaire-list-response';
import { IFilterConfig } from '../../../../../../core/filtered-config/FiltreConfiguration';
import { ReferentielResourceService } from '../../../service/referentiel-resource.service';
import { DecoupageScolaireResponse } from '../../../../../../core/models/referentiels/decoupage-scolaire-response';

@Component({
  selector: 'app-periode-scolaire-list-component',
  standalone: true,
  imports: [GenericTableReferentielComponent],
  templateUrl: './periode-scolaire-list-component.html',
  styleUrl: './periode-scolaire-list-component.css',
})
export class PeriodeScolaireListComponent implements OnInit {

  errorMessage?: string;
  periodeScoliares: PeriodeScolaireList[] = [];
  isEdit: boolean = true;
  isLoading: boolean = false;
  filteredDataPeriodeScolaire: any;
  isLockable: boolean = true;
  isTable: boolean = true;
  deleteEndpoint = "periodeScolaire";
  columns: any[] = [];
  periodeScolaireData: any = [];
  anneeScolaireList: any[] = [];
  decoupageScolaireList: DecoupageScolaireResponse[] = [];


  currentPage = 0;
  pageSize = 10;
  totalElements = 0;
  tableSizes = [10, 20, 50, 100];
  tableFilters: IFilterConfig[] = [];
  activeFilters: any = {};
  hasActiveFilters: boolean = false;

  private readonly refentielResource = inject(ReferentielResourceService);

  ngOnInit(): void {
    this.chargerLesPeriodesScolaires();
  }

  async chargerLesPeriodesScolaires() {
    try {
      await Promise.all([
        this.getDecoupageScolaireList(),
        this.getAnneeScolaireList()
      ]);
      this.initialisationDesFiltres();
      this.chargerLesDonnees(false);
    } catch (error) {
      console.error('Erreur chargement données:', error);
    }
  }

  getAnneeScolaireList(): Promise<any[]> {
    return new Promise((resolve, reject) => {
      this.refentielResource.getResourceList('anneescolaire').subscribe({
        next: (data: any) => {
          this.anneeScolaireList = data;
          resolve(data);
        },
        error: (err) => reject(err)
      });
    });
  }

  getDecoupageScolaireList() {
    this.refentielResource.getResourceList('decoupages-scolaires').subscribe({
      next: (data: any) => {
        this.decoupageScolaireList = data;
      }
    });
  }

  initialisationDesFiltres() {
    this.tableFilters = [
      {
        key: 'decoupageScolaireUuid',
        label: 'Découpage scolaire',
        type: 'select',
        options: this.decoupageScolaireList.map(s => ({
          value: s.uuid,
          label: s.code + ' - ' + s.libelle
        }))
      },
      {
        key: 'anneeScolaireId',
        label: 'Année scolaire',
        type: 'select',
        options: this.anneeScolaireList.map(a => ({
          value: a.id,
          label: a.libelle
        }))
      },
    ];
  }

  onFilterChange(filter: IFilterConfig, value: any) {
    this.activeFilters[filter.key] = value;
    this.hasActiveFilters = Object.values(this.activeFilters).some(val =>
      val !== null && val !== undefined && val !== ''
    );
    this.currentPage = 0;
    this.chargerLesDonnees(this.hasActiveFilters);
  }

  chargerLesDonnees(useFilterApi: boolean) {
    this.isLoading = true;
    let apiCall;

    if (useFilterApi) {

      const filtreParam = this.construireParametreDeFiltre();

      apiCall = this.refentielResource.fetchFilterDataTable(
        'periodes-scolaires',
        this.currentPage,
        this.pageSize,
        filtreParam)

    } else {
      apiCall = this.refentielResource.getResourcePaged('periodes-scolaires', this.currentPage, this.pageSize);
    }
    apiCall.subscribe({
      next: (response) => {
        this.periodeScolaireData = response.data?.content || [];
        this.totalElements = response.data?.totalElements || 0;
        this.columns = [
          { key: 'decoupageLibelle', header: 'Découpage scolaire' },
          { key: 'cycleLibelle', header: 'Cycle' },
          { key: 'anneeScolaireLibelle', header: 'Année scolaire' },
          { key: 'etatLibelle', header: 'Etat' },
          { key: 'dateDebut', header: 'Date début' },
          { key: 'dateFin', header: 'Date fin' },

        ];
        this.periodeScolaireData = this.periodeScolaireData.map((item: any) => ({
          ...item,
        }));

        this.isLoading = false;
      },
      error: (error) => {
        console.error("Erreur:", error);
        this.isLoading = false;
      }
    });
  }

  construireParametreDeFiltre(): any {
    const filtreObj: any = {};
    if (this.activeFilters.semestre) {
      filtreObj.semestre = this.activeFilters.semestre;
    }
    if (this.activeFilters.anneeScolaireId) {
      filtreObj.anneeScolaireId = this.activeFilters.anneeScolaireId;
    }
    return Object.keys(filtreObj).length > 0 ? filtreObj : null;
  }

  get totalPages(): number {
    return Math.ceil(this.totalElements / this.pageSize);
  }

  changePage(pageNumber: number) {
    if (pageNumber >= 0 && pageNumber < this.totalPages) {
      this.currentPage = pageNumber;
      this.chargerLesDonnees(this.hasActiveFilters);
    }
  }

  changeSize(size: number | string) {
    const newSize = typeof size === 'string' ? parseInt(size, 10) : size;
    if (this.pageSize !== newSize) {
      this.pageSize = newSize;
      this.currentPage = 0;
      this.chargerLesDonnees(this.hasActiveFilters);
    }
  }

  resetFilters() {
    this.activeFilters = {};
    this.hasActiveFilters = false;
    this.initialisationDesFiltres();
    this.currentPage = 0;
    this.chargerLesDonnees(false);
  }

}


