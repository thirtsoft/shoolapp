import { Component, inject, OnInit } from '@angular/core';
import { IFilterConfig } from '../../../../../../core/filtered-config/FiltreConfiguration';
import { GenericTableReferentielComponent } from '../../../../../../core/generic/generic-table-referentiel/generic-table-referentiel.component';
import { TypeAppreciationBulletin } from '../../../../../../core/models/referentiels/matiere-niveau/type-appreciation-bulletin';
import { ReferentielResourceService } from '../../../service/referentiel-resource.service';

@Component({
  selector: 'app-appreciation-bulletin-list-component',
  standalone: true,
  imports: [GenericTableReferentielComponent],
  templateUrl: './appreciation-bulletin-list-component.html',
  styleUrl: './appreciation-bulletin-list-component.css',
})
export class AppreciationBulletinListComponent implements OnInit {

  errorMessage?: string;
  isEdit: boolean = true;
  isLoading: boolean = false;
  isLockable: boolean = true;
  isTable: boolean = true;
  deleteEndpoint = "appreciation-bulletin";
  columns: any[] = [];
  appreciationBulletinData: any = [];
  typeAppreciationsBulletins: TypeAppreciationBulletin[] = [
    TypeAppreciationBulletin.MATIERE, TypeAppreciationBulletin.GENERALE
  ];

  currentPage = 0;
  pageSize = 10;
  totalElements = 0;
  tableSizes = [10, 20, 50, 100];
  tableFilters: IFilterConfig[] = [];
  activeFilters: any = {};
  hasActiveFilters: boolean = false;

  private readonly refentielResource = inject(ReferentielResourceService);

  ngOnInit(): void {
    this.chargerLesAppreciationBulletins();
  }

  chargerLesAppreciationBulletins() {
    this.initialisationDesFiltres();
    this.chargerLesDonnees(false);
  }


  initialisationDesFiltres() {
    this.tableFilters = [
      {
        key: 'libelle',
        label: 'Libellé',
        type: 'text',
        placeholder: 'Rechercher par libellé...'
      },
      {
        key: 'type',
        label: 'Type appréciation',
        type: 'select',
        options: this.typeAppreciationsBulletins.map(s => ({
          value: s,
          label: s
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
        'appreciations-bulletins',
        this.currentPage,
        this.pageSize,
        filtreParam)

    } else {
      apiCall = this.refentielResource.getResourcePaged('appreciations-bulletins', this.currentPage, this.pageSize);
    }
    apiCall.subscribe({
      next: (response) => {
        this.appreciationBulletinData = response.data?.content || [];
        this.totalElements = response.data?.totalElements || 0;
        this.columns = [
          { key: 'libelle', header: 'Libellé' },
          { key: 'type', header: 'Type' },
          { key: 'moyenneMin', header: 'Note min' },
          { key: 'moyenneMax', header: 'Note max' },
        ]
        this.appreciationBulletinData = this.appreciationBulletinData.map((item: any) => ({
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

    if (this.activeFilters.libelle) {
      filtreObj.libelle = this.activeFilters.libelle;
    }
    if (this.activeFilters.type) {
      filtreObj.type = this.activeFilters.type;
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
