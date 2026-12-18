import { Component, inject, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ToastrService } from 'ngx-toastr';
import { ActivatedRoute, Router } from '@angular/router';
import { DecoupageScolaireRequest } from '../../../../../../core/models/referentiels/decoupage-scolaire-request';
import { ReferentielResourceService } from '../../../service/referentiel-resource.service';

@Component({
  selector: 'app-create-edit-decoupage-scolaire-component',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './create-edit-decoupage-scolaire-component.html',
  styleUrl: './create-edit-decoupage-scolaire-component.css',
})
export class CreateEditDecoupageScolaireComponent implements OnInit {
  essage?: string;
  decoupageScolaireUUId: string;
  decoupageScolaireFormGroup!: FormGroup;
  decoupageScolaire: any;
  isEdit: boolean = false;

  title = "Ajouter un découpage scolaire";

  typePeriodicites: string[] = ['SEMESTRE', 'TRIMESTRE'];


  private readonly refentielResource = inject(ReferentielResourceService);
  private readonly _formBuilder = inject(FormBuilder);
  private readonly toastService = inject(ToastrService);
  private readonly activeRoute = inject(ActivatedRoute);
  private readonly router = inject(Router);

  constructor(
  ) {
    this.decoupageScolaireUUId = this.activeRoute.snapshot.params['uuid'];
  }

  ngOnInit(): void {
    this.initializeForm(null);
    if (this.decoupageScolaireUUId != null && this.decoupageScolaireUUId != undefined) {
      this.getDecoupageScolaire(this.decoupageScolaireUUId);
      this.title = 'Modifier un découpage scolaire';
      this.isEdit = true;
    }
  }

  getDecoupageScolaire(decoupageScolaireUUId: string) {
    this.refentielResource.recupererUneResourceUuId('decoupages-scolaires', decoupageScolaireUUId).subscribe({
      next: (data) => {
        this.decoupageScolaire = data;
        this.initializeForm(this.decoupageScolaire);
      }
    });
  }

  initializeForm(decoupageScolaire: DecoupageScolaireRequest | null) {
    this.decoupageScolaireFormGroup = this._formBuilder.group({
      code: [decoupageScolaire?.code ? decoupageScolaire.code : ''],
      numero: [decoupageScolaire?.numero ? decoupageScolaire.numero : '', Validators.required],
      libelle: [decoupageScolaire?.libelle ? decoupageScolaire.libelle : '', Validators.required],
      typePeriode: [decoupageScolaire?.typePeriode ? decoupageScolaire.typePeriode : '', Validators.required],
    });
  }


  ajoutEditDecoupageScolaire() {
    const payload = this.decoupageScolaireFormGroup.value;
    if (!this.isEdit) {
      this.refentielResource.creerUneRessource('decoupages-scolaires', payload).subscribe({
        next: (data) => {
          if (data.statut === 'OK') {
            this.toastService.success('succès', 'Le découpage scolaire a été enregistré avec succès !!! ');
            this.goBack();
          } else if (data.statut === 'FAILED') {
            this.toastService.error('error', 'Erreur lors de la création : ' + data.message);
          }
        },
        error: (data) => {
          console.log('error', 'Erreur lors de la création : ' + data.error);
          this.toastService.error('error', 'Erreur lors de la création : ' + data.error);
        }
      });
    } else {
      this.refentielResource.modifierUneRessourceUuid('decoupages-scolaires', this.decoupageScolaireUUId, payload).subscribe({
        next: (data) => {
          if (data.statut === 'OK') {
            this.toastService.success('succès', 'Le découpage scolaire a été modifié avec succès !!! ');
            this.goBack();
          } else if (data.statut === 'FAILED') {
            this.toastService.error('error', 'Erreur lors de la modification : ' + data.message);
          }
        },
        error: (data) => {
          console.log('error', 'Erreur lors de la création : ' + data.error);
          this.toastService.error('error', 'Erreur lors de la modification : ' + data.error);
        }
      });

    }
  }

  goBack() {
    void this.router.navigate(['admin/referentiel/decoupages-scolaires'])
  }


}
