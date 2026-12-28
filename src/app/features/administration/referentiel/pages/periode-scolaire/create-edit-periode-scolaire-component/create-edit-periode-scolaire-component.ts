import { DatePipe } from '@angular/common';
import { Component, inject, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { DecoupageScolaireResponse } from '../../../../../../core/models/referentiels/decoupage-scolaire-response';
import { ReferentielResourceService } from '../../../service/referentiel-resource.service';
import { ToastrService } from 'ngx-toastr';
import { ActivatedRoute, Router } from '@angular/router';
import { PeriodeScolaireRequest } from '../../../../../../core/models/referentiels/periode-scolaire-request';
import { CycleResponse } from '../../../../../../core/models/referentiels/cycle';

@Component({
  selector: 'app-create-edit-periode-scolaire-component',
  standalone: true,
  imports: [ReactiveFormsModule, DatePipe],
  templateUrl: './create-edit-periode-scolaire-component.html',
  styleUrl: './create-edit-periode-scolaire-component.css',
})
export class CreateEditPeriodeScolaireComponent implements OnInit {


  errorMessage?: string;
  periodeScolaireUuid: string;
  periodeScolaireFormGroup!: FormGroup;
  periodeScolaire: any;
  isEdit: boolean = false;

  decoupageScolaireList: DecoupageScolaireResponse[] = [];
  cycleList: CycleResponse[] = [];

  title = "Ajouter un période scolaire";

  private readonly referentielService = inject(ReferentielResourceService);
  private readonly _formBuilder = inject(FormBuilder);
  private readonly toastService = inject(ToastrService);
  private readonly activeRoute = inject(ActivatedRoute);
  private readonly router = inject(Router);

  constructor(
  ) {
    this.periodeScolaireUuid = this.activeRoute.snapshot.params['uuid'];
  }

  ngOnInit(): void {
    this.getDecoupageScolaireList();
    this.getCycleList();
    this.initializeForm(null);
    if (this.periodeScolaireUuid != null && this.periodeScolaireUuid != undefined) {
      this.getPeriodeScolaire(this.periodeScolaireUuid);
      this.title = 'Modifier une période scolaire';
      this.isEdit = true;
    }
  }


  getPeriodeScolaire(periodeScolaireUuid: string) {
    this.referentielService.recupererUneResourceUuId('periodes-scolaires', periodeScolaireUuid).subscribe({
      next: (data) => {
        this.periodeScolaire = data;
        this.initializeForm(this.periodeScolaire);
      }
    });
  }


  initializeForm(periodeScolaire: PeriodeScolaireRequest | null) {
    this.periodeScolaireFormGroup = this._formBuilder.group({
      decoupageScolaireUuid: [periodeScolaire?.decoupageScolaireUuid ?? '', Validators.required],
      cycleUuid: [periodeScolaire?.cycleUuid ?? '', Validators.required],
      dateDebut: [periodeScolaire?.dateDebut ?? '', Validators.required],
      dateFin: [periodeScolaire?.dateFin ?? ''],
    });
  }


  getCycleList() {
    this.referentielService.getResourceList('cycles').subscribe({
      next: (data: any) => {
        this.cycleList = data;
      }
    });
  }

  getSelectedCycle(): string {
    const cycleUuid = this.periodeScolaireFormGroup.get('cycleUuid')?.value;
    const cycle = this.cycleList.find(c => c.uuid === cycleUuid);
    return cycle?.libelle || '';
  }

  getDecoupageScolaireList() {
    this.referentielService.getResourceList('decoupages-scolaires').subscribe({
      next: (data: any) => {
        this.decoupageScolaireList = data;
      }
    });
  }

  getSelectedDecoupageScolaire(): string {
    const decoupageScolaireUuid = this.periodeScolaireFormGroup.get('decoupageScolaireUuid')?.value;
    const decoupageScolaire = this.decoupageScolaireList.find(c => c.uuid === decoupageScolaireUuid);
    return decoupageScolaire?.libelle || '';
  }


  ajoutEditPeriodeScolaire(): void {

    const payload = this.periodeScolaireFormGroup.value;

    if (!this.isEdit) {

      this.referentielService.ajouterUneRessource('periodes-scolaires', payload).subscribe({

        next: (response) => {

          if (response.success) {

            this.toastService.success(
              'Succès', response.message
            ?? 'La période scolaire a été enregistrée avec succès.'
            );

            this.goBack();
          }
        },

        error: (error) => {

          console.error(
            'Erreur lors de la création de la période scolaire :',
            error
          );

          const response = error?.error;

          this.toastService.error(
            'Erreur', response?.message
          ?? 'Une erreur est survenue lors de la création de la période scolaire.'
          );
        }
      });

    } else {

      this.referentielService.editerUneRessourceUuid('periodes-scolaires', this.periodeScolaireUuid, payload).subscribe({

        next: (response) => {

          if (response.success) {

            this.toastService.success(
              'Succès', response.message
            ?? 'La période scolaire a été modifiée avec succès.'
            );

            this.goBack();
          }
        },

        error: (error) => {

          console.error(
            'Erreur lors de la modification de la période scolaire :',
            error
          );

          const response = error?.error;

          this.toastService.error(
            'Erreur', response?.message
          ?? 'Une erreur est survenue lors de la modification de la période scolaire.'
          );
        }
      });
    }
  }

  goBack() {
    void this.router.navigate(['admin/referentiel/periodes']);
  }

}


