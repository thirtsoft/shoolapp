import { Component, inject, OnInit } from '@angular/core';
import { DetailsMatiereNiveau } from '../../../../../../core/models/referentiels/matiere-niveau/details-matiere-niveau';
import { ReferentielResourceService } from '../../../service/referentiel-resource.service';
import { ToastrService } from 'ngx-toastr';
import { ActivatedRoute, Router } from '@angular/router';
import { FormBuilder } from '@angular/forms';

@Component({
  selector: 'app-details-matiere-niveau-component',
  imports: [],
  templateUrl: './details-matiere-niveau-component.html',
  styleUrl: './details-matiere-niveau-component.css',
})
export class DetailsMatiereNiveauComponent implements OnInit {

  errorMessage?: string;

  matiereNiveauUuid: string | null = null;

  detailsMatiereNiveau?: DetailsMatiereNiveau;

  title = 'Détails une matière au niveau';

  private readonly referentielResource = inject(ReferentielResourceService);
  private readonly toastService = inject(ToastrService);
  private readonly activeRoute = inject(ActivatedRoute);
  private readonly router = inject(Router);

  constructor() {
    this.matiereNiveauUuid = this.activeRoute.snapshot.params['uuid'] ?? null;
  }

  ngOnInit(): void {
    if (this.matiereNiveauUuid) {
      this.title = 'Détails la matière du niveau';

      this.loadMatiereNiveau(this.matiereNiveauUuid);
    }
  }

  private loadMatiereNiveau(uuid: string): void {
    this.referentielResource.recupererUneResourceUuId('matieres-niveaux/details', uuid)
      .subscribe({
        next: (data: any) => {
          this.detailsMatiereNiveau = data;
          console.log('details', this.detailsMatiereNiveau);
        },
        error: (error) => {
          this.toastService.error(
            'Erreur',
            error?.error?.message ??
            'Impossible de récupérer la matière du niveau.'
          );
        }
      });

  }

  goBack(): void {
    this.router.navigate(['admin/referentiel/matieres']);
  }
}
