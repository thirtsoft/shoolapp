import { Component, inject, OnInit } from '@angular/core';
import { IFilterConfig } from '../../../../../../core/filtered-config/FiltreConfiguration';
import { GenericTableDossierComponent } from '../../../../../../core/generic/generic-table-dossier/generic-table-dossier.component';
import { ClasseResponse } from '../../../../../../core/models/planification/cours-calendrier-response';
import { AnneeScolaire } from '../../../../../../core/models/referentiels/annee-scolaire';
import { PlanificationResourceService } from '../../../../planification/services/planification-resource.service';
import { DossierResourceService } from '../../../service/dossier-resource.service';
import { PeriodeScolaireList } from '../../../../../../core/models/referentiels/periode-scolaire-list-response';
import { ReferentielResourceService } from '../../../../referentiel/service/referentiel-resource.service';
import { BulletinPdfService } from '../service/bulletin-pdf-service';


@Component({
  selector: 'app-liste-bulletin-eleve',
  standalone: true,
  imports: [GenericTableDossierComponent],
  templateUrl: './liste-bulletin-eleve.component.html',
  styleUrls: ['./liste-bulletin-eleve.component.css']
})
export class ListeBulletinEleveComponent implements OnInit {

  errorMessage?: string;
  isEdit: boolean = false;
  isLoading: boolean = false;
  filteredBulletinData: any;
  isLockable: boolean = true;
  isTable: boolean = true;
  deleteEndpoint = "bulletin";
  columns: any = [];
  bulletinData: any = [];
  isGeneratedBulletin: boolean = true;

  readonly String = String;

  currentPage = 0;
  pageSize = 10;
  totalElements = 0;
  tableSizes = [10, 20, 50, 100];

  anneesScolairesList: any[] = [];
  periodesScolairesList: any[] = [];
  classeList: ClasseResponse[] = [];

  tableFilters: IFilterConfig[] = [];
  activeFilters: any = {};
  hasActiveFilters: boolean = false;

  private readonly dossierEleveService = inject(DossierResourceService);
  private readonly referentielResourceService = inject(ReferentielResourceService);
  private readonly planificationResource = inject(PlanificationResourceService);
  private readonly bulletinPdfService = inject(BulletinPdfService);

  ngOnInit(): void {
    this.chargerLesBulletins();
  }

  async chargerLesBulletins() {
    try {
      await Promise.all([
        this.getClasseList(),
        this.getPeriodesScolairesList(),
        this.getAnneeScolaires(),

      ]);
      this.initialisationDesFiltres();
      this.chargerLesDonnees(false);
    } catch (error) {
      console.error('Erreur chargement données:', error);
    }
  }


  getClasseList(): Promise<ClasseResponse[]> {
    return new Promise((resolve, reject) => {
      this.planificationResource.getClassesDisponiblesPourAnneeScolaire().subscribe({
        next: (data: any) => {
          this.classeList = data;
          resolve(data);
        },
        error: (err: any) => reject(err)
      });
    });
  }

  getAnneeScolaires(): Promise<AnneeScolaire[]> {
    return new Promise((resolve, reject) => {
      this.referentielResourceService.getResourceList('anneescolaire').subscribe({
        next: (data: any) => {
          this.anneesScolairesList = data;
          resolve(data);
        },
        error: (err: any) => reject(err)
      });
    });
  }

  getPeriodesScolairesList(): Promise<PeriodeScolaireList[]> {
    return new Promise((resolve, reject) => {
      this.referentielResourceService.getResourceList('periodes-scolaires').subscribe({
        next: (data: any) => {
          this.periodesScolairesList = data as PeriodeScolaireList[];
          resolve(data);
        },
        error: (err: any) => reject(err)
      });
    });
  }

  chargerLesDonnees(useFilterApi: boolean) {
    this.isLoading = true;
    let resultatAPI;

    if (useFilterApi) {

      const filtreParam = this.construireLesParametreDeFiltre();

      resultatAPI = this.dossierEleveService.fetchFilterDataTable(
        'bulletin',
        this.currentPage,
        this.pageSize,
        filtreParam)

    } else {
      resultatAPI = this.dossierEleveService.getResourcePaged('bulletin', this.currentPage, this.pageSize);
    }
    resultatAPI.subscribe({
      next: (response) => {
        this.bulletinData = response.data?.content || [];
        this.totalElements = response.data?.totalElements || 0;

        this.columns = [
          { key: 'eleve', header: 'Elève' },
          { key: 'periodeScolaire', header: 'Période scolaire' },
          { key: 'anneeScolaire', header: 'Année scolaire' },
          { key: 'moyenneGenerale', header: 'Moy. générale' },
          { key: 'rang', header: 'Rang' },
          { key: 'bulletin', header: 'Bulletin' },
          { key: 'dateGeneration', header: 'Date' },
        ];

        this.bulletinData = this.bulletinData.map((item: any) => ({
          ...item,
          bulletin: '',
        }));
        this.isLoading = false;
      },
      error: (error) => {
        console.error("Erreur:", error);
        this.isLoading = false;
      }
    });
  }

  initialisationDesFiltres() {
    this.tableFilters = [
      {
        key: 'nomPrenom',
        label: 'Nom/Prénom',
        type: 'text',
        placeholder: 'Rechercher un élève...'
      },
      {
        key: 'classe',
        label: 'Classe',
        type: 'select',
        options: this.classeList.map(c => ({
          value: c.id,
          label: c.libelle
        })),
      },
      {
        key: 'periodeScolaireUuid',
        label: 'Période scolaire',
        type: 'select',
        options: this.periodesScolairesList.map(periode => ({
          value: periode.uuid,
          label: periode.decoupageLibelle
        })),
      },


      {
        key: 'anneeScolaire',
        label: 'Année scolaire',
        type: 'select',
        options: this.anneesScolairesList.map(a => ({
          value: a.id,
          label: `${a.libelle}`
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

  construireLesParametreDeFiltre(): any {
    const filtreObj: any = {};

    if (this.activeFilters.nomPrenom) {
      filtreObj.nomPrenom = this.activeFilters.nomPrenom;
    }

    if (this.activeFilters.classe) {
      filtreObj.classe = this.activeFilters.classe;
    }

    if (this.activeFilters.periodeScolaireUuid) {
      filtreObj.periodeScolaireUuid = this.activeFilters.periodeScolaireUuid;
    }

    if (this.activeFilters?.anneeScolaire) {
      filtreObj.anneeScolaire = this.activeFilters.anneeScolaire;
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

  formatDate(dateString: string): string {
    if (!dateString) return '';
    return dateString.split('T')[0];
  }

  onBulletinClick(row: any): void {
    if (!row?.id) {
      return;
    }

    this.bulletinPdfService.generer(row.id);
  }
}
