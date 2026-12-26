import { Component, DestroyRef, inject, OnInit } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';
import { Router } from '@angular/router';
import { ToastrService } from 'ngx-toastr';

import { Evaluation } from '../../../../../../core/models/dossiereleve/evaluation/evaluation';
import { ClasseResponse } from '../../../../../../core/models/planification/cours-calendrier-response';
import { ListeEnseignement } from '../../../../../../core/models/planification/liste-enseignement';
import { PeriodeScolaireList } from '../../../../../../core/models/referentiels/periode-scolaire-list-response';

import { PlanificationResourceService } from '../../../../planification/services/planification-resource.service';
import { ReferentielResourceService } from '../../../../referentiel/service/referentiel-resource.service';
import { DossierResourceService } from '../../../service/dossier-resource.service';
import { ComposanteMatiere } from '../../../../../../core/models/referentiels/matiere-niveau/composante-matiere';

@Component({
  selector: 'app-create-evaluation',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './create-evaluation.component.html',
  styleUrls: ['./create-evaluation.component.css']
})
export class CreateEvaluationComponent implements OnInit {

  errorMessage?: string;
  evaluationFormGroup!: FormGroup;

  evaluation: Evaluation | null = null;
  isEdit = false;

  enseignementList: ListeEnseignement[] = [];
  classeList: ClasseResponse[] = [];
  periodScolaireList: PeriodeScolaireList[] = [];
  composanteMatiereList: ComposanteMatiere[] = [];
  
  typeEvaluations: string[] = ['DEVOIR', 'COMPOSITION'];
  modeEvaluations: string[] = ['NORMAL', 'RATTRAPAGE'];

  addEditEvaluation: any;

  title = 'Ajouter une évaluation';

  disableAddButton = false;

  private readonly dossierResource = inject(DossierResourceService);
  private readonly planification = inject(PlanificationResourceService);
  private readonly referentielService = inject(ReferentielResourceService);
  private readonly _formBuilder = inject(FormBuilder);
  private readonly toastService = inject(ToastrService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  ngOnInit(): void {
    this.chargerLesDonnees();
    this.initializeForm(null);
  }

  private chargerLesDonnees(): void {
    this.planification
      .getClassesDisponiblesPourAnneeScolaire()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (data: ClasseResponse[]) => {
          this.classeList = data;
        },
        error: (error) => {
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
  }

  onClasseSelected(): void {
    const classeId = this.evaluationFormGroup
      .get('classeId')
      ?.value;

    if (!classeId) {
      this.enseignementList = [];
      this.periodScolaireList = [];

      this.evaluationFormGroup.patchValue({
        enseignementId: '',
        periodeScolaireUuid: ''
      });

      return;
    }

    const classe = this.classeList.find(
      item => item.id === Number(classeId)
    );

    if (!classe) {
      this.enseignementList = [];
      this.periodScolaireList = [];

      this.evaluationFormGroup.patchValue({
        enseignementId: '',
        periodeScolaireUuid: ''
      });

      return;
    }

    this.enseignementList = [];
    this.periodScolaireList = [];

    this.evaluationFormGroup.patchValue({
      enseignementId: '',
      periodeScolaireUuid: ''
    });

    this.getEnseignementByClass(classe.id);

    if (classe.cycleId) {
      this.getPeriodeScolaireByCycleId(classe.cycleId);
    }
  }

  private getEnseignementByClass(classId: number): void {
    this.planification
      .getAllEnseignementByclasse(classId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (data: ListeEnseignement[]) => {
          this.enseignementList = data;
        },
        error: (error) => {
          console.error(
            'Erreur lors du chargement des enseignements :',
            error
          );

          this.toastService.error(
            'Erreur',
            'Impossible de charger les enseignements de la classe.'
          );
        }
      });
  }

  private getPeriodeScolaireByCycleId(cycleId: number): void {
    this.referentielService
      .getResourceListByElement('periodes-scolaires-par-cylce', cycleId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (data) => {
          this.periodScolaireList = data as PeriodeScolaireList[];
        },
        error: (error) => {
          console.error(
            'Erreur lors du chargement des périodes scolaires :',
            error
          );

          this.periodScolaireList = [];

          this.toastService.error(
            'Erreur',
            'Impossible de charger les périodes scolaires.'
          );
        }
      });
  }

  private getComposanteMatiereByMatiereNiveauUuid(matiereNiveauUuid: string): void {
    this.referentielService
      .getResourceListByElementUuid('composantes-matieres/matieres-niveaux', matiereNiveauUuid)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (data) => {
          this.composanteMatiereList = data as ComposanteMatiere[];
        },
        error: (error) => {
          console.error(
            'Erreur lors du chargement des composantes matiere :',
            error
          );

          this.composanteMatiereList = [];

          this.toastService.error(
            'Erreur',
            'Impossible de charger les périodes scolaires.'
          );
        }
      });
  }


  initializeForm(evaluation: Evaluation | null): void {
    this.evaluationFormGroup = this._formBuilder.group({
      id: [evaluation?.id ?? ''],
      titre: [
        evaluation?.titre ?? '',
        Validators.required
      ],
      description: [
        evaluation?.description ?? ''
      ],
      classeId: [
        evaluation?.classeId ?? '',
        Validators.required
      ],
      enseignementId: [
        evaluation?.enseignementId ?? '',
        Validators.required
      ],
      periodeScolaireUuid: [
        evaluation?.periodeScolaireUuid ?? '',
        Validators.required
      ],
      dateEvaluation: [
        evaluation?.dateEvaluation ?? '',
        Validators.required
      ],
      evaluationType: [
        evaluation?.evaluationType ?? '',
        Validators.required
      ],
      evaluationMode: [
        evaluation?.evaluationMode ?? '',
        Validators.required
      ],
      heureDebut: [
        evaluation?.heureDebut ?? '',
        Validators.required
      ],
      heureFin: [
        evaluation?.heureFin ?? '',
        Validators.required
      ]
    });
  }

  ajouterEditEvaluation(): void {
    const payload: Evaluation = {
      id: this.evaluationFormGroup.get('id')!.value,
      titre: this.evaluationFormGroup.get('titre')!.value,
      description: this.evaluationFormGroup.get('description')!.value,
      enseignementId: this.evaluationFormGroup.get('enseignementId')!.value,
      periodeScolaireUuid: this.evaluationFormGroup.get('periodeScolaireUuid')!.value,
      dateEvaluation: this.evaluationFormGroup.get('dateEvaluation')!.value,
      evaluationType: this.evaluationFormGroup.get('evaluationType')!.value,
      evaluationMode: this.evaluationFormGroup.get('evaluationMode')!.value,
      heureDebut: this.evaluationFormGroup.get('heureDebut')!.value,
      heureFin: this.evaluationFormGroup.get('heureFin')!.value
    };

    this.dossierResource
      .ajouterUneRessource('evaluation', payload)
      .subscribe({
        next: (response) => {

          if (response.success) {
            this.toastService.success(
              'Succès',
              response.message ??
              'L\'évaluation a été enregistrée avec succès.'
            );

            this.goBack();
          }
        },
        error: (error) => {

          console.error(
            'Erreur lors de la création de l\'évaluation :',
            error
          );

          const response = error?.error;

          this.toastService.error(
            'Erreur',
            response?.message ??
            'Une erreur est survenue lors de la création de l\'évaluation.'
          );
        }
      });
  }

  goBack(): void {
    void this.router.navigate(['/admin/dossier-eleve/evaluations']);
  }
}