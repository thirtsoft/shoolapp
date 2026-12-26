import { Component, DestroyRef, inject, OnInit } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  FormArray,
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ToastrService } from 'ngx-toastr';

import { EnseigantList } from '../../../../../../core/models/enseignant/enseignant-list';
import { ClasseResponse } from '../../../../../../core/models/planification/cours-calendrier-response';
import { Enseignement } from '../../../../../../core/models/planification/enseignement';
import { MatiereNiveau } from '../../../../../../core/models/referentiels/matiere-niveau/matiere-niveau';
import { EnseignantService } from '../../../../../enseignant/service/enseignant.service';
import { ReferentielResourceService } from '../../../../referentiel/service/referentiel-resource.service';
import { PlanificationResourceService } from '../../../services/planification-resource.service';

export interface AnneeScolaireResponse {
  id: number;
  anneeScolaireUuid: string;
  libelle: string;
  etat: string;
  dateDebut: Date;
  dateFin: Date;
  anneeDebut: string;
}

@Component({
  selector: 'app-planifier-enseignement',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './planifier-enseignement.component.html',
  styleUrls: ['./planifier-enseignement.component.css']
})
export class PlanifierEnseignementComponent implements OnInit {

  errorMessage?: string;
  enseignementId?: number;
  enseignementFormGroup!: FormGroup;
  enseignement: any;
  isEdit = false;

  classeList: ClasseResponse[] = [];

  matiereNiveauList: MatiereNiveau[] = [];

  enseigantList: EnseigantList[] = [];
  anneeScolaireList: AnneeScolaireResponse[] = [];

  title = 'Planifier un enseignement';

  enseignementsItems?: FormArray;

  disableAddButton = false;

  private readonly planification =
    inject(PlanificationResourceService);

  private readonly referentielService =
    inject(ReferentielResourceService);

  private readonly enseignantService =
    inject(EnseignantService);

  private readonly _formBuilder =
    inject(FormBuilder);

  private readonly toastService =
    inject(ToastrService);

  private readonly activeRoute =
    inject(ActivatedRoute);

  private readonly router =
    inject(Router);

  private readonly destroyRef =
    inject(DestroyRef);

  constructor() {
    this.enseignementId =
      this.activeRoute.snapshot.params['id']
        ? Number(this.activeRoute.snapshot.params['id'])
        : undefined;
  }

  ngOnInit(): void {
    this.initializeForm();
    this.chargerLesDonnees();

    if (this.enseignementId) {
      this.title = 'Modifier un enseignement';
      this.isEdit = true;
      this.getEnseignement(this.enseignementId);
    }
  }

  private chargerLesDonnees(): void {

    this.planification
      .getClassesDisponiblesPourAnneeScolaire()
      .pipe(
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        next: (data: ClasseResponse[]) => {

          this.classeList = data;

          /*
           * En mode édition, l'enseignement peut être
           * chargé avant ou après les classes.
           *
           * Dès que les deux sont disponibles,
           * on recharge les matières-niveaux.
           */
          if (
            this.isEdit &&
            this.enseignementsArray.length > 0
          ) {
            this.onClasseChange(0);
          }
        },

        error: error => {
          console.error(
            'Erreur lors du chargement des classes :',
            error
          );

          this.toastService.error(
            'Erreur',
            'Impossible de charger les classes.'
          );
        }
      });

    this.referentielService
      .getResourceList('anneescolaire/response')
      .pipe(
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        next: data => {
          this.anneeScolaireList =
            data as AnneeScolaireResponse[];
        },

        error: error => {
          console.error(
            'Erreur lors du chargement des années scolaires :',
            error
          );

          this.toastService.error(
            'Erreur',
            'Impossible de charger les années scolaires.'
          );
        }
      });

    this.enseignantService
      .getAllEnseignants()
      .pipe(
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        next: data => {
          this.enseigantList = data;
        },

        error: error => {
          console.error(
            'Erreur lors du chargement des enseignants :',
            error
          );

          this.toastService.error(
            'Erreur',
            'Impossible de charger les enseignants.'
          );
        }
      });
  }

  private getEnseignement(
    enseignementId: number
  ): void {

    this.planification
      .getSingleResource(
        'planification/enseignement',
        enseignementId
      )
      .pipe(
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        next: (data: any) => {

          this.populateFormForEdit(data);

          /*
           * Le formulaire contient maintenant la classe.
           * Si les classes sont déjà disponibles,
           * on charge immédiatement les matières-niveaux.
           */
          if (this.classeList.length > 0) {
            this.onClasseChange(0);
          }
        },

        error: error => {
          console.error(
            'Erreur chargement enseignement :',
            error
          );

          this.toastService.error(
            'Erreur',
            'Erreur lors du chargement de l\'enseignement'
          );
        }
      });
  }

  private getMatiereNiveauByCycleId(
    cycleId: number
  ): void {

    this.referentielService
      .getResourceListByElement(
        'matieres-niveaux-par-cycle',
        cycleId
      )
      .pipe(
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        next: data => {

          this.matiereNiveauList =
            data as MatiereNiveau[];

        },

        error: error => {

          console.error(
            'Erreur lors du chargement des matières-niveaux :',
            error
          );

          this.matiereNiveauList = [];

          this.toastService.error(
            'Erreur',
            'Impossible de charger les matières-niveaux.'
          );
        }
      });
  }

  onClasseChange(
    index: number
  ): void {

    this.matiereNiveauList = [];

    if (
      index < 0 ||
      index >= this.enseignementsArray.length
    ) {
      return;
    }

    /*
     * IMPORTANT :
     * On ne lit plus $event.target.value.
     *
     * Avec [ngValue], Angular gère la valeur réelle
     * dans le FormControl. C'est donc le FormControl
     * qui doit être utilisé.
     */
    const classeControl =
      this.enseignementsArray
        .at(index)
        .get('classe');

    const classeId =
      classeControl?.value;

    if (
      classeId === null ||
      classeId === undefined ||
      classeId === ''
    ) {
      return;
    }

    const classe =
      this.classeList.find(
        item =>
          item.id === Number(classeId)
      );

    if (!classe) {
      return;
    }

    if (
      classe.cycleId === null ||
      classe.cycleId === undefined
    ) {
      return;
    }

    /*
     * Une seule liste MatiereNiveau pour le formulaire.
     * La liste correspond à la classe actuellement
     * sélectionnée.
     */
    this.getMatiereNiveauByCycleId(
      Number(classe.cycleId)
    );
  }

  private initializeForm(): void {

    this.enseignementFormGroup =
      this._formBuilder.group({
        enseignements:
          this._formBuilder.array([])
      });

    if (!this.enseignementId) {
      this.addEnseignementItem();
    }
  }

  private populateFormForEdit(
    enseignement: Enseignement
  ): void {

    this.enseignementsArray.clear();

    this.addEnseignementItem(
      enseignement
    );

    this.disableAddButton = true;
  }

  get enseignementsArray(): FormArray {
    return this.enseignementFormGroup.get(
      'enseignements'
    ) as FormArray;
  }

  createEnseignementItem(
    enseignement: any | null = null
  ): FormGroup {

    if (!enseignement) {

      return this._formBuilder.group({
        id: [''],

        description: [''],

        enseignant: [
          '',
          Validators.required
        ],

        classe: [
          '',
          Validators.required
        ],

        anneeScolaire: [
          '',
          Validators.required
        ],

        matiereNiveauUuid: [
          '',
          Validators.required
        ],

        dateDebut: [
          '',
          Validators.required
        ],

        dateFin: [''],

        estProfPrincipal: [
          false
        ]
      });
    }

    return this._formBuilder.group({
      id: [
        enseignement.id || ''
      ],

      description: [
        enseignement.description || ''
      ],

      enseignant: [
        enseignement.enseignant?.id ||
        enseignement.enseignant ||
        '',
        Validators.required
      ],

      classe: [
        enseignement.classe?.id ||
        enseignement.classe ||
        '',
        Validators.required
      ],

      anneeScolaire: [
        enseignement.anneeScolaire?.id ||
        enseignement.anneeScolaire ||
        '',
        Validators.required
      ],

      matiereNiveauUuid: [
        enseignement.matiereNiveauUuid ||
        '',
        Validators.required
      ],

      dateDebut: [
        enseignement.dateDebut ||
        '',
        Validators.required
      ],

      dateFin: [
        enseignement.dateFin ||
        ''
      ],

      estProfPrincipal: [
        enseignement.estProfPrincipal ||
        false
      ]
    });
  }

  onAddEnseignementItems(): void {

    if (this.isEdit) {
      this.toastService.warning(
        'Information',
        'Vous ne pouvez pas ajouter d\'enseignement en mode modification'
      );
      return;
    }

    this.addEnseignementItem();
  }

  addEnseignementItem(
    enseignement: Enseignement | null = null
  ): void {

    this.enseignementsArray.push(
      this.createEnseignementItem(
        enseignement
      )
    );

    const index =
      this.enseignementsArray.length - 1;

    /*
     * En modification, la classe existe déjà.
     * En création, elle est vide : aucun appel n'est fait.
     */
    if (
      this.enseignementsArray
        .at(index)
        .get('classe')
        ?.value
    ) {
      this.onClasseChange(index);
    }
  }

  removeEnseignementItem(
    index: number
  ): void {

    if (
      this.enseignementsArray.length > 1
    ) {
      this.enseignementsArray.removeAt(
        index
      );
    }
  }

  getEnseignementsValues(): any[] {
    return this.enseignementsArray.value;
  }

  ajouteditEnseignement(): void {

    if (
      this.enseignementFormGroup.valid
    ) {

      const enseignements =
        this.getEnseignementsValues();

      if (this.isEdit) {

        this.updateSingleEnseignement(
          enseignements[0]
        );

      } else {

        this.creerPlusieursEnseignements(
          enseignements
        );
      }

    } else {

      this.markFormGroupTouched(
        this.enseignementFormGroup
      );

      this.toastService.error(
        'Erreur',
        'Veuillez corriger les erreurs dans le formulaire'
      );
    }
  }

  creerPlusieursEnseignements(
    enseignements: any[]
  ): void {

    const payload = {
      enseignementAddEditDTOList:
        enseignements.map(
          enseignement =>
            this.formatEnseignementForAPI(
              enseignement
            )
        )
    };

    this.planification
      .ajouterUneRessource(
        'planification/enseignement',
        payload
      )
      .subscribe({
        next: data => {

          if (data.success) {

            this.toastService.success(
              'Succès',
              `${enseignements.length} enseignement(s) créé(s) avec succès !`
            );

            this.goBack();

          } else {

            this.toastService.error(
              'Erreur',
              'Erreur lors de la création : ' +
              data.message
            );
          }
        },

        error: error => {

          console.error(
            'Erreur création bulk :',
            error
          );

          this.toastService.error(
            'Erreur',
            'Erreur lors de la création des enseignements : ' +
            (
              error.error ||
              error.message ||
              ''
            )
          );
        }
      });
  }

  private formatEnseignementForAPI(
    enseignement: any
  ): any {

    return {
      id: enseignement.id
        ? Number(enseignement.id)
        : null,

      description:
        enseignement.description || '',

      enseignant:
        Number(
          enseignement.enseignant
        ),

      classe:
        Number(
          enseignement.classe
        ),

      anneeScolaire:
        Number(
          enseignement.anneeScolaire
        ),

      matiereNiveauUuid:
        enseignement.matiereNiveauUuid,

      dateDebut:
        enseignement.dateDebut,

      dateFin:
        enseignement.dateFin || null,

      actif: 1,

      estProfPrincipal:
        !!enseignement.estProfPrincipal
    };
  }

  updateSingleEnseignement(
    enseignement: any
  ): void {

    const payload =
      this.formatEnseignementForAPI(
        enseignement
      );

    if (!this.enseignementId) {
      return;
    }

    this.planification
      .editerUneRessource(
        'planification/enseignement',
        this.enseignementId,
        payload
      )
      .subscribe({
        next: data => {

          if (data.success) {

            this.toastService.success(
              'Succès',
              'L\'enseignement a été modifié avec succès !'
            );

            this.goBack();

          } else {

            this.toastService.error(
              'Erreur',
              'Erreur lors de la modification : ' +
              data.message
            );
          }
        },

        error: error => {

          console.error(
            'Erreur modification :',
            error
          );

          this.toastService.error(
            'Erreur',
            'Erreur lors de la modification : ' +
            (
              error.error ||
              error.message ||
              ''
            )
          );
        }
      });
  }

  markFormGroupTouched(
    formGroup: any | FormArray
  ): void {

    Object.keys(
      formGroup.controls
    ).forEach(key => {

      const control =
        formGroup.controls[key];

      if (
        control instanceof FormGroup ||
        control instanceof FormArray
      ) {

        this.markFormGroupTouched(
          control
        );

      } else {

        control.markAsTouched();
      }
    });
  }

  goBack(): void {

    void this.router.navigate([
      'admin/planification/enseignement'
    ]);
  }
}