import { Component, DestroyRef, inject, OnInit } from '@angular/core';
import { SlicePipe } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ToastrService } from 'ngx-toastr';

import { AttendanceSource } from '../../../../../core/enumeration/type-signalement';
import { AttendanceRecord } from '../../../../../core/models/dossiereleve/absence/attendanceRecordedit';
import { Inscription } from '../../../../../core/models/dossiereleve/request/inscription';
import { ListeClasse } from '../../../../../core/models/referentiels/classe';
import { PeriodeScolaireList } from '../../../../../core/models/referentiels/periode-scolaire-list-response';
import { CoursParentAbsenceResponse } from '../../../../../core/models/parent/cours-parent-absence-response.model';

import { PlanificationResourceService } from '../../../../administration/planification/services/planification-resource.service';
import { ReferentielResourceService } from '../../../../administration/referentiel/service/referentiel-resource.service';
import { ParentSessionService } from '../../../service/parent-session.service';

@Component({
  selector: 'app-ajout-absence-eleve',
  standalone: true,
  imports: [ReactiveFormsModule, SlicePipe],
  templateUrl: './ajout-absence-eleve.component.html',
  styleUrls: ['./ajout-absence-eleve.component.css']
})
export class AjoutAbsenceEleveComponent implements OnInit {

  errorMessage?: string;

  attendanceRecordFormGroup!: FormGroup;

  attendanceRecord?: any;
  attendanceRecordId?: number;

  eleveId?: number;
  classeId?: number;

  periodeScolaireList: PeriodeScolaireList[] = [];

  eleveList: any[] = [];
  classeList: ListeClasse[] = [];
  allClassesList: ListeClasse[] = [];

  coursList: CoursParentAbsenceResponse[] = [];

  selectedClass: any;

  attendanceStatusList: string[] = ['ABSENCE', 'RETARD'];

  lateMinutes?: number;
  inscription: Inscription = {};

  title = 'Déclarer une absence';

  eleveResume: any;

  private readonly coursService = inject(PlanificationResourceService);
  private readonly router = inject(Router);
  private readonly toastService = inject(ToastrService);
  private readonly formBuilder = inject(FormBuilder);
  private readonly activeRoute = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);
  private readonly referentielResourceService = inject(ReferentielResourceService);
  private readonly parentSession = inject(ParentSessionService);

  constructor() {
    const id = this.activeRoute.snapshot.params['id'];
    this.attendanceRecordId = id ? Number(id) : undefined;

    const eleve = this.parentSession.getEleveResume();

    if (eleve) {
      this.eleveId = eleve.id;
      this.classeId = eleve.classeId;
      this.eleveResume = eleve;
    }
  }

  ngOnInit(): void {
    this.initializeForm(null);

    this.chargerLesPeriodesScolaires();

    this.setupAttendanceStatusListener();
    this.setupAttendanceDateListener();
    this.setupCourseListener();

    if (this.attendanceRecordId != null) {
      this.title = 'Modifier la déclaration absence';

      // En modification, la période d'origine ne doit pas être modifiée.
      this.attendanceRecordFormGroup
        .get('periodeScolaireUuid')
        ?.disable({ emitEvent: false });

      this.getAttendanceRecordById(this.attendanceRecordId);
    } else {
      this.attendanceRecordFormGroup.patchValue({
        attendanceDate: this.getTodayDate()
      });
    }
  }

  private chargerLesPeriodesScolaires(): void {
    if (!this.classeId) {
      this.periodeScolaireList = [];
      return;
    }

    const classe = this.classeList.find(
      item => Number(item.id) === Number(this.classeId)
    );

    if (classe?.cycleId) {
      this.getPeriodeScolaireByCycleId(Number(classe.cycleId));
      return;
    }

    this.referentielResourceService
      .getResourceList('classe')
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (data: any[]) => {
          this.classeList = data ?? [];

          const classeEnfant = this.classeList.find(
            item => Number(item.id) === Number(this.classeId)
          );

          if (classeEnfant?.cycleId) {
            this.getPeriodeScolaireByCycleId(
              Number(classeEnfant.cycleId)
            );
          } else {
            this.periodeScolaireList = [];
            this.toastService.error(
              'Erreur',
              'Impossible de déterminer le cycle de la classe de votre enfant.'
            );
          }
        },
        error: () => {
          this.classeList = [];
          this.periodeScolaireList = [];

          this.toastService.error(
            'Erreur',
            'Impossible de charger les informations de la classe.'
          );
        }
      });
  }

  private getPeriodeScolaireByCycleId(cycleId: number): void {
    this.referentielResourceService
      .getResourceListByElement(
        'periodes-scolaires-par-cylce',
        cycleId
      )
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (data: any) => {
          this.periodeScolaireList =
            (data ?? []) as PeriodeScolaireList[];

        },
        error: (error: any) => {
          console.error(
            'Erreur lors du chargement des périodes scolaires :',
            error
          );

          this.periodeScolaireList = [];

          this.toastService.error(
            'Erreur',
            'Impossible de charger les périodes scolaires.'
          );
        }
      });
  }

  getCoursList(date: string): void {
    if (!this.eleveId) {
      this.coursList = [];
      return;
    }

    if (!this.classeId) {
      this.coursList = [];
      return;
    }

    if (!date) {
      this.coursList = [];
      return;
    }

    this.coursService
      .getCoursPourAbsenceParent(
        Number(this.eleveId),
        Number(this.classeId),
        date
      )
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (data: CoursParentAbsenceResponse[]) => {
          this.coursList = data ?? [];

          const courseId =
            this.attendanceRecordFormGroup
              .get('courseId')
              ?.value;

          if (courseId) {
            const coursExiste = this.coursList.some(
              cours =>
                Number(cours.coursId) === Number(courseId)
            );

            if (!coursExiste) {
              this.attendanceRecordFormGroup.patchValue({
                courseId: null,
                expectedTime: null
              });
            }
          }
        },

        error: (error: any) => {
          console.error(
            'Erreur lors du chargement des cours :',
            error
          );

          this.coursList = [];

          this.toastService.error(
            'Erreur',
            'Impossible de récupérer les cours pour cette date.'
          );
        }
      });
  }

  setupCourseListener(): void {
    this.attendanceRecordFormGroup
      .get('courseId')
      ?.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((courseId: number | null) => {

        if (!courseId) {
          this.attendanceRecordFormGroup.patchValue({
            expectedTime: null
          });

          return;
        }

        const cours = this.coursList.find(
          item =>
            Number(item.coursId) === Number(courseId)
        );

        if (!cours) {
          return;
        }

        const heureDebut =
          cours.heureDebut?.substring(0, 5) ?? null;

        this.attendanceRecordFormGroup.patchValue({
          expectedTime: heureDebut
        });

        if (
          this.attendanceRecordFormGroup
            .get('attendanceStatus')
            ?.value === 'RETARD'
        ) {
          this.calculateLateMinutes();
        }
      });
  }

  setupAttendanceDateListener(): void {
    this.attendanceRecordFormGroup
      .get('attendanceDate')
      ?.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((date: string | null) => {

        if (!date) {
          this.coursList = [];

          this.attendanceRecordFormGroup.patchValue({
            courseId: null,
            expectedTime: null
          });

          return;
        }

        this.getCoursList(date);
      });
  }

  setupAttendanceStatusListener(): void {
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

          courseControl?.setValidators([
            Validators.required
          ]);

          expectedTimeControl?.clearValidators();
          arrivalTimeControl?.clearValidators();

          this.attendanceRecordFormGroup.patchValue({
            expectedTime: null,
            arrivalTime: null,
            lateMinutes: null
          }, { emitEvent: false });

          this.lateMinutes = undefined;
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
      this.lateMinutes = undefined;

      this.attendanceRecordFormGroup.patchValue({
        lateMinutes: null
      }, { emitEvent: false });

      return;
    }

    const [expectedHour, expectedMinute] =
      expectedTime.split(':').map(Number);

    const [arrivalHour, arrivalMinute] =
      arrivalTime.split(':').map(Number);

    const expectedTotalMinutes =
      expectedHour * 60 + expectedMinute;

    const arrivalTotalMinutes =
      arrivalHour * 60 + arrivalMinute;

    this.lateMinutes =
      arrivalTotalMinutes - expectedTotalMinutes;

    if (this.lateMinutes < 0) {
      this.lateMinutes = 0;

      this.toastService.warning(
        "L'heure d'arrivée ne peut pas être avant l'heure prévue",
        'Attention'
      );
    }

    this.attendanceRecordFormGroup.patchValue({
      lateMinutes: this.lateMinutes
    }, { emitEvent: false });

    if (this.lateMinutes > 60) {
      this.toastService.info(
        `Retard de ${this.lateMinutes} minutes, considéré comme demi-absence`,
        'Information'
      );
    }
  }

  isRetardJustifie(): boolean {
    const lateMinutes = Number(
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

  initializeForm(absence: AttendanceRecord | null): void {
    this.attendanceRecordFormGroup =
      this.formBuilder.group({
        id: [absence?.id ?? ''],

        periodeScolaireUuid: [
          absence?.periodeScolaireUuid ?? '',
          Validators.required
        ],

        courseId: [
          absence?.courseId ?? '',
          Validators.required
        ],

        justificationReason: [
          absence?.justificationReason ?? ''
        ],

        attendanceDate: [
          absence?.attendanceDate ?? '',
          Validators.required
        ],

        attendanceStatus: [
          absence?.attendanceStatus ?? '',
          Validators.required
        ],

        expectedTime: [
          absence?.expectedTime ?? ''
        ],

        arrivalTime: [
          absence?.arrivalTime ?? ''
        ],

        lateMinutes: [
          absence?.lateMinutes ?? ''
        ]
      });
  }

  getAttendanceRecordById(absenceId: number): void {
    this.coursService
      .getSingleResource('attendancerecord', absenceId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({

        next: (data: any) => {
          this.attendanceRecord = data;

          const recordData =
            data.attendanceRecordAddEditDTO;

          if (recordData) {
            this.fillFormWithData(recordData);
          }
        },

        error: (error: any) => {
          console.error(
            'Erreur lors du chargement :',
            error
          );

          this.toastService.error(
            'Erreur',
            "Impossible de charger les données de l'absence"
          );
        }
      });
  }

  fillFormWithData(recordData: any): void {

    this.attendanceRecordFormGroup.patchValue({
      id: recordData.id,

      periodeScolaireUuid:
        recordData.periodeScolaireUuid ?? null,

      attendanceStatus:
        recordData.status ??
        recordData.attendanceStatus,

      justificationReason:
        recordData.justificationReason || '',

      attendanceDate:
        recordData.attendanceDate,

      courseId:
        recordData.courseId || null,

      expectedTime:
        recordData.expectedTime || null,

      arrivalTime:
        recordData.arrivalTime || null,

      lateMinutes:
        recordData.lateMinutes || null
    });

    this.attendanceRecordFormGroup
      .get('periodeScolaireUuid')
      ?.disable({ emitEvent: false });

    if (
      (recordData.status ??
        recordData.attendanceStatus) === 'RETARD'
      && recordData.expectedTime
      && recordData.arrivalTime
    ) {
      setTimeout(() => {
        this.calculateLateMinutes();
      }, 100);
    }

    if (recordData.attendanceDate) {
      this.getCoursList(recordData.attendanceDate);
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

    const formValue =
      this.attendanceRecordFormGroup.getRawValue();

    const payload: AttendanceRecord = {
      ...formValue,
      periodeScolaireUuid:
        formValue.periodeScolaireUuid,
      attendanceSource: AttendanceSource.PARENT,
      eleveId: this.eleveId
    };

    if (
      this.attendanceRecordId === null ||
      this.attendanceRecordId === undefined
    ) {

      this.coursService
        .createRessource(
          'attendancerecord',
          payload
        )
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({

          next: () => {
            this.toastService.success(
              'Succès',
              'Absence déclarée avec succès.'
            );

            this.goBack();
          },

          error: (error: any) => {
            console.error(
              'Erreur lors de la création :',
              error
            );

            this.toastService.error(
              'Erreur',
              error?.error?.message ||
              "Erreur lors de la création de l'absence."
            );
          }
        });

      return;
    }

    this.coursService
      .updateResource(
        'attendancerecord',
        Number(this.attendanceRecordId),
        payload
      )
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({

        next: () => {
          this.toastService.success(
            'Succès',
            'Absence modifiée avec succès.'
          );

          this.goBack();
        },

        error: (error: any) => {
          console.error(
            'Erreur lors de la modification :',
            error
          );

          this.toastService.error(
            'Erreur',
            error?.error?.message ||
            "Erreur lors de la modification de l'absence."
          );
        }
      });
  }

  private getTodayDate(): string {
    const today = new Date();

    const year = today.getFullYear();

    const month = String(
      today.getMonth() + 1
    ).padStart(2, '0');

    const day = String(
      today.getDate()
    ).padStart(2, '0');

    return `${year}-${month}-${day}`;
  }

  goBack(): void {
    void this.router.navigate([
      '/parent/absences'
    ]);
  }
}