import { Component, DestroyRef, inject, OnInit } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ToastrService } from 'ngx-toastr';

import { GenerationBulletinClasse } from '../../../../../../core/models/dossiereleve/bulletin/generation-bulletin-classe';
import { ClasseResponse } from '../../../../../../core/models/planification/cours-calendrier-response';
import { AnneeScolaire } from '../../../../../../core/models/referentiels/annee-scolaire';
import { PeriodeScolaireList } from '../../../../../../core/models/referentiels/periode-scolaire-list-response';

import { PlanificationResourceService } from '../../../../planification/services/planification-resource.service';
import { ReferentielResourceService } from '../../../../referentiel/service/referentiel-resource.service';
import { DossierResourceService } from '../../../service/dossier-resource.service';


@Component({
  selector: 'app-generer-bulletin-classe',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './generer-bulletin-classe.component.html',
  styleUrls: ['./generer-bulletin-classe.component.css']
})
export class GenererBulletinClasseComponent implements OnInit {

  errorMessage?: string;

  classList: ClasseResponse[] = [];

  periodScolaireList: PeriodeScolaireList[] = [];

  anneeScolaireList: AnneeScolaire[] = [];

  selectedClasse: number | null = null;

  selectedPeriodeScolaire: string | null = null;

  selectedAnneeScolaire: number | null = null;

  title = 'Générer les bulletins pour une classe';

  private readonly dossierResource = inject(DossierResourceService);
  private readonly referentielResource = inject(ReferentielResourceService);
  private readonly toastService = inject(ToastrService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly planificationResource = inject(PlanificationResourceService);


  ngOnInit(): void {
    this.chargerLesDonnees();
  }


  private chargerLesDonnees(): void {

    this.planificationResource
      .getClassesDisponiblesPourAnneeScolaire()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (data: ClasseResponse[]) => {
          this.classList = data ?? [];
        },
        error: () => {
          this.classList = [];
          this.toastService.error(
            'Erreur',
            'Impossible de charger les classes.'
          );
        }
      });


    this.referentielResource
      .getResourceList('anneescolaire')
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (data: any[]) => {
          this.anneeScolaireList = data ?? [];
        },
        error: () => {
          this.anneeScolaireList = [];
          this.toastService.error(
            'Erreur',
            'Impossible de charger les années scolaires.'
          );
        }
      });
  }


  getSelectedClasseName(): string {
    const classe = this.classList.find(
      item => Number(item.id) === Number(this.selectedClasse)
    );

    return classe?.libelle || '';
  }


  onClasseSelected(): void {

    this.selectedPeriodeScolaire = null;

    this.periodScolaireList = [];

    if (!this.selectedClasse) {
      return;
    }

    const classe = this.classList.find(
      item => Number(item.id) === Number(this.selectedClasse)
    );

    if (!classe) {
      return;
    }

    if (!classe.cycleId) {
      this.toastService.warning(
        'Attention',
        'Le cycle de la classe sélectionnée est introuvable.'
      );
      return;
    }

    this.getPeriodeScolaireByCycleId(classe.cycleId);
  }


  private getPeriodeScolaireByCycleId(cycleId: number): void {

    this.referentielResource
      .getResourceListByElement(
        'periodes-scolaires-par-cylce',
        cycleId
      )
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (data) => {
          this.periodScolaireList = (data as PeriodeScolaireList[]) ?? [];

          if (this.periodScolaireList.length === 0) {
            this.toastService.info(
              'Information',
              'Aucune période scolaire n\'est disponible pour le cycle de cette classe.'
            );
          }
        },

        error: (error) => {

          console.error(
            'Erreur lors du chargement des périodes scolaires :',
            error
          );

          this.periodScolaireList = [];
          this.selectedPeriodeScolaire = null;

          this.toastService.error(
            'Erreur',
            'Impossible de charger les périodes scolaires.'
          );
        }
      });
  }


  getSelectedPeriodeScolaireName(): string {

    const periode = this.periodScolaireList.find(
      item => String(item.uuid) === String(this.selectedPeriodeScolaire)
    );

    if (!periode) {
      return '';
    }

    return periode.decoupageCode ?? '';
  }


  getSelectedAnneeName(): string {
    const annee = this.anneeScolaireList.find(
      item => Number(item.id) === Number(this.selectedAnneeScolaire)
    );
    return annee?.libelle || '';
  }

  onPeriodeScolaireSelected(): void {
    console.log(
      'Période scolaire sélectionnée :',
      this.selectedPeriodeScolaire
    );
  }


  onAnneeScolaireSelected(): void {
    console.log(
      'Année scolaire sélectionnée :',
      this.selectedAnneeScolaire
    );
  }

  genererBulletinPourUneClasse(): void {

    if (
      !this.selectedClasse ||
      !this.selectedPeriodeScolaire ||
      !this.selectedAnneeScolaire
    ) {
      this.toastService.warning(
        'Attention',
        'Veuillez renseigner tous les champs obligatoires.'
      );
      return;
    }

    const payload: GenerationBulletinClasse = {
      classe: this.selectedClasse,
      anneeScolaire: this.selectedAnneeScolaire,
      periodeScolaireUuid: this.selectedPeriodeScolaire
    };

    this.dossierResource
      .genererUneResourceClasse('bulletin', payload)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({

        next: (response) => {

          if (response.success) {
            this.toastService.success(
              'Succès',
              response.message ??
              'Les bulletins pour cette classe ont été enregistrés avec succès.'
            );

            this.goBack();
          }

        },

        error: (error) => {

          console.error(
            'Erreur lors de la génération des bulletins :',
            error
          );

          const response = error?.error;

          this.toastService.error(
            'Erreur',
            response?.message ||
            error?.message ||
            'Erreur lors de la génération des bulletins.'
          );
        }
      });
  }

  goBack(): void {
    void this.router.navigate(['admin/dossier-eleve/bulletin']);
  }
}