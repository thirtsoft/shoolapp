import { Component, OnInit, inject } from '@angular/core';
import {
  FormArray,
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ToastrService } from 'ngx-toastr';

import { Matiere } from '../../../../../../core/models/referentiels/matiere';
import { CreateMatiereNiveauRequest } from '../../../../../../core/models/referentiels/matiere-niveau/matiere-niveau-complet';
import { Niveau } from '../../../../../../core/models/referentiels/niveau';
import { Serie } from '../../../../../../core/models/referentiels/serie';

import { ReferentielResourceService } from '../../../service/referentiel-resource.service';

@Component({
  selector: 'app-create-matiere-avec-coefficient',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './create-matiere-avec-coefficient.component.html',
  styleUrls: ['./create-matiere-avec-coefficient.component.css']
})
export class CreateMatiereAvecCoefficientComponent implements OnInit {

  errorMessage?: string;

  matiereNiveauUuid: string | null = null;

  matiereNiveauForm!: FormGroup;

  niveauList: Niveau[] = [];
  matiereList: Matiere[] = [];
  serieList: Serie[] = [];

  isEdit = false;
  isSaving = false;

  title = 'Ajouter une matière au niveau';

  private readonly referentielResource = inject(ReferentielResourceService);
  private readonly formBuilder = inject(FormBuilder);
  private readonly toastService = inject(ToastrService);
  private readonly activeRoute = inject(ActivatedRoute);
  private readonly router = inject(Router);

  constructor() {
    this.matiereNiveauUuid = this.activeRoute.snapshot.params['uuid'] ?? null;
  }

  ngOnInit(): void {
    this.initializeForm();

    this.loadNiveaux();
    this.loadMatieres();
    this.loadSeries();

    if (this.matiereNiveauUuid) {
      this.isEdit = true;
      this.title = 'Modifier la matière du niveau';

      this.loadMatiereNiveau(this.matiereNiveauUuid);
    }
  }

  // =========================================================
  // CHARGEMENT
  // =========================================================

  private loadNiveaux(): void {
    this.referentielResource
      .getResourceList('niveau')
      .subscribe({
        next: (data: any[]) => {
          this.niveauList = data ?? [];
          this.refreshCoefficientValidators();
        },
        error: () => {
          this.toastService.error(
            'Erreur',
            'Impossible de charger les niveaux.'
          );
        }
      });
  }

  private loadMatieres(): void {
    this.referentielResource
      .getResourceList('matiere')
      .subscribe({
        next: (data: any[]) => {
          this.matiereList = data ?? [];
        },
        error: () => {
          this.toastService.error(
            'Erreur',
            'Impossible de charger les matières.'
          );
        }
      });
  }

  private loadSeries(): void {
    this.referentielResource
      .getResourceList('serie')
      .subscribe({
        next: (data: any[]) => {
          this.serieList = data ?? [];
        },
        error: () => {
          this.toastService.error(
            'Erreur',
            'Impossible de charger les séries.'
          );
        }
      });
  }

  private loadMatiereNiveau(uuid: string): void {
    /*
     * Le chargement de l'édition reste branché sur ton endpoint
     * de lecture du MatiereNiveau complet lorsqu'il est disponible.
     *
     * On ne crée pas ici une nouvelle méthode de service sans
     * avoir validé son existence côté backend.
     */

    /*
    this.referentielService
      .getMatiereNiveauComplet(uuid)
      .subscribe({
        next: (data: any) => {
          this.populateForm(data);
        },
        error: (error) => {
          this.toastService.error(
            'Erreur',
            error?.error?.message ??
            'Impossible de récupérer la matière du niveau.'
          );
        }
      });
    */
  }

  // =========================================================
  // FORMULAIRE
  // =========================================================

  private initializeForm(): void {
    this.matiereNiveauForm = this.formBuilder.group({
      matiereId: [
        null,
        Validators.required
      ],

      niveauId: [
        null,
        Validators.required
      ],

      bareme: [
        null,
        Validators.min(0)
      ],

      actif: [
        true
      ],

      coefficients: this.formBuilder.array<FormGroup>([]),

      composantes: this.formBuilder.array<FormGroup>([])
    });

    this.matiereNiveauForm
      .get('niveauId')
      ?.valueChanges
      .subscribe(() => {
        this.refreshCoefficientValidators();
      });

    this.matiereNiveauForm
      .get('matiereId')
      ?.valueChanges
      .subscribe(() => {
        this.refreshCoefficientValidators();
      });
  }

  private populateForm(data: any): void {
    this.matiereNiveauForm.patchValue({
      matiereId: data.matiereId,
      niveauId: data.niveauId,
      bareme: data.bareme ?? null,
      actif: data.actif ?? true
    });

    this.coefficients.clear();
    this.composantes.clear();

    if (data.composantes?.length) {
      data.composantes.forEach((composante: any) => {
        this.composantes.push(
          this.createComposanteFormGroup(composante)
        );
      });
    } else if (data.coefficients?.length) {
      data.coefficients.forEach((coefficient: any) => {
        this.coefficients.push(
          this.createCoefficientFormGroup(coefficient)
        );
      });
    }

    this.refreshCoefficientValidators();
  }

  // =========================================================
  // GETTERS
  // =========================================================

  get coefficients(): FormArray<FormGroup> {
    return this.matiereNiveauForm.get(
      'coefficients'
    ) as FormArray<FormGroup>;
  }

  get composantes(): FormArray<FormGroup> {
    return this.matiereNiveauForm.get(
      'composantes'
    ) as FormArray<FormGroup>;
  }

  get selectedNiveau(): Niveau | undefined {
    const niveauId =
      this.matiereNiveauForm.get('niveauId')?.value;

    return this.niveauList.find(
      niveau => Number(niveau.id) === Number(niveauId)
    );
  }

  get cycleCode(): string {
    return this.selectedNiveau?.codeCycle?.toUpperCase() ?? '';
  }

  get isElementaire(): boolean {
    return (
      this.cycleCode === 'PRIMAIRE' ||
      this.cycleCode === 'ELEMENTAIRE'
    );
  }

  get isCollegeLycee(): boolean {
    return (
      this.cycleCode === 'COLLEGE' ||
      this.cycleCode === 'LYCEE'
    );
  }

  get hasComposantes(): boolean {
    return this.composantes.length > 0;
  }

  get hasCoefficientsMatiere(): boolean {
    return this.coefficients.length > 0;
  }

  // =========================================================
  // COMPOSANTES
  // =========================================================

  addComposante(): void {
    this.composantes.push(
      this.createComposanteFormGroup()
    );

    /*
     * Dès qu'une composante existe, on ne garde pas
     * les coefficients configurés au niveau matière.
     */
    this.coefficients.clear();

    this.refreshCoefficientValidators();
  }

  removeComposante(index: number): void {
    this.composantes.removeAt(index);

    this.refreshCoefficientValidators();
  }

  private createComposanteFormGroup(data?: any): FormGroup {
    const coefficients =
      this.formBuilder.array<FormGroup>([]);

    if (data?.coefficients?.length) {
      data.coefficients.forEach((coefficient: any) => {
        coefficients.push(
          this.createCoefficientFormGroup(coefficient)
        );
      });
    }

    return this.formBuilder.group({
      code: [
        data?.code ?? '',
        Validators.required
      ],

      libelle: [
        data?.libelle ?? '',
        Validators.required
      ],

      bareme: [
        data?.bareme ?? null,
        Validators.min(0)
      ],

      ordre: [
        data?.ordre ?? 1,
        [
          Validators.required,
          Validators.min(1)
        ]
      ],

      actif: [
        data?.actif ?? true
      ],

      coefficients
    });
  }

  getComposanteCoefficients(
    composanteIndex: number
  ): FormArray<FormGroup> {

    return this.composantes
      .at(composanteIndex)
      .get('coefficients') as FormArray<FormGroup>;
  }

  addComposanteCoefficient(
    composanteIndex: number
  ): void {

    if (!this.isCollegeLycee) {
      return;
    }

    this.getComposanteCoefficients(
      composanteIndex
    ).push(
      this.createCoefficientFormGroup()
    );

    this.refreshCoefficientValidators();
  }

  removeComposanteCoefficient(
    composanteIndex: number,
    coefficientIndex: number
  ): void {

    this.getComposanteCoefficients(
      composanteIndex
    ).removeAt(coefficientIndex);

    this.refreshCoefficientValidators();
  }

  // =========================================================
  // COEFFICIENTS MATIERE
  // =========================================================

  addCoefficientMatiere(): void {

    if (!this.isCollegeLycee) {
      return;
    }

    if (this.hasComposantes) {
      this.toastService.warning(
        'Configuration',
        'Les coefficients sont configurés au niveau des composantes.'
      );

      return;
    }

    this.coefficients.push(
      this.createCoefficientFormGroup()
    );

    this.refreshCoefficientValidators();
  }

  removeCoefficientMatiere(index: number): void {
    this.coefficients.removeAt(index);

    this.refreshCoefficientValidators();
  }

  private createCoefficientFormGroup(
    data?: any
  ): FormGroup {

    return this.formBuilder.group({
      serieClasseId: [
        data?.serieClasseId ??
        data?.serie ??
        null
      ],

      coefficient: [
        data?.coefficient ?? null,
        Validators.min(0.01)
      ]
    });
  }

  // =========================================================
  // VALIDATION
  // =========================================================

  private refreshCoefficientValidators(): void {

    if (!this.matiereNiveauForm) {
      return;
    }

    const coefficientControls =
      this.getAllCoefficientGroups();

    if (this.isElementaire) {

      coefficientControls.forEach(group => {

        group.get('serieClasseId')
          ?.clearValidators();

        group.get('coefficient')
          ?.clearValidators();

        group.get('serieClasseId')
          ?.updateValueAndValidity({
            emitEvent: false
          });

        group.get('coefficient')
          ?.updateValueAndValidity({
            emitEvent: false
          });
      });

      return;
    }

    coefficientControls.forEach(group => {

      group.get('serieClasseId')
        ?.setValidators([
          Validators.required
        ]);

      group.get('coefficient')
        ?.setValidators([
          Validators.required,
          Validators.min(0.01)
        ]);

      group.get('serieClasseId')
        ?.updateValueAndValidity({
          emitEvent: false
        });

      group.get('coefficient')
        ?.updateValueAndValidity({
          emitEvent: false
        });
    });
  }

  private getAllCoefficientGroups(): FormGroup[] {

    const result: FormGroup[] = [];

    this.coefficients.controls.forEach(control => {
      result.push(control);
    });

    this.composantes.controls.forEach(composante => {

      const coefficientArray =
        composante.get('coefficients') as FormArray<FormGroup>;

      coefficientArray.controls.forEach(control => {
        result.push(control);
      });
    });

    return result;
  }

  private validateBusinessRules(): string | null {

    /*
     * Élémentaire :
     * aucun coefficient demandé.
     */
    if (this.isElementaire) {
      return null;
    }

    /*
     * Collège / lycée sans composante :
     * coefficient matière obligatoire.
     */
    if (!this.hasComposantes) {

      if (!this.hasCoefficientsMatiere) {
        return 'Un coefficient est obligatoire pour cette matière au collège et au lycée.';
      }

      return this.validateCoefficientList(
        this.coefficients
      );
    }

    /*
     * Avec composantes :
     * coefficient soit au niveau matière,
     * soit au niveau composante.
     */
    if (this.hasCoefficientsMatiere) {

      for (let i = 0; i < this.composantes.length; i++) {

        const composante =
          this.composantes.at(i) as FormGroup;

        const coefficients =
          composante.get('coefficients') as FormArray<FormGroup>;

        if (coefficients.length > 0) {
          return 'Les coefficients doivent être définis soit au niveau de la matière, soit au niveau des composantes, pas aux deux niveaux.';
        }
      }

      return this.validateCoefficientList(
        this.coefficients
      );
    }

    /*
     * Configuration au niveau composante.
     */
    let hasComponentCoefficient = false;

    for (let i = 0; i < this.composantes.length; i++) {

      const composante =
        this.composantes.at(i) as FormGroup;

      const coefficients =
        composante.get('coefficients') as FormArray<FormGroup>;

      if (coefficients.length > 0) {

        hasComponentCoefficient = true;

        const error =
          this.validateCoefficientList(
            coefficients
          );

        if (error) {
          return `Composante ${i + 1} : ${error}`;
        }
      }
    }

    /*
     * Avec composantes, aucun coefficient n'est
     * obligatoirement demandé.
     */
    if (!hasComponentCoefficient) {
      return null;
    }

    return null;
  }

  private validateCoefficientList(
    coefficients: FormArray<FormGroup>
  ): string | null {

    const series = new Set<number>();

    for (let i = 0; i < coefficients.length; i++) {

      const group = coefficients.at(i);

      const serieId =
        group.get('serieClasseId')?.value;

      const coefficient =
        group.get('coefficient')?.value;

      if (!serieId) {
        return 'La série est obligatoire pour chaque coefficient.';
      }

      if (
        coefficient === null ||
        coefficient === undefined ||
        Number(coefficient) <= 0
      ) {
        return 'Le coefficient doit être supérieur à zéro.';
      }

      const serie = Number(serieId);

      if (series.has(serie)) {
        return 'Une même série ne peut pas être définie plusieurs fois dans la même configuration.';
      }

      series.add(serie);
    }

    return null;
  }

  // =========================================================
  // SUBMIT
  // =========================================================

  submit(): void {

    this.errorMessage = undefined;

    this.refreshCoefficientValidators();

    const businessError =
      this.validateBusinessRules();

    if (businessError) {

      this.errorMessage = businessError;

      this.toastService.warning(
        'Vérification',
        businessError
      );

      return;
    }

    if (this.matiereNiveauForm.invalid) {

      this.matiereNiveauForm.markAllAsTouched();

      this.toastService.warning(
        'Vérification',
        'Veuillez corriger les champs obligatoires.'
      );

      return;
    }

    const payload = this.buildPayload();

    this.isSaving = true;

    if (
      this.isEdit &&
      this.matiereNiveauUuid
    ) {

      this.referentielResource
        .updateUneRessourceByUuid(
          'matieres-niveaux/complet',
          this.matiereNiveauUuid,
          payload
        )
        .subscribe({
          next: response => {

            this.isSaving = false;

            if (response.success) {

              this.toastService.success(
                'Succès',
                'La matière du niveau a été modifiée avec succès.'
              );

              this.goBack();

            } else {

              this.toastService.error(
                'Erreur',
                response.message ??
                'Erreur lors de la modification.'
              );
            }
          },

          error: error => {

            this.isSaving = false;

            this.handleError(
              error,
              'Erreur lors de la modification.'
            );
          }
        });

      return;
    }

    this.referentielResource
      .createUneRessource(
        'matieres-niveaux/complet',
        payload
      )
      .subscribe({
        next: response => {

          this.isSaving = false;

          if (response.success) {

            this.toastService.success(
              'Succès',
              'La matière a été associée au niveau avec succès.'
            );

            this.goBack();

          } else {

            this.toastService.error(
              'Erreur',
              response.message ??
              'Erreur lors de la création.'
            );
          }
        },

        error: error => {

          this.isSaving = false;

          this.handleError(
            error,
            'Erreur lors de la création.'
          );
        }
      });
  }

  // =========================================================
  // PAYLOAD
  // =========================================================

  private buildPayload(): CreateMatiereNiveauRequest {

    const raw =
      this.matiereNiveauForm.getRawValue();

    return {
      /*
       * Toujours envoyés en création ET modification.
       */
      matiereId: Number(raw.matiereId),

      niveauId: Number(raw.niveauId),

      bareme:
        raw.bareme === null ||
          raw.bareme === ''
          ? null
          : Number(raw.bareme),

      actif: Number(raw.actif),

      /*
       * Élémentaire :
       * aucun coefficient.
       */
      coefficients: this.isElementaire
        ? []
        : raw.coefficients.map(
          (coefficient: any) => ({
            serieClasseId:
              Number(coefficient.serieClasseId),

            coefficient:
              Number(coefficient.coefficient)
          })
        ),

      composantes:
        raw.composantes.map(
          (composante: any) => ({

            code:
              composante.code.trim(),

            libelle:
              composante.libelle.trim(),

            bareme:
              composante.bareme === null ||
                composante.bareme === ''
                ? null
                : Number(composante.bareme),

            ordre:
              Number(composante.ordre),

            actif:
              Boolean(composante.actif),

            coefficients:
              this.isElementaire
                ? []
                : composante.coefficients.map(
                  (coefficient: any) => ({
                    serieClasseId:
                      Number(coefficient.serieClasseId),

                    coefficient:
                      Number(coefficient.coefficient)
                  })
                )
          })
        )
    };
  }

  // =========================================================
  // ERREURS / NAVIGATION
  // =========================================================

  private handleError(
    error: any,
    defaultMessage: string
  ): void {

    const message =
      error?.error?.message ??
      error?.message ??
      defaultMessage;

    this.errorMessage = message;

    this.toastService.error(
      'Erreur',
      message
    );
  }

  goBack(): void {
    this.router.navigate([
      'admin/referentiel/matieres'
    ]);
  }
}