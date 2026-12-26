import { Component, DestroyRef, inject, OnInit } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  FormArray,
  FormBuilder,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ToastrService } from 'ngx-toastr';

import { EvaluationEditRequest } from '../../../../../../core/models/dossiereleve/evaluation/evaluation-edit-resquest';
import { ListeEleve } from '../../../../../../core/models/dossiereleve/liste-eleve';
import { ClasseResponse } from '../../../../../../core/models/planification/cours-calendrier-response';
import { Enseignement } from '../../../../../../core/models/planification/enseignement';
import { ListeEnseignement } from '../../../../../../core/models/planification/liste-enseignement';
import { ComposanteMatiere } from '../../../../../../core/models/referentiels/matiere-niveau/composante-matiere';
import { MatiereNiveau } from '../../../../../../core/models/referentiels/matiere-niveau/matiere-niveau';
import { PeriodeScolaireList } from '../../../../../../core/models/referentiels/periode-scolaire-list-response';

import { PlanificationResourceService } from '../../../../planification/services/planification-resource.service';
import { ReferentielResourceService } from '../../../../referentiel/service/referentiel-resource.service';
import { DossierResourceService } from '../../../service/dossier-resource.service';

@Component({
  selector: 'app-edit-evaluation',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    FormsModule
  ],
  templateUrl: './edit-evaluation.component.html',
  styleUrls: ['./edit-evaluation.component.css']
})
export class EditEvaluationComponent implements OnInit {

  errorMessage?: string;

  evaluationId!: number;

  evaluationFormGroup!: FormGroup;

  evaluation: any;

  isEdit = false;

  enseignementList: ListeEnseignement[] = [];

  matiereNiveauList: MatiereNiveau[] = [];

  composanteMatiereList: ComposanteMatiere[] = [];

  periodScolaireList: PeriodeScolaireList[] = [];

  typeEvaluations: string[] = [
    'DEVOIR',
    'COMPOSITION'
  ];

  addEditEvaluation: EvaluationEditRequest = {};

  isEditMode = false;

  title = 'Modifier une évaluation';

  disableAddButton = false;

  elevesList?: ListeEleve[] = [];

  enseignement?: Enseignement = {};

  classeList: ClasseResponse[] = [];

  private readonly dossierResource = inject(DossierResourceService);
  private readonly planification = inject(PlanificationResourceService);
  private readonly referentielService = inject(ReferentielResourceService);
  private readonly _formBuilder = inject(FormBuilder);
  private readonly toastService = inject(ToastrService);
  private readonly activeRoute = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  ngOnInit(): void {

    this.evaluationId = this.activeRoute.snapshot.params['id'];

    this.initialiserFormGroup();

    this.chargerLesDonnees();

    if (this.evaluationId !== null && this.evaluationId !== undefined) {
      this.getEvaluationByID(this.evaluationId);

      this.title = 'Modifier les notes de l\'évaluation';

      this.isEdit = true;
    }
  }

  private initialiserFormGroup(): void {

    this.evaluationFormGroup = this._formBuilder.group({
      id: [''],
      titre: ['', Validators.required],
      description: [''],
      classeId: ['', Validators.required],
      enseignementId: ['', Validators.required],
      matiereNiveauUuid: ['', Validators.required],
      composanteMatiereUuid: [''],
      periodeScolaireUuid: ['', Validators.required],
      dateEvaluation: ['', Validators.required],
      evaluationType: ['', Validators.required],
      heureDebut: ['', Validators.required],
      heureFin: ['', Validators.required],
      noteEditRequestDTOList: this._formBuilder.array<FormGroup>([])
    });
  }

  private chargerLesDonnees(): void {
    this.planification.getClassesDisponiblesPourAnneeScolaire()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (data: ClasseResponse[]) => {

          this.classeList = data ?? [];

          if (this.addEditEvaluation?.classeId) {

            const classe = this.classeList.find(
              item => item.id === Number(this.addEditEvaluation.classeId)
            );

            if (classe?.cycleId) {

              this.getPeriodeScolaireByCycleId(classe.cycleId);
            }
          }
        }
      });
  }

  private getEnseignementByClass(
    classId: number
  ): void {

    this.planification
      .getAllEnseignementByclasse(classId)
      .pipe(
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        next: (
          data: ListeEnseignement[]
        ) => {

          this.enseignementList = data ?? [];

          if (
            this.addEditEvaluation?.enseignementId
          ) {

            this.evaluationFormGroup.patchValue({
              enseignementId:
                this.addEditEvaluation
                  .enseignementId
            });

            this.chargerMatiereNiveauDepuisEnseignement(
              Number(
                this.addEditEvaluation
                  .enseignementId
              ),
              true
            );
          }
        }
      });
  }

  onClasseSelected(): void {

    const classId =
      this.evaluationFormGroup
        .get('classeId')
        ?.value;

    this.enseignementList = [];

    this.matiereNiveauList = [];

    this.composanteMatiereList = [];

    this.periodScolaireList = [];

    this.evaluationFormGroup.patchValue({

      enseignementId: '',

      matiereNiveauUuid: '',

      composanteMatiereUuid: '',

      periodeScolaireUuid: ''
    });

    if (!classId) {
      return;
    }

    this.getEnseignementByClass(
      Number(classId)
    );

    const classe =
      this.classeList.find(
        item =>
          item.id === Number(classId)
      );

    if (classe?.cycleId) {

      this.getPeriodeScolaireByCycleId(
        classe.cycleId
      );
    }
  }

  onEnseignementSelected(): void {

    const enseignementId =
      this.evaluationFormGroup
        .get('enseignementId')
        ?.value;

    this.chargerMatiereNiveauDepuisEnseignement(
      enseignementId
        ? Number(enseignementId)
        : undefined
    );
  }

  private chargerMatiereNiveauDepuisEnseignement(
    enseignementId?: number,
    conserverComposante: boolean = false
  ): void {

    this.matiereNiveauList = [];

    this.composanteMatiereList = [];

    if (!enseignementId) {

      this.evaluationFormGroup.patchValue({
        matiereNiveauUuid: '',
        composanteMatiereUuid: ''
      });

      return;
    }

    const enseignement =
      this.enseignementList.find(
        item =>
          item.id === enseignementId
      );

    if (
      !enseignement ||
      !enseignement.matiereNiveauUuid
    ) {

      this.evaluationFormGroup.patchValue({
        matiereNiveauUuid: '',
        composanteMatiereUuid: ''
      });

      return;
    }

    const matiereNiveauUuid =
      enseignement.matiereNiveauUuid;

    /*
     * L'enseignement contient déjà :
     *
     * - matiereNiveauUuid
     * - matiereNiveauLibelle
     *
     * On construit donc la liste matière-niveau
     * sans nouvel appel HTTP.
     *
     * Le cast est volontaire ici car ListeEnseignement
     * et MatiereNiveau représentent deux DTO différents
     * mais nous n'utilisons ici que les propriétés
     * communes nécessaires à l'affichage/sélection.
     */
    this.matiereNiveauList = [
      {
        uuid: matiereNiveauUuid,
        matiereLibelle:
          enseignement.matiereNiveauLibelle ?? '',
        niveauLibelle: '',
        matiereId: 0,
        niveauId: 0,
        actif: enseignement.actif ?? 1
      } as MatiereNiveau
    ];

    this.evaluationFormGroup.patchValue({

      matiereNiveauUuid,

      /*
       * En création/changement d'enseignement,
       * aucune composante n'est sélectionnée.
       *
       * En édition, on conserve celle qui était
       * enregistrée dans l'évaluation.
       */
      composanteMatiereUuid:
        conserverComposante
          ? (
            this.addEditEvaluation
              ?.composanteMatiereUuid ?? ''
          )
          : ''
    });

    this.getComposanteMatiereByMatiereNiveauUuid(
      matiereNiveauUuid,
      conserverComposante
    );
  }

  private getPeriodeScolaireByCycleId(
    cycleId: number
  ): void {

    this.referentielService
      .getResourceListByElement(
        'periodes-scolaires-par-cylce',
        cycleId
      )
      .pipe(
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        next: (data: any) => {

          this.periodScolaireList =
            data ?? [];

          /*
           * En édition, on remet la période
           * enregistrée après le chargement.
           */
          if (
            this.addEditEvaluation
              ?.periodeScolaireUuid
          ) {

            this.evaluationFormGroup.patchValue({
              periodeScolaireUuid:
                this.addEditEvaluation
                  .periodeScolaireUuid
            });
          }
        },

        error: () => {

          this.periodScolaireList = [];
        }
      });
  }

  private getComposanteMatiereByMatiereNiveauUuid(
    matiereNiveauUuid: string,
    conserverComposante: boolean = false
  ): void {

    if (!matiereNiveauUuid) {

      this.composanteMatiereList = [];

      return;
    }

    this.referentielService
      .getResourceListByElementUuid(
        'composantes-matieres/matieres-niveaux',
        matiereNiveauUuid
      )
      .pipe(
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        next: (data: any) => {

          this.composanteMatiereList =
            data ?? [];

          /*
           * Une évaluation peut être directement
           * sur la matière-niveau.
           *
           * Dans ce cas :
           * composanteMatiereUuid = null/''
           *
           * Si une composante existait déjà,
           * on la restaure.
           */
          if (
            conserverComposante &&
            this.addEditEvaluation
              ?.composanteMatiereUuid
          ) {

            const composanteExiste =
              this.composanteMatiereList.some(
                item =>
                  item.uuid ===
                  this.addEditEvaluation
                    ?.composanteMatiereUuid
              );

            this.evaluationFormGroup.patchValue({
              composanteMatiereUuid:
                composanteExiste
                  ? this.addEditEvaluation
                    .composanteMatiereUuid
                  : ''
            });
          }
        },

        error: () => {

          this.composanteMatiereList = [];
        }
      });
  }

  getEnseignement(
    enseignementId?: number
  ): void {

    if (!enseignementId) {
      return;
    }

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

          this.enseignement = data;

          if (
            this.enseignement?.classe &&
            this.enseignement?.anneeScolaire
          ) {

            this.getEleveListByClassAndAnneeScolaire(
              this.enseignement.classe,
              this.enseignement.anneeScolaire
            );
          }
        }
      });
  }

  getEleveListByClassAndAnneeScolaire(
    classId: number,
    anneeId: number
  ): void {

    this.dossierResource
      .afficherListeEleveParClassEtAnneeScolaire(
        'eleve',
        classId,
        anneeId
      )
      .pipe(
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        next: (data: any[]) => {

          this.elevesList = data;
        },

        error: (error) => {

          console.error(
            'Erreur chargement élèves:',
            error
          );
        }
      });
  }

  getEleveNomCompletEleve(
    id: number
  ): string {

    const eleve =
      this.elevesList?.find(
        e => e.id === id
      );

    return eleve
      ? `${eleve.prenom} ${eleve.nom}`
      : 'Élève inconnu';
  }

  getEvaluationByID(
    evaluationId: number
  ): void {

    this.dossierResource
      .getSingleResource(
        'evaluation',
        evaluationId
      )
      .pipe(
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        next: (data: any) => {

          this.addEditEvaluation = data;

          /*
           * Informations générales de l'évaluation.
           */
          this.evaluationFormGroup.patchValue({

            id:
              data.id ?? '',

            titre:
              data.titre ?? '',

            description:
              data.description ?? '',

            classeId:
              data.classeId ?? '',

            enseignementId:
              data.enseignementId ?? '',

            matiereNiveauUuid:
              data.matiereNiveauUuid ?? '',

            composanteMatiereUuid:
              data.composanteMatiereUuid ?? '',

            periodeScolaireUuid:
              data.periodeScolaireUuid ?? '',

            dateEvaluation:
              data.dateEvaluation ?? '',

            evaluationType:
              data.evaluationType ?? '',

            heureDebut:
              data.heureDebut
                ? data.heureDebut.substring(0, 5)
                : '',

            heureFin:
              data.heureFin
                ? data.heureFin.substring(0, 5)
                : ''
          });

          /*
           * Chargement des enseignements de la classe.
           *
           * Cette opération permettra également
           * de reconstruire matiereNiveauList.
           */
          if (data.classeId) {

            this.getEnseignementByClass(
              Number(data.classeId)
            );
          }

          /*
           * Chargement de la période scolaire.
           *
           * Le chargement peut arriver avant ou après
           * celui de classeList. Les deux chemins sont
           * gérés.
           */
          const classe =
            this.classeList.find(
              item =>
                item.id ===
                Number(data.classeId)
            );

          if (classe?.cycleId) {

            this.getPeriodeScolaireByCycleId(
              classe.cycleId
            );
          }

          /*
           * Chargement de la matière-niveau et de ses
           * composantes.
           *
           * Le true signifie :
           * conserver la composante enregistrée.
           */
          if (
            data.enseignementId
          ) {

            this.getEnseignement(
              Number(
                data.enseignementId
              )
            );
          }

          /*
           * Reconstruction des notes.
           *
           * Une note non encore saisie reste NULL.
           * 0 serait une vraie note et non une absence
           * de saisie.
           */
          const notesArray =
            this._formBuilder.array<FormGroup>([]);

          data.noteEditRequestDTOList
            ?.forEach((n: any) => {

              notesArray.push(
                this._formBuilder.group({

                  id: [
                    n.id
                  ],

                  eleve: [
                    n.eleve,
                    Validators.required
                  ],

                  nomCompletEleve: [
                    n.nomCompletEleve
                  ],

                  note: [
                    n.note ?? null
                  ],

                  type: [
                    n.type
                  ],

                  dateCreation: [
                    n.dateCreation
                  ],

                  appreciation: [
                    n.appreciation ?? null
                  ]
                })
              );
            });

          this.evaluationFormGroup.setControl(
            'noteEditRequestDTOList',
            notesArray
          );
        },

        error: (error) => {

          console.error(
            'Erreur lors du chargement de l\'évaluation :',
            error
          );

          this.toastService.error(
            'Erreur',
            'Erreur lors du chargement de l\'évaluation.'
          );
        }
      });
  }

  get notes(): FormArray<FormGroup> {

    return this.evaluationFormGroup.get(
      'noteEditRequestDTOList'
    ) as FormArray<FormGroup>;
  }

  ajouterEditEvaluation(): void {

    if (this.evaluationFormGroup.invalid) {
      this.evaluationFormGroup.markAllAsTouched();
      return;
    }

    const formValue = this.evaluationFormGroup.getRawValue();

    const payload: any = {

      id: this.evaluationId,

      titre: formValue.titre,

      description: formValue.description,

      enseignementId: Number(
        formValue.enseignementId
      ),

      matiereNiveauUuid:
        formValue.matiereNiveauUuid || null,

      /*
       * Null signifie :
       * évaluation directement sur la matière-niveau.
       */
      composanteMatiereUuid:
        formValue.composanteMatiereUuid || null,

      periodeScolaireUuid:
        formValue.periodeScolaireUuid,

      dateEvaluation:
        formValue.dateEvaluation,

      evaluationType:
        formValue.evaluationType,

      heureDebut:
        formValue.heureDebut || null,

      heureFin:
        formValue.heureFin || null,

      etatId:
        this.addEditEvaluation.etatId,

      dateCreation:
        this.addEditEvaluation.dateCreation,

      noteEditRequestDTOList:
        formValue.noteEditRequestDTOList
    };

    this.dossierResource
      .editerNotesRessource(
        'evaluation',
        this.evaluationId,
        payload
      )
      .pipe(
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({

        next: (response) => {

          if (response.success) {

            this.toastService.success(
              'Succès',
              response.message ||
              'L\'évaluation a été modifiée avec succès.'
            );

            this.goBack();

            return;
          }

          this.toastService.error(
            'Erreur',
            response.message ||
            'Erreur lors de la modification de l\'évaluation.'
          );
        },

        error: (error) => {

          console.error(
            'Erreur lors de la modification :',
            error
          );

          this.toastService.error(
            'Erreur',
            error?.error?.message ||
            'Erreur lors de la modification de l\'évaluation.'
          );
        }
      });
  }

  goBack(): void {

    void this.router.navigate([
      '/admin/dossier-eleve/evaluations'
    ]);
  }
}