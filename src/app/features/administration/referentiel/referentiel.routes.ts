
import { Routes } from '@angular/router';
import { AnneeScolaireComponent } from './pages/anneescolaire/annee-scolaire/annee-scolaire.component';
import { CreateAnneeScolaireComponent } from './pages/anneescolaire/create-annee-scolaire/create-annee-scolaire.component';
import { DetailsAnneeScolaireComponent } from './pages/anneescolaire/details-annee-scolaire-component/details-annee-scolaire-component';
import { CreateEditBanqueComponent } from './pages/banque/create-edit-banque-component/create-edit-banque-component';
import { ListBanqueComponent } from './pages/banque/list-banque-component/list-banque-component';
import { BatimentComponent } from './pages/batiment/batiment.component';
import { CreationBatimentComponent } from './pages/batiment/creation-batiment/creation-batiment.component';
import { CategoryMenuComponent } from './pages/category-menu/category-menu.component';
import { CreationCategoryMenuComponent } from './pages/category-menu/creation-category-menu/creation-category-menu.component';
import { ClasseComponent } from './pages/classe/classe.component';
import { CreateClasseComponent } from './pages/classe/create-classe/create-classe.component';
import { CoefficientmatclasseComponent } from './pages/coefficientmatclasse/coefficientmatclasse/coefficientmatclasse.component';
import { CreateCoefficientmatclasseComponent } from './pages/coefficientmatclasse/create-coefficientmatclasse/create-coefficientmatclasse.component';
import { ConfigEtablissementComponent } from './pages/config-etablissement/config-etablissement.component';
import { CreateEditDecoupageScolaireComponent } from './pages/decoupage-scolaire/create-edit-decoupage-scolaire-component/create-edit-decoupage-scolaire-component';
import { DecoupageScolaireListComponent } from './pages/decoupage-scolaire/decoupage-scolaire-list-component/decoupage-scolaire-list-component';
import { CreateMatiereAvecCoefficientComponent } from './pages/matiere/create-matiere-avec-coefficient/create-matiere-avec-coefficient.component';
import { MatiereComponent } from './pages/matiere/matiere.component';
import { CreationMenuComponent } from './pages/menu/creation-menu-component/creation-menu-component';
import { MenuComponent } from './pages/menu/menu.component';
import { CreateModePaiementComponent } from './pages/modepaiement/create-mode-paiement/create-mode-paiement.component';
import { ListeModePaiementComponent } from './pages/modepaiement/liste-mode-paiement/liste-mode-paiement.component';
import { CreateNiveauEducationComponent } from './pages/niveau-education/create-niveau-education/create-niveau-education.component';
import { NiveauEducationComponent } from './pages/niveau-education/niveau-education.component';
import { CreateNiveauComponent } from './pages/niveau/create-niveau/create-niveau.component';
import { ListNiveauComponent } from './pages/niveau/list-niveau/list-niveau.component';
import { CreateEditPeriodeScolaireComponent } from './pages/periode-scolaire/create-edit-periode-scolaire-component/create-edit-periode-scolaire-component';
import { PeriodeScolaireListComponent } from './pages/periode-scolaire/periode-scolaire-list-component/periode-scolaire-list-component';
import { AjoutEditSalleComponent } from './pages/salle/ajout-edit-salle-component/ajout-edit-salle-component';
import { SallesComponent } from './pages/salle/salles/salles.component';

import { CreateEditSerieComponent } from './pages/serie/create-edit-serie-component/create-edit-serie-component';
import { ListeSerieComponent } from './pages/serie/liste-serie-component/liste-serie-component';
import { CreateTarifComponent } from './pages/tarif/create-tarif/create-tarif.component';
import { ListTarifComponent } from './pages/tarif/list-tarif/list-tarif.component';
import { CreateEditTypeDepenseComponent } from './pages/type-depense/create-edit-type-depense-component/create-edit-type-depense-component';
import { TypeDepenseComponent } from './pages/type-depense/type-depense-component/type-depense-component';
import { CreateTypeDocumentComponent } from './pages/type-document/create-type-document/create-type-document.component';
import { TypeDocumentsComponent } from './pages/type-document/type-documents/type-documents.component';
import { TypePaiementComponent } from './pages/type-paiement/type-paiement.component';
import { AddEditTypeContratComponent } from './pages/typecontrat/add-edit-type-contrat-component/add-edit-type-contrat-component';
import { TypeContratComponent } from './pages/typecontrat/type-contrat-component/type-contrat-component';
import { AddEditTypePersonnelComponent } from './pages/typepersonnel/add-edit-type-personnel-component/add-edit-type-personnel-component';
import { TypePersonnelComponent } from './pages/typepersonnel/type-personnel-component/type-personnel-component';
import { CreateTypeServiceOffertComponent } from './pages/typeservice/create-type-service-offert/create-type-service-offert.component';
import { ListTypeServiceOffertComponent } from './pages/typeservice/list-type-service-offert/list-type-service-offert.component';
import { ReferentielsComponent } from './referentiels.component';
import { DetailsMatiereNiveauComponent } from './pages/matiere/details-matiere-niveau-component/details-matiere-niveau-component';

export const REFERENTIELS_ROUTES: Routes = [
  {
    path: '',
    component: ReferentielsComponent,
    children: [

      {
        path: 'batiments',
        loadComponent: () =>
          import('./pages/batiment/batiment.component')
            .then(m => m.BatimentComponent),
        title: 'batiments — réfférentiel',
      },

      {
        path: 'batiment/create',
        component: CreationBatimentComponent
      },
      {
        path: 'batiment/edit/:id',
        component: CreationBatimentComponent
      },
      {
        path: 'annee-scolaires',
        component: AnneeScolaireComponent,
      },
      {
        path: 'annee-scolaire/create',
        component: CreateAnneeScolaireComponent,
      },
      {
        path: 'annee-scolaire/edit/:id',
        component: CreateAnneeScolaireComponent,
      },
      {
        path: 'annee-scolaire/details/:id',
        component: DetailsAnneeScolaireComponent,
      },

      {
        path: 'matieres',
        component: MatiereComponent
      },
      {
        path: 'matiere/create',
        component: CreateMatiereAvecCoefficientComponent
      },
      {
        path: 'matiere/edit/:uuid',
        component: CreateMatiereAvecCoefficientComponent
      },
      {
        path: 'matiere/details/:uuid',
        component: DetailsMatiereNiveauComponent,
      },

      {
        path: 'classes',
        component: ClasseComponent
      },
      {
        path: 'classe/create',
        component: CreateClasseComponent
      },
      {
        path: 'classe/edit/:id',
        component: CreateClasseComponent
      },
      /*
      {
        path: 'semestres',
        component: SemestreComponent
      },
      {
        path: 'semestre/create',
        component: CreateSemestreComponent
      },
      {
        path: 'semestre/edit/:id',
        component: CreateSemestreComponent
      },
      {
        path: 'sessions',
        component: ListSessionSemestreComponent
      },
      {
        path: 'session/create',
        component: CreateSessionSemestreComponent
      },
      {
        path: 'session/edit/:id',
        component: EditerSessionSemestreComponent
      },
      {
        path: 'session/details/:id',
        component: DetailsSessionSemestresComponent,
      }, */
      {
        path: 'category-menu',
        component: CategoryMenuComponent
      },
      {
        path: 'category-menu/create',
        component: CreationCategoryMenuComponent
      },
      {
        path: 'category-menu/edit/:id',
        component: CreationCategoryMenuComponent
      },
      {
        path: 'menus',
        component: MenuComponent
      },
      {
        path: 'menu/create',
        component: CreationMenuComponent
      },
      {
        path: 'menu/edit/:id',
        component: CreationMenuComponent
      },
      {
        path: 'grades',
        component: NiveauEducationComponent
      },
      {
        path: 'grade/create',
        component: CreateNiveauEducationComponent
      },
      {
        path: 'grade/edit/:id',
        component: CreateNiveauEducationComponent
      },
      {
        path: 'niveau',
        component: ListNiveauComponent
      },
      {
        path: 'niveau/create',
        component: CreateNiveauComponent
      },
      {
        path: 'niveau/edit/:id',
        component: CreateNiveauComponent
      },
      {
        path: 'type-paiements',
        component: TypePaiementComponent
      },
      {
        path: 'type-documents',
        component: TypeDocumentsComponent
      },
      {
        path: 'type-document/create',
        component: CreateTypeDocumentComponent
      },
      {
        path: 'type-document/edit/:id',
        component: CreateTypeDocumentComponent
      },

      {
        path: 'salles',
        component: SallesComponent
      },
      {
        path: 'salle/create',
        component: AjoutEditSalleComponent
      }, {
        path: 'typeservices',
        component: ListTypeServiceOffertComponent
      },
      {
        path: 'typeservice/create',
        component: CreateTypeServiceOffertComponent
      },
      {
        path: 'typeservice/edit/:id',
        component: CreateTypeServiceOffertComponent
      },
      {
        path: 'salle/edit/:id',
        component: AjoutEditSalleComponent
      },

      {
        path: 'tarifs',
        component: ListTarifComponent
      },
      {
        path: 'tarif/create',
        component: CreateTarifComponent
      },
      {
        path: 'tarif/edit/:id',
        component: CreateTarifComponent
      },
      {
        path: 'coefficients',
        component: CoefficientmatclasseComponent
      },
      {
        path: 'coefficient/create',
        component: CreateCoefficientmatclasseComponent
      },
      {
        path: 'coefficient/edit/:id',
        component: CreateCoefficientmatclasseComponent
      },
      {
        path: 'moyenpaiements',
        component: ListeModePaiementComponent
      },
      {
        path: 'moyenpaiement/create',
        component: CreateModePaiementComponent
      },
      {
        path: 'moyenpaiement/edit/:id',
        component: CreateModePaiementComponent
      },

      {
        path: 'typedepense',
        component: TypeDepenseComponent
      },
      {
        path: 'typedepense/create',
        component: CreateEditTypeDepenseComponent
      },
      {
        path: 'typedepense/edit/:id',
        component: CreateEditTypeDepenseComponent
      },
      //
      {
        path: 'series',
        component: ListeSerieComponent
      },
      {
        path: 'series/create',
        component: CreateEditSerieComponent
      },
      {
        path: 'series/edit/:id',
        component: CreateEditSerieComponent
      },
      //
      {
        path: 'type-personnels',
        component: TypePersonnelComponent
      },
      {
        path: 'type-personnel/create',
        component: AddEditTypePersonnelComponent
      },
      {
        path: 'type-personnel/edit/:uuid',
        component: AddEditTypePersonnelComponent
      },
      {
        path: 'type-contrats',
        component: TypeContratComponent
      },
      {
        path: 'type-contrat/create',
        component: AddEditTypeContratComponent
      },
      {
        path: 'type-contrat/edit/:uuid',
        component: AddEditTypeContratComponent
      },

      {
        path: 'banques',
        component: ListBanqueComponent
      },
      {
        path: 'banque/create',
        component: CreateEditBanqueComponent
      },
      {
        path: 'banque/edit/:uuid',
        component: CreateEditBanqueComponent
      },

      //
      {
        path: 'decoupages-scolaires',
        component: DecoupageScolaireListComponent
      },
      {
        path: 'decoupages-scolaires/create',
        component: CreateEditDecoupageScolaireComponent
      },
      {
        path: 'decoupages-scolaires/edit/:uuid',
        component: CreateEditDecoupageScolaireComponent
      },
      //
      {
        path: 'periodes',
        component: PeriodeScolaireListComponent
      },
      {
        path: 'periodes/create',
        component: CreateEditPeriodeScolaireComponent
      },
      {
        path: 'periodes/edit/:uuid',
        component: CreateEditPeriodeScolaireComponent
      },

      {
        path: 'appreciation-bulletins',
        loadComponent: () =>
          import('./pages/appreciation-bulletin/appreciation-bulletin-list-component/appreciation-bulletin-list-component')
            .then(m => m.AppreciationBulletinListComponent),
        title: 'appreciation-bulletin — réfférentiel',
      },

      {
        path: 'appreciation-bulletin/create',
        loadComponent: () =>
          import('./pages/appreciation-bulletin/create-edit-appreciation-bulletin-component/create-edit-appreciation-bulletin-component')
            .then(m => m.CreateEditAppreciationBulletinComponent),
        title: 'create-appreciation-bulletin — réfférentiel',
      },

      {
        path: 'appreciation-bulletin/edit/:uuid',
        loadComponent: () =>
          import('./pages/appreciation-bulletin/create-edit-appreciation-bulletin-component/create-edit-appreciation-bulletin-component')
            .then(m => m.CreateEditAppreciationBulletinComponent),
        title: 'edit-appreciation-bulletin — réfférentiel',
      },

      {
        path: 'parametrage',
        component: ConfigEtablissementComponent
      }
    ]
  }

];

