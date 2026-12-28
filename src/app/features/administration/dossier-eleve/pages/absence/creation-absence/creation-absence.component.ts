import { Component, DestroyRef, inject, OnInit } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ToastrService } from 'ngx-toastr';

import { AttendanceRecord } from '../../../../../../core/models/dossiereleve/absence/attendanceRecordedit';
import { ListeEleve } from '../../../../../../core/models/dossiereleve/liste-eleve';
import { ListeCours } from '../../../../../../core/models/planification/liste-cours';
import { ClasseListResponse, ListeClasse } from '../../../../../../core/models/referentiels/classe';
import { PeriodeScolaireList } from '../../../../../../core/models/referentiels/periode-scolaire-list-response';

import { PlanificationResourceService } from '../../../../planification/services/planification-resource.service';
import { ReferentielResourceService } from '../../../../referentiel/service/referentiel-resource.service';
import { DossierResourceService } from '../../../service/dossier-resource.service';

@Component({
  selector: 'app-creation-absence',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './creation-absence.component.html',
  styleUrls: ['./creation-absence.component.css']
})
export class CreationAbsenceComponent implements OnInit {

  errorMessage?: string;

  attendanceRecordFormGroup!: FormGroup;

  attendanceRecord?: any;

  attendanceRecordId?: number;

  eleveList: ListeEleve[] = [];

  classeList: ClasseListResponse[] = [];

  allClassesList: ListeClasse[] = [];

  coursList: ListeCours[] = [];

  periodScolaireList: PeriodeScolaireList[] = [];

  attendanceStatusList: string[] = [
    'ABSENCE',
    'RETARD',
    'EXCLU'
  ];

  lateMinutes = 0;

  title = 'Ajouter une absence';

  private readonly dossierResource = inject(DossierResourceService);
  private readonly coursService = inject(PlanificationResourceService);
  private readonly referentielService = inject(ReferentielResourceService);
  private readonly router = inject(Router);
  private readonly toastService = inject(ToastrService);
  private readonly formBuilder = inject(FormBuilder);
  private readonly activeRoute = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);


  ngOnInit(): void {

    const id = this.activeRoute.snapshot.params['id'];

    this.attendanceRecordId = id ? Number(id) : undefined;

    this.initializeForm(null);

    this.setupAttendanceStatusListener();

    this.chargerLesDonnees();

    if (this.attendanceRecordId != null) {

      this.title = 'Modifier la déclaration absence';

      this.getAttendanceRecordById(this.attendanceRecordId);
    }
  }

  private chargerLesDonnees(): void {
    this.coursService
      .getClassesDisponiblesPourAnneeScolaire()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (data: any) => {

          this.classeList = data ?? [];
        },

        error: () => {

          this.classeList = [];

          this.toastService.error(
            'Erreur',
            'Impossible de charger les classes.'
          );
        }
      });
  }

  onClasseSelected(): void {

    const classId =
      this.attendanceRecordFormGroup.get('classId')?.value;

    if (!classId) {

      this.resetClasseDependences();

      return;
    }

    const classe = this.classeList.find(
      item => item.id === Number(classId)
    );

    if (!classe) {

      this.resetClasseDependences();

      return;
    }

    this.resetClasseDependences(false);

    this.getEleveList(Number(classId));

    this.getCoursList(Number(classId));

    if (classe.cycleId) {

      this.getPeriodeScolaireByCycleId(
        Number(classe.cycleId)
      );
    }
  }

  private resetClasseDependences(resetClass = true): void {

    this.eleveList = [];

    this.coursList = [];

    this.periodScolaireList = [];

    this.attendanceRecordFormGroup.patchValue(
      {
        ...(resetClass ? { classId: null } : {}),
        eleveId: null,
        courseId: null,
        periodeScolaireUuid: null
      },
      {
        emitEvent: false
      }
    );
  }

  private getEleveList(classId: number): void {

    this.dossierResource
      .getResourceListByElement(
        'inscription/classe',
        classId
      )
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (data: any) => {

          this.eleveList = data ?? [];
        },

        error: () => {

          this.eleveList = [];

          this.toastService.error(
            'Erreur',
            'Impossible de charger les élèves de la classe.'
          );
        }
      });
  }

  private getPeriodeScolaireByCycleId(cycleId: number): void {

    this.referentielService
      .getResourceListByElement(
        'periodes-scolaires-par-cylce',
        cycleId
      )
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (data) => {

          this.periodScolaireList = (data ?? []) as PeriodeScolaireList[];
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

  private getCoursList(classId: number): void {

    this.coursService
      .getListeCoursByClasse(classId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (data: ListeCours[]) => {

          this.coursList = data ?? [];
        },

        error: () => {

          this.coursList = [];

          this.toastService.error(
            'Erreur',
            'Impossible de charger les cours de la classe.'
          );
        }
      });
  }


  private initializeForm(absence: AttendanceRecord | null): void {

    this.attendanceRecordFormGroup =
      this.formBuilder.group({

        id: [
          absence?.id ?? null
        ],

        classId: [
          absence?.classId ?? null,
          Validators.required
        ],

        eleveId: [
          absence?.eleveId ?? null,
          Validators.required
        ],

        periodeScolaireUuid: [
          absence?.periodeScolaireUuid ?? null,
          Validators.required
        ],

        attendanceDate: [
          absence?.attendanceDate ?? null,
          Validators.required
        ],

        attendanceStatus: [
          absence?.attendanceStatus ?? null,
          Validators.required
        ],

        justificationReason: [
          absence?.justificationReason ?? '',
          Validators.required
        ],

        justified: [
          absence?.justified ?? null,
          Validators.required
        ],

        courseId: [
          absence?.courseId ?? null
        ],

        expectedTime: [
          absence?.expectedTime ?? null
        ],

        arrivalTime: [
          absence?.arrivalTime ?? null
        ],

        lateMinutes: [
          absence?.lateMinutes ?? null
        ]
      });
  }


  private setupAttendanceStatusListener(): void {

    this.attendanceRecordFormGroup
      .get('attendanceStatus')
      ?.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((status: string) => {

        const courseControl =
          this.attendanceRecordFormGroup.get('courseId');

        const expectedTimeControl =
          this.attendanceRecordFormGroup.get('expectedTime');

        const arrivalTimeControl =
          this.attendanceRecordFormGroup.get('arrivalTime');


        if (status === 'RETARD') {

          courseControl?.setValidators([
            Validators.required
          ]);

          expectedTimeControl?.setValidators([
            Validators.required
          ]);

          arrivalTimeControl?.setValidators([
            Validators.required
          ]);

        } else {

          courseControl?.clearValidators();

          expectedTimeControl?.clearValidators();

          arrivalTimeControl?.clearValidators();

          this.attendanceRecordFormGroup.patchValue(
            {
              courseId: null,
              expectedTime: null,
              arrivalTime: null,
              lateMinutes: null
            },
            {
              emitEvent: false
            }
          );

          this.lateMinutes = 0;
        }


        courseControl?.updateValueAndValidity();

        expectedTimeControl?.updateValueAndValidity();

        arrivalTimeControl?.updateValueAndValidity();
      });
  }


  calculateLateMinutes(): void {

    const expectedTime =
      this.attendanceRecordFormGroup
        .get('expectedTime')
        ?.value;

    const arrivalTime =
      this.attendanceRecordFormGroup
        .get('arrivalTime')
        ?.value;


    if (!expectedTime || !arrivalTime) {

      this.lateMinutes = 0;

      this.attendanceRecordFormGroup.patchValue(
        {
          lateMinutes: null
        },
        {
          emitEvent: false
        }
      );

      return;
    }


    const [expectedHour, expectedMinute] = expectedTime.split(':').map(Number);
    const [arrivalHour, arrivalMinute] = arrivalTime.split(':').map(Number);
    const expectedTotalMinutes = expectedHour * 60 + expectedMinute;
    const arrivalTotalMinutes = arrivalHour * 60 + arrivalMinute;
    const difference = arrivalTotalMinutes - expectedTotalMinutes;


    if (difference < 0) {

      this.lateMinutes = 0;

      this.attendanceRecordFormGroup.patchValue(
        {
          lateMinutes: 0
        },
        {
          emitEvent: false
        }
      );

      this.toastService.warning(
        'Attention',
        "L'heure d'arrivée ne peut pas être avant l'heure prévue."
      );

      return;
    }


    this.lateMinutes = difference;

    this.attendanceRecordFormGroup.patchValue(
      {
        lateMinutes: difference
      },
      {
        emitEvent: false
      }
    );


    if (difference > 60) {

      this.toastService.info(
        'Information',
        `Retard de ${difference} minutes, considéré comme demi-absence.`
      );
    }
  }


  isRetardJustifie(): boolean {

    const lateMinutes =
      Number(
        this.attendanceRecordFormGroup
          .get('lateMinutes')
          ?.value ?? 0
      );

    const justified =
      this.attendanceRecordFormGroup
        .get('justified')
        ?.value;

    return !(lateMinutes > 30 && !justified);
  }


  private getAttendanceRecordById(absenceId: number): void {

    this.coursService
      .getSingleResource(
        'attendancerecord',
        absenceId
      )
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({

        next: (data: any) => {

          this.attendanceRecord = data;

          const recordData =
            data.attendanceRecordEditAdminDTO ??
            data.attendanceRecordAddEditDTO ??
            data;


          if (!recordData) {

            this.toastService.error(
              'Erreur',
              "Les données de l'absence sont introuvables."
            );

            return;
          }


          this.fillFormWithData(recordData);

          this.loadRequiredLists(recordData);
        },


        error: (error: any) => {

          console.error(
            "Erreur lors du chargement de l'absence :",
            error
          );

          this.toastService.error(
            'Erreur',
            "Impossible de charger les données de l'absence."
          );
        }
      });
  }


  private fillFormWithData(recordData: any): void {

    const status = recordData.status ?? recordData.attendanceStatus;

    const periodeScolaireUuid = recordData.periodeScolaireUuid ?? null;


    this.attendanceRecordFormGroup.patchValue(
      {
        id: recordData.id,

        eleveId: recordData.eleveId,

        classId: recordData.classeId,

        periodeScolaireUuid,

        attendanceStatus: status,

        justificationReason: recordData.justificationReason ?? '',

        justified: recordData.justified ?? null,

        attendanceDate: recordData.attendanceDate,

        courseId: recordData.courseId ?? null,

        expectedTime: recordData.expectedTime ?? null,

        arrivalTime: recordData.arrivalTime ?? null,

        lateMinutes: recordData.lateMinutes ?? null
      },
      {
        emitEvent: false
      }
    );


    if (recordData.classeId) {

      const classe = this.classeList.find(
        item => item.id === Number(recordData.classeId)
      );

      this.getEleveList(Number(recordData.classeId));

      this.getCoursList(Number(recordData.classeId));

      if (classe?.cycleId) {
        this.getPeriodeScolaireByCycleId(Number(classe.cycleId));
      }
    }


    if (
      status === 'RETARD' &&
      recordData.expectedTime &&
      recordData.arrivalTime
    ) {

      setTimeout(() => {
        this.calculateLateMinutes();
      });
    }
  }


  private loadRequiredLists(recordData: any): void {

    if (
      recordData.toutesLesClasses &&
      recordData.toutesLesClasses.length > 0
    ) {

      this.allClassesList =
        recordData.toutesLesClasses;

      this.classeList =
        recordData.toutesLesClasses;
    }


    if (
      recordData.classeId &&
      recordData.elevesDeLaClasse
    ) {

      this.eleveList = recordData.elevesDeLaClasse.map(
        (eleve: any) => ({
          id: eleve.id,
          eleve: eleve.id,
          nomEleve: eleve.nom,
          prenomEleve: eleve.prenom,
          matricule: eleve.matricule
        })
      );
    }


    if (
      recordData.classeId &&
      recordData.coursDeLaClasse
    ) {

      this.coursList = recordData.coursDeLaClasse;
    }
  }


  ajouterEditAbsence(): void {

    if (this.attendanceRecordFormGroup.invalid) {

      this.attendanceRecordFormGroup.markAllAsTouched();

      this.toastService.warning(
        'Attention',
        'Veuillez renseigner tous les champs obligatoires.'
      );

      return;
    }


    const formValue = this.attendanceRecordFormGroup.getRawValue();

    const payload = {

      eleveId: formValue.eleveId,
      courseId: formValue.courseId,
      periodeScolaireUuid: formValue.periodeScolaireUuid,
      attendanceDate: formValue.attendanceDate,
      attendanceStatus: formValue.attendanceStatus,
      justificationReason: formValue.justificationReason,
      justified: formValue.justified,
      expectedTime: formValue.expectedTime,
      arrivalTime: formValue.arrivalTime,
      lateMinutes: formValue.lateMinutes
    };


    if (this.attendanceRecordId == null) {

      this.creerAbsence(payload);

    } else {

      this.modifierAbsence(this.attendanceRecordId, payload);
    }
  }


  private creerAbsence(payload: any): void {

    this.coursService
      .ajouterUneRessource('attendancerecord', payload)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({

        next: (response) => {

          if (response?.success) {

            this.toastService.success(
              'Succès',
              response.message ??
              "L'absence a été enregistrée avec succès."
            );

            this.goBack();

          } else {

            this.toastService.error(
              'Erreur',
              response?.message ??
              "Erreur lors de l'enregistrement de l'absence."
            );
          }
        },


        error: (error) => {

          console.error(
            "Erreur lors de la création de l'absence :",
            error
          );

          const response =
            error?.error;

          this.toastService.error(
            'Erreur',
            response?.message ??
            "Une erreur est survenue lors de la création de l'absence."
          );
        }
      });
  }


  private modifierAbsence(absenceId: number, payload: any): void {

    this.coursService
      .editerUneRessource(
        'attendancerecord',
        absenceId,
        payload
      )
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({

        next: (response) => {

          if (response?.success) {

            this.toastService.success(
              'Succès',
              response.message ??
              "L'absence a été modifiée avec succès."
            );

            this.goBack();

          } else {

            this.toastService.error(
              'Erreur',
              response?.message ??
              "Erreur lors de la modification de l'absence."
            );
          }
        },


        error: (error) => {

          console.error(
            "Erreur lors de la modification de l'absence :",
            error
          );

          const response =
            error?.error;

          this.toastService.error(
            'Erreur',
            response?.message ??
            "Une erreur est survenue lors de la modification de l'absence."
          );
        }
      });
  }


  goBack(): void {
    void this.router.navigate(['/admin/dossier-eleve/absences']);
  }
}