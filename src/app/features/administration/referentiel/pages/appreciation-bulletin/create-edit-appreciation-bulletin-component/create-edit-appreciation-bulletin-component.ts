import { Component, inject, OnInit } from '@angular/core';
import { AbstractControl, FormBuilder, FormGroup, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ToastrService } from 'ngx-toastr';

import { AppreciationBulletin } from '../../../../../../core/models/referentiels/matiere-niveau/appreciation-bulletin';
import { TypeAppreciationBulletin } from '../../../../../../core/models/referentiels/matiere-niveau/type-appreciation-bulletin';
import { ReferentielResourceService } from '../../../service/referentiel-resource.service';

@Component({
  selector: 'app-create-edit-appreciation-bulletin-component',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './create-edit-appreciation-bulletin-component.html',
  styleUrl: './create-edit-appreciation-bulletin-component.css',
})
export class CreateEditAppreciationBulletinComponent implements OnInit {

  errorMessage?: string;

  appreciationBulletinUuid = '';

  aprpeciationBulletinFormGroup!: FormGroup;

  appreciationBulletin: any;

  isEdit = false;

  typeAppreciationBulletins: TypeAppreciationBulletin[] = [
    TypeAppreciationBulletin.MATIERE,
    TypeAppreciationBulletin.GENERALE
  ];

  title = 'Ajouter une appréciation bulletin';

  private readonly referentielService = inject(ReferentielResourceService);
  private readonly _formBuilder = inject(FormBuilder);
  private readonly toastService = inject(ToastrService);
  private readonly activeRoute = inject(ActivatedRoute);
  private readonly router = inject(Router);

  constructor() {
    this.appreciationBulletinUuid =
      this.activeRoute.snapshot.params['uuid'] ?? '';
  }

  ngOnInit(): void {
    this.initializeForm(null);

    if (this.appreciationBulletinUuid) {
      this.isEdit = true;
      this.title = 'Modifier une appréciation bulletin';
      this.getAppreciationBulletin(this.appreciationBulletinUuid);
    }
  }

  getAppreciationBulletin(uuid: string): void {
    this.referentielService.recupererUneResourceUuId('appreciations-bulletins', uuid)
      .subscribe({
        next: (data) => {
          this.appreciationBulletin = data;
          this.initializeForm(this.appreciationBulletin);
        },
        error: (error) => {
          console.error(
            'Erreur lors de la récupération de l\'appréciation bulletin :',
            error
          );

          const response = error?.error;

          this.toastService.error(
            'Erreur', response?.message ??
          'Impossible de récupérer l\'appréciation bulletin.'
          );
        }
      });
  }

  initializeForm(appreciationBulletin: AppreciationBulletin | null): void {
    this.aprpeciationBulletinFormGroup = this._formBuilder.group(
      {
        libelle: [appreciationBulletin?.libelle ?? '', [Validators.required]],
        type: [appreciationBulletin?.type ?? '', [Validators.required]],
        moyenneMin: [appreciationBulletin?.moyenneMin ?? null],
        moyenneMax: [appreciationBulletin?.moyenneMax ?? null]
      },
      {
        validators: this.moyennesValidator
      }
    );

    this.aprpeciationBulletinFormGroup
      .get('typeAppreciationBulletin')?.valueChanges
      .subscribe((type) => {
        this.updateMoyenneValidators(type);
      });

    this.updateMoyenneValidators(appreciationBulletin?.type ?? '');
  }

  private updateMoyenneValidators(type: TypeAppreciationBulletin | string): void {
    const moyenneMin = this.aprpeciationBulletinFormGroup.get('moyenneMin');
    const moyenneMax = this.aprpeciationBulletinFormGroup.get('moyenneMax');
    if (!moyenneMin || !moyenneMax) {
      return;
    }

    if (type === TypeAppreciationBulletin.MATIERE) {
      moyenneMin.setValidators([Validators.required, Validators.min(0)]);
      moyenneMax.setValidators([Validators.required, Validators.min(0)]);
    } else {
      moyenneMin.setValidators([Validators.min(0)]);
      moyenneMax.setValidators([Validators.min(0)]);
    }

    moyenneMin.updateValueAndValidity();
    moyenneMax.updateValueAndValidity();

    this.aprpeciationBulletinFormGroup.updateValueAndValidity();
  }

  private moyennesValidator = (control: AbstractControl): ValidationErrors | null => {
    const type = control.get('typeAppreciationBulletin')?.value;
    const moyenneMin = control.get('moyenneMin')?.value;
    const moyenneMax = control.get('moyenneMax')?.value;

    if (type !== TypeAppreciationBulletin.MATIERE) {
      return null;
    }

    if (
      moyenneMin !== null &&
      moyenneMin !== '' &&
      moyenneMax !== null &&
      moyenneMax !== '' &&
      Number(moyenneMin) > Number(moyenneMax)
    ) {
      return {
        moyenneMinSuperieureMoyenneMax: true
      };
    }

    return null;
  };

  ajoutEditAppreciationBulletin(): void {
    if (this.aprpeciationBulletinFormGroup.invalid) {
      this.aprpeciationBulletinFormGroup.markAllAsTouched();
      return;
    }

    const payload = this.aprpeciationBulletinFormGroup.value;

    if (!this.isEdit) {

      this.referentielService
        .ajouterUneRessource('appreciations-bulletins', payload)
        .subscribe({
          next: (response) => {

            if (response.success) {
              this.toastService.success(
                'Succès', response.message ??
              'L\'appréciation bulletin a été enregistrée avec succès.'
              );

              this.goBack();
            }
          },

          error: (error) => {
            console.error(
              'Erreur lors de la création de l\'appréciation bulletin :',
              error
            );

            const response = error?.error;

            this.toastService.error(
              'Erreur', response?.message ??
            'Une erreur est survenue lors de la création de l\'appréciation bulletin.'
            );
          }
        });

    } else {

      this.referentielService
        .editerUneRessourceUuid('appreciations-bulletins', this.appreciationBulletinUuid, payload)
        .subscribe({
          next: (response) => {

            if (response.success) {
              this.toastService.success(
                'Succès', response.message ??
              'L\'appréciation bulletin a été modifiée avec succès.'
              );

              this.goBack();
            }
          },

          error: (error) => {
            console.error(
              'Erreur lors de la modification de l\'appréciation bulletin :',
              error
            );

            const response = error?.error;

            this.toastService.error(
              'Erreur', response?.message ??
            'Une erreur est survenue lors de la modification de l\'appréciation bulletin.'
            );
          }
        });
    }
  }

  isMatiere(): boolean {
    return this.aprpeciationBulletinFormGroup?.get('type')?.value === TypeAppreciationBulletin.MATIERE;
  }

  isGenerale(): boolean {
    return this.aprpeciationBulletinFormGroup?.get('type')?.value === TypeAppreciationBulletin.GENERALE;
  }

  getTypeLabel(): string {
    const type = this.aprpeciationBulletinFormGroup?.get('type')?.value;

    if (type === TypeAppreciationBulletin.MATIERE) {
      return 'Matière';
    }

    if (type === TypeAppreciationBulletin.GENERALE) {
      return 'Générale';
    }

    return '';
  }

  goBack(): void {
    void this.router.navigate(['admin/referentiel/appreciation-bulletins']);
  }
}