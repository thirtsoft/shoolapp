import { DatePipe, DecimalPipe, TitleCasePipe } from '@angular/common';
import { Component, DestroyRef, inject, OnInit, signal, TemplateRef, ViewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { ToastrService } from 'ngx-toastr';
import { firstValueFrom } from 'rxjs';
import { EtatLibelle } from '../../../../../core/constants/etat-libelle';
import { DetailsFacture } from '../../../../../core/models/comptabilite/details-facture';
import { DetailsLigneFacture } from '../../../../../core/models/comptabilite/details-ligne-facture';
import { RelanceCibleeRequest, RelanceCreationResponse, TypeRelance } from '../../../../../core/models/comptabilite/relance/relance-globale-request.model';
import { OrganizationMiniResponse } from '../../../../../core/models/onboarding/organization/organization-mini-response';
import { MoyenPaiement } from '../../../../../core/models/referentiels/moyen-paiement';
import { ParametresEtablissement } from '../../../../../core/models/referentiels/parametre-etablissement';
import { DateformatService } from '../../../../../core/services/date-format.service';
import { ConfigOrganizationService } from '../../../../administration/configorganization/services/configorganization.service';
import { ReferentielResourceService } from '../../../../administration/referentiel/service/referentiel-resource.service';
import { ReferentielService } from '../../../../administration/referentiel/service/referentiel.service';
import { ComptabiliteResourceService } from '../../../services/comptabilite-resource.service';

declare const pdfMake: any;


@Component({
  selector: 'app-details-facture',
  standalone: true,
  imports: [ReactiveFormsModule, FormsModule, RouterLink, DecimalPipe, DatePipe, TitleCasePipe],
  templateUrl: './details-facture.component.html',
  styleUrls: ['./details-facture.component.css']
})
export class DetailsFactureComponent implements OnInit {

  private readonly pdfColors = {
    navy: '#12386B',
    blue: '#2F6FB5',
    text: '#1F2A44',
    muted: '#6B7A90',
    softBg: '#EAF2FB',
    border: '#D6E4F2',
    waveLight: '#DCEBFA',
    white: '#FFFFFF',
    danger: '#B42318',
    success: '#027A48'
  };

  factureId!: number;

  detailsFacture?: DetailsFacture = {};

  title = 'Détails facture';

  detailEleve?: any;

  remisePourcent?: number;
  montantRemise: any;
  montantInitial: any;

  parametresEtablissement: ParametresEtablissement = {};

  libelleEtat = EtatLibelle;

  logoUrl = '';

  showPaiementModal = false;

  paiementForm!: FormGroup;

  moyenPayementList: MoyenPaiement[] = [];

  paiementActionLoading: number | null = null;
  paiementAction: 'confirm' | 'reject' | null = null;

  actionForm!: FormGroup;
  modalActionLabel: string = '';
  isMotifRequired: boolean = false;

  logoPreview: string | null = null;

  loading = signal(false);
  organizationData: OrganizationMiniResponse = {};
  error = signal('');

  relanceLoading = false;
  relanceForm!: FormGroup;

  showRegularisationMensualiteModal = false;
  showRegularisationServicesModal = false;
  regularisationLoading = false;

  ligneRegularisationSelectionnee?: DetailsLigneFacture;
  montantFinalRegularisationMensualite: number | null = null;
  motifRegularisationMensualite = '';

  lignesRegularisationServices: Array<{
    ligne: DetailsLigneFacture;
    selectionnee: boolean;
    montantFinal: number | null;
  }> = [];
  motifRegularisationServices = '';
  @ViewChild('relanceParentModal')
  relanceParentModal!: TemplateRef<any>;


  private readonly comptabiliteResource = inject(ComptabiliteResourceService);
  private readonly referentielService = inject(ReferentielService);
  private readonly activeRoute = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly dateFormat = inject(DateformatService);
  private readonly formBuilder = inject(FormBuilder);
  private readonly referentielResource = inject(ReferentielResourceService);
  private readonly toastService = inject(ToastrService);
  private readonly modalService = inject(NgbModal);
  private readonly organizationConfigService = inject(ConfigOrganizationService);
  private readonly destroyRef = inject(DestroyRef);

  readonly typesRelance = [
    {
      value: TypeRelance.ECHEANCE_DEPASSEE,
      label: 'Échéance dépassée'
    },
    {
      value: TypeRelance.PAIEMENT_EN_RETARD,
      label: 'Paiement en retard'
    },
    {
      value: TypeRelance.PAIEMENT_PARTIEL,
      label: 'Paiement partiel'
    }
  ];

  constructor() {
    this.factureId = Number(this.activeRoute.snapshot.params['id']);
    this.initPaiementForm();

  }

  ngOnInit(): void {
    this.loadOrganizationInfos();
    this.getMoyenPaiementList();
    this.initRelanceForm();

    if (this.factureId > 0) {
      this.getDetailsFacture(this.factureId);
      this.title = 'Détails d\'une facture';
    }
  }

  initRelanceForm(): void {
    this.relanceForm = this.formBuilder.group({
      type: [null, Validators.required],
      message: ['', [Validators.required, Validators.maxLength(5000)]]
    });
  }

  initActionForm(): void {
    this.actionForm = this.formBuilder.group({
      motif: ['']
    });
  }

  private loadOrganizationInfos(): void {
    const organizationUuid = localStorage.getItem('v2_organization_uuid');
    if (!organizationUuid) {
      this.error.set('Organisation non trouvée');
      this.loading.set(false);
      this.toastService.warning('Attention', 'Organisation non trouvée');
      return;
    }

    this.loading.set(true);
    this.organizationConfigService.getOrganizationConfigInfos(organizationUuid)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response: any) => {
          this.organizationData = response;
          this.loadLogo(this.organizationData);
          this.loading.set(false);
        },
        error: (error) => {
          console.error('Erreur chargement organisation:', error);
          this.toastService.error('Erreur', 'Impossible de charger les informations');
          this.loading.set(false);
        }
      });
  }

  private loadLogo(organization: OrganizationMiniResponse): void {

    this.logoPreview = null;

    if (!organization.logo?.available || !organization.logo.logoUuid) {
      return;
    }
    this.organizationConfigService.getLogoContent(organization.logo.logoUuid)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (blob: Blob) => {
          this.logoPreview = URL.createObjectURL(blob);
        },
        error: (error) => {
          console.error('Erreur lors du chargement du logo :', error);
          this.logoPreview = null;
        }
      });
  }

  getMoyenPaiementList(): void {
    this.referentielResource.getResourceList('moyenpaiement')
      ?.subscribe({
        next: (data: any) => {
          this.moyenPayementList = data ?? [];
        },
        error: (error) => {
          console.error(
            'Erreur lors du chargement des moyens de paiement :',
            error
          );
        }
      });
  }

  getParametresEtablissement(): void {
    this.referentielService.getParametresEtablissement()
      .subscribe({
        next: (config: ParametresEtablissement) => {
          this.parametresEtablissement = config;
        },
        error: (error) => {
          console.error(
            'Erreur chargement configuration établissement',
            error
          );
        }
      });
  }

  getDetailsFacture(factureId: number): void {
    this.comptabiliteResource.afficherDetailsResource('facture', factureId)
      .subscribe({
        next: (data: any) => {
          this.detailsFacture = data;
          this.detailEleve = this.detailsFacture?.eleve;
          this.remisePourcent = this.detailsFacture?.remise;
          const lignes = this.detailsFacture?.detailsLigneFactureDTOS ?? [];

          for (const ligne of lignes) {
            this.montantRemise = ligne.montantRemise;
            this.montantInitial = ligne.montantInitial;
          }
        },
        error: (error) => {
          console.error(
            'Erreur lors du chargement du détail de la facture :',
            error
          );

          this.toastService.error(
            'Erreur',
            error?.error?.message || 'Impossible de charger les détails de la facture.'
          );
        }
      });
  }

  peutRegulariserFacture(): boolean {
    return this.estFactureEnCours() && this.getPaiementsValides().length === 0;
  }

  private estFactureEnCours(): boolean {
    const etatFacture = this.normalizeEtatFacture(this.detailsFacture?.etat);
    const etatEnCours = this.normalizeEtatFacture(
      this.libelleEtat.LIBELLE_ETAT_ENCOURS
    );

    return etatFacture === etatEnCours || etatFacture === 'EN COURS';
  }

  private normalizeEtatFacture(etat: string | undefined): string {
    return String(etat ?? '')
      .trim()
      .toUpperCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[_-]+/g, ' ')
      .replace(/\s+/g, ' ');
  }

  getMontantInitialLigne(ligne: DetailsLigneFacture): number {
    return Number(ligne?.montantInitial ?? 0);
  }

  getMontantActuelLigne(ligne: DetailsLigneFacture): number {
    return Number(ligne?.montantRemise ?? 0);
  }

  isMensualite(ligne: DetailsLigneFacture): boolean {
    return String(ligne?.typeServiceOffertDTO?.libelle ?? '').trim().toLowerCase() === 'mensualité';
  }

  peutRegulariserLigne(ligne: DetailsLigneFacture): boolean {
    const initial = this.getMontantInitialLigne(ligne);
    const actuel = this.getMontantActuelLigne(ligne);
    return this.peutRegulariserFacture() && initial > 0 && actuel > 0 && actuel <= initial;
  }

  peutRegulariserMensualite(ligne: DetailsLigneFacture): boolean {
    return this.isMensualite(ligne) && this.peutRegulariserLigne(ligne);
  }

  getLignesRegularisables(): DetailsLigneFacture[] {
    return (this.detailsFacture?.detailsLigneFactureDTOS ?? []).filter((ligne) => this.peutRegulariserLigne(ligne));
  }

  peutRegulariserServices(): boolean {
    return this.getLignesRegularisables().length > 0;
  }

  ouvrirRegularisationMensualite(ligne: DetailsLigneFacture): void {
    if (!this.peutRegulariserMensualite(ligne)) return;
    this.ligneRegularisationSelectionnee = ligne;
    this.montantFinalRegularisationMensualite = this.getMontantActuelLigne(ligne);
    this.motifRegularisationMensualite = '';
    this.showRegularisationMensualiteModal = true;
  }

  fermerRegularisationMensualite(): void {
    if (this.regularisationLoading) return;
    this.showRegularisationMensualiteModal = false;
    this.ligneRegularisationSelectionnee = undefined;
    this.montantFinalRegularisationMensualite = null;
    this.motifRegularisationMensualite = '';
  }

  ouvrirRegularisationServices(): void {
    if (!this.peutRegulariserServices()) return;
    this.lignesRegularisationServices = this.getLignesRegularisables().map((ligne) => ({ ligne, selectionnee: false, montantFinal: this.getMontantActuelLigne(ligne) }));
    this.motifRegularisationServices = '';
    this.showRegularisationServicesModal = true;
  }

  fermerRegularisationServices(): void {
    if (this.regularisationLoading) return;
    this.showRegularisationServicesModal = false;
    this.lignesRegularisationServices = [];
    this.motifRegularisationServices = '';
  }

  toggleSelectionRegularisationService(index: number): void {
    const item = this.lignesRegularisationServices[index];
    if (item) item.selectionnee = !item.selectionnee;
  }

  getLignesServicesSelectionnees() {
    return this.lignesRegularisationServices.filter((item) => item.selectionnee);
  }

  isMontantFinalRegularisationMensualiteValide(): boolean {
    const ligne = this.ligneRegularisationSelectionnee;
    const montantFinal = Number(this.montantFinalRegularisationMensualite);
    if (!ligne || !Number.isFinite(montantFinal)) return false;
    const actuel = this.getMontantActuelLigne(ligne);
    const initial = this.getMontantInitialLigne(ligne);
    return montantFinal >= 0 && montantFinal <= initial && montantFinal < actuel;
  }

  regulariserRemiseMensualite(): void {
    const ligne = this.ligneRegularisationSelectionnee;
    const motif = this.motifRegularisationMensualite.trim();
    if (!ligne || !this.peutRegulariserMensualite(ligne)) return;
    if (!this.isMontantFinalRegularisationMensualiteValide()) {
      this.toastService.warning('Attention', 'Le nouveau montant doit être inférieur au montant actuel et inférieur ou égal au montant initial.');
      return;
    }
    if (!motif || motif.length > 500) {
      this.toastService.warning('Attention', 'Le motif de régularisation est obligatoire et ne doit pas dépasser 500 caractères.');
      return;
    }
    this.regularisationLoading = true;
    this.comptabiliteResource.regulariserRemiseFacture(this.factureId, { ligneFactureId: Number(ligne.id), montantFinal: Number(this.montantFinalRegularisationMensualite), motifRegularisation: motif }).subscribe({
      next: (response: any) => {
        this.regularisationLoading = false;
        if (response?.success === false) { this.toastService.error('Erreur', response?.message || 'La régularisation de la remise a échoué.'); return; }
        this.toastService.success('Succès', response?.message || 'La remise de la mensualité a été régularisée avec succès.');
        this.fermerRegularisationMensualite();
        this.getDetailsFacture(this.factureId);
      },
      error: (error) => {
        this.regularisationLoading = false;
        this.toastService.error('Erreur', error?.error?.message || 'Impossible de régulariser la remise de la mensualité.');
      }
    });
  }

  isLigneServiceRegularisationValide(item: { ligne: DetailsLigneFacture; selectionnee: boolean; montantFinal: number | null }): boolean {
    if (!item.selectionnee) return true;
    const montantFinal = Number(item.montantFinal);
    const actuel = this.getMontantActuelLigne(item.ligne);
    const initial = this.getMontantInitialLigne(item.ligne);
    return Number.isFinite(montantFinal) && montantFinal >= 0 && montantFinal <= initial && montantFinal < actuel;
  }

  peutSoumettreRegularisationServices(): boolean {
    const selectionnees = this.getLignesServicesSelectionnees();
    return !this.regularisationLoading
      && selectionnees.length > 0
      && selectionnees.every((item) => this.isLigneServiceRegularisationValide(item))
      && !!this.motifRegularisationServices.trim();
  }

  regulariserRemiseServices(): void {
    const lignesSelectionnees = this.getLignesServicesSelectionnees();
    const motif = this.motifRegularisationServices.trim();
    if (!this.peutRegulariserServices()) return;
    if (lignesSelectionnees.length === 0) { this.toastService.warning('Attention', 'Veuillez sélectionner au moins un service à régulariser.'); return; }
    if (lignesSelectionnees.some((item) => !this.isLigneServiceRegularisationValide(item))) { this.toastService.warning('Attention', 'Chaque nouveau montant doit être inférieur au montant actuel et inférieur ou égal au montant initial.'); return; }
    if (!motif || motif.length > 500) { this.toastService.warning('Attention', 'Le motif de régularisation est obligatoire et ne doit pas dépasser 500 caractères.'); return; }
    this.regularisationLoading = true;
    this.comptabiliteResource.regulariserRemiseServicesFacture(this.factureId, {
      lignes: lignesSelectionnees.map((item) => ({ ligneFactureId: Number(item.ligne.id), montantFinal: Number(item.montantFinal) })),
      motifRegularisation: motif
    }).subscribe({
      next: (response: any) => {
        this.regularisationLoading = false;
        if (response?.success === false) { this.toastService.error('Erreur', response?.message || 'La régularisation des remises a échoué.'); return; }
        this.toastService.success('Succès', response?.message || 'Les remises ont été régularisées avec succès.');
        this.fermerRegularisationServices();
        this.getDetailsFacture(this.factureId);
      },
      error: (error) => {
        this.regularisationLoading = false;
        this.toastService.error('Erreur', error?.error?.message || 'Impossible de régulariser les remises sélectionnées.');
      }
    });
  }

  getAllTarifs(): any[] {
    let tarifs: any[] = [];
    const lignes = this.detailsFacture?.detailsLigneFactureDTOS ?? [];
    lignes.forEach((detail: DetailsLigneFacture) => {
      if (
        detail?.typeServiceOffertDTO &&
        detail.typeServiceOffertDTO.listTarifDTOList
      ) {
        tarifs = tarifs.concat(
          detail.typeServiceOffertDTO.listTarifDTOList
        );
      }
    });

    return tarifs;
  }

  getTotalTarifsDisponibles(): number {
    let total = 0;
    const lignes = this.detailsFacture?.detailsLigneFactureDTOS ?? [];
    lignes.forEach((detail) => {
      if (detail.typeServiceOffertDTO?.listTarifDTOList) {
        detail.typeServiceOffertDTO.listTarifDTOList.forEach(
          (tarif) => {
            total += Number(tarif.montant || 0);
          }
        );
      }
    });

    return total;
  }

  formatMontant(value: number | null | undefined): string {
    return `${value?.toString()} FCFA`;
  }

  getMontantDejaPaye(): number {
    return Number(this.detailsFacture?.montantPayement || 0);
  }

  getMontantRestantFacture(): number {
    const montantFacture = Number(this.detailsFacture?.montant || 0);
    const montantPaye = this.getMontantDejaPaye();
    return Math.max(0, montantFacture - montantPaye);
  }

  /*   peutEnregistrerPaiement(): boolean {
      return (this.getMontantRestantFacture() > 0 &&
        (
          this.detailsFacture?.etat ===
          this.libelleEtat.LIBELLE_ETAT_ENCOURS ||
          this.detailsFacture?.etat ===
          this.libelleEtat.LIBELLE_ETAT_PAYEE_PARTIELLE
        )
      );
    } */

  peutEnregistrerPaiement(): boolean {
    const etatValide =
      this.detailsFacture?.etat === this.libelleEtat.LIBELLE_ETAT_ENCOURS ||
      this.detailsFacture?.etat === this.libelleEtat.LIBELLE_ETAT_PAYEE_PARTIELLE;

    return Boolean(this.detailsFacture) && this.getMontantRestantFacture() >= 0 && etatValide;
  }

  initPaiementForm(): void {
    this.paiementForm = this.formBuilder.group({
      facture: [null, Validators.required],
      moyenPaiement: ['', Validators.required],
      montant: ['', [Validators.required, Validators.min(0.01)]],
      reference: ['']
    });
  }

  isMontantValide(): boolean {
    const montant = Number(this.paiementForm.get('montant')?.value || 0);
    const reste = this.getMontantRestantFacture();
    return (montant >= 0 && montant <= reste);
  }

  getMontantRestantLabel(): string {
    const reste = this.getMontantRestantFacture();
    if (reste === 0) {
      return 'Facture entièrement payée';
    }
    return `${reste.toLocaleString('fr-FR')} FCFA`;
  }

  openPaiementModal(): void {
    if (!this.peutEnregistrerPaiement()) {
      return;
    }

    this.getMoyenPaiementList();

    this.showPaiementModal = true;

    this.paiementForm.reset();

    this.paiementForm.patchValue({
      facture: this.detailsFacture?.id,
      moyenPaiement: '',
      montant: this.getMontantRestantFacture(),
      reference: ''
    });
  }

  closePaiementModal(): void {
    this.showPaiementModal = false;
  }

  enregistrerUnPaiement(): void {
    if (this.paiementForm.invalid) {
      this.paiementForm.markAllAsTouched();
      this.toastService.warning(
        'Attention',
        'Veuillez renseigner les informations obligatoires.'
      );

      return;
    }

    const montantRecu = Number(this.paiementForm.get('montant')?.value || 0);
    const montantRestant = this.getMontantRestantFacture();

    if (montantRecu < 0) {
      this.toastService.warning('Attention', 'Veuillez saisir un montant valide.');
      return;
    }

    if (montantRecu > montantRestant) {
      this.toastService.warning(
        'Attention',
        `Le montant ne peut pas dépasser le reste à payer de ${montantRestant.toLocaleString('fr-FR')} FCFA.`
      );
      return;
    }

    const payload = {
      typePaiement: 'FACTURE',
      facture: this.detailsFacture?.id,
      montant: montantRecu,
      moyenPaiement: this.paiementForm.get('moyenPaiement')?.value,
      reference: this.paiementForm.get('reference')?.value?.trim() || null
    };

    this.comptabiliteResource.creerUneRessource('payement', payload)
      .subscribe({
        next: (data) => {
          if (data.statut === 'OK') {
            this.toastService.success(
              'Succès',
              'Le paiement a été enregistré avec succès.'
            );

            this.closePaiementModal();
            this.getDetailsFacture(this.factureId);
          } else {
            this.toastService.error(
              'Erreur',
              data.message || 'Erreur lors de l\'enregistrement du paiement.'
            );
          }
        },

        error: (error) => {
          console.error('Erreur paiement :', error);

          this.toastService.error(
            'Erreur',
            error?.error?.message || 'Erreur lors de l\'enregistrement du paiement.'
          );
        }
      });
  }

  getTotalMontantFacture(): string {
    const total = (this.detailsFacture?.detailsLigneFactureDTOS ?? [])
      .reduce(
        (sum, ligne) =>
          sum +
          Number(ligne.montantRemise ?? ligne.montantInitial ?? 0),
        0
      );

    return `${total.toLocaleString('fr-FR')} FCFA`;
  }

  getStatusClass(status: string | undefined): string {
    switch (status) {
      case 'PAYÉ':
      case 'PAYE':
        return 'status-paid';

      case 'EN_ATTENTE':
      case 'ATTENTE':
        return 'status-pending';

      case 'IMPAYÉ':
      case 'IMPAYE':
        return 'status-overdue';

      case 'PAYÉE PARTIELLE':
      case 'PAYEE_PARTIELLE':
        return 'status-partial';

      default:
        return 'status-pending';
    }
  }

  peutRelancerParent(): boolean {
    const montantRestant = this.getMontantRestantFacture();
    const montantDejaPaye = this.getMontantDejaPaye();

    return montantRestant > 0 && montantDejaPaye >= 0;
  }

  getTypeRelance(): TypeRelance {
    const montantRestant = this.getMontantRestantFacture();
    const montantDejaPaye = this.getMontantDejaPaye();
    if (montantDejaPaye > 0 && montantRestant > 0) {
      return TypeRelance.PAIEMENT_PARTIEL;
    }
    return TypeRelance.ECHEANCE_DEPASSEE;
  }

  ouvrirRelanceParent(): void {
    if (!this.peutRelancerParent() || this.relanceLoading) {
      return;
    }

    const factureId = this.detailsFacture?.id;

    if (!factureId) {
      this.toastService.error(
        'Erreur',
        'Impossible de déterminer la facture à relancer.'
      );
      return;
    }

    const montantRestant = this.getMontantRestantFacture();

    const message = this.construireMessageRelance(montantRestant);

    this.relanceForm.reset({
      type: null,
      message
    });

    this.modalService.open(this.relanceParentModal, {
      centered: true,
      backdrop: 'static',
      size: 'lg'
    }).result.then(
      (result) => {
        if (result === 'confirm') {
          this.creerRelanceParent();
        }
      },
      () => { }
    );
  }

  private construireMessageRelance(montantRestant: number): string {
    const numeroFacture = this.detailsFacture?.numeroFacture ?? '';
    const libelleEtablissement = this.organizationData?.libelle ?? '';

    return `Bonjour,

    Nous vous informons que la facture ${numeroFacture} présente actuellement un solde restant de ${montantRestant.toLocaleString('fr-FR')} FCFA.

    Nous vous remercions de bien vouloir procéder à la régularisation de votre situation auprès de l'administration de l'établissement.

    Pour toute question concernant votre situation, nous vous invitons à contacter l'administration de l'établissement.

    Nous vous remercions pour votre compréhension.

    Cordialement,
    ${libelleEtablissement}`;
  }

  creerRelanceParent(): void {
    if (this.relanceForm.invalid || this.relanceLoading) {
      this.relanceForm.markAllAsTouched();
      return;
    }

    const factureId = this.detailsFacture?.id;

    if (!factureId) {
      this.toastService.error(
        'Erreur',
        'Impossible de déterminer la facture à relancer.'
      );
      return;
    }

    const payload: RelanceCibleeRequest = {
      factureId,
      type: this.relanceForm.get('type')?.value,
      message: this.relanceForm.get('message')?.value?.trim()
    };

    this.relanceLoading = true;

    this.comptabiliteResource
      .creerRelanceCiblee(payload)
      .subscribe({
        next: (response: RelanceCreationResponse) => {
          this.relanceLoading = false;

          this.toastService.success(
            'Succès',
            `La relance ${response.code} a été créée avec succès.`
          );
        },
        error: (error) => {
          this.relanceLoading = false;

          this.toastService.error(
            'Erreur',
            error?.error?.message || 'Impossible de créer la relance.'
          );
        }
      });
  }

  private normalizePaiementStatus(status: string | undefined): string {
    if (!status) {
      return '';
    }

    return status
      .trim()
      .toUpperCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
  }

  isPaiementEnAttente(status: string | undefined): boolean {
    return [
      'A CONFIRMEE',
      'A CONFIRMER',
      'A_CONFIRMEE',
      'A_CONFIRMER'
    ].includes(this.normalizePaiementStatus(status));
  }

  getPaiementStatusClass(status: string | undefined): string {
    const normalizedStatus = this.normalizePaiementStatus(status);

    switch (normalizedStatus) {
      case 'VALIDEE':
      case 'VALIDÉE':
        return 'status-success';

      case 'A CONFIRMEE':
      case 'A CONFIRMER':
      case 'A_CONFIRMEE':
      case 'A_CONFIRMER':
        return 'status-warning';

      case 'REJETEE':
      case 'REJETÉE':
        return 'status-danger';

      case 'ANNULEE':
      case 'ANNULLÉE':
        return 'status-secondary';

      default:
        return 'status-default';
    }
  }

  getMoisName(mois: number): string {
    const moisNames = [
      'Janvier',
      'Février',
      'Mars',
      'Avril',
      'Mai',
      'Juin',
      'Juillet',
      'Août',
      'Septembre',
      'Octobre',
      'Novembre',
      'Décembre'
    ];

    return moisNames[mois - 1] || '';
  }

  getTotalFinal(): number {
    let total = this.detailsFacture?.montant || 0;

    if (
      this.remisePourcent &&
      this.remisePourcent > 0
    ) {
      total = total * (1 - this.remisePourcent / 100);
    }

    return total;
  }

  openPaiementActionModal(content: any, paiement: any, action: 'confirmer' | 'rejeter'): void {
    this.modalActionLabel = action;
    this.isMotifRequired = action === 'rejeter';

    if (!this.actionForm) {
      this.initActionForm();
    }

    const motifControl = this.actionForm.get('motif');

    this.actionForm.reset();

    if (this.isMotifRequired) {
      motifControl?.setValidators([Validators.required, Validators.maxLength(95)]);
    } else {
      motifControl?.clearValidators();
    }

    motifControl?.updateValueAndValidity();
    this.actionForm.reset();

    this.modalService.open(content, {
      centered: true,
      backdrop: 'static',
      size: 'md'
    }).result.then(
      (result) => {

        if (result !== 'confirm') {
          return;
        }

        if (action === 'confirmer') {
          this.confirmerPaiement(paiement);
          return;
        }
        const motif = this.actionForm.get('motif')?.value?.trim();
        this.rejeterPaiement(paiement, motif);
      },
      () => { }
    );
  }

  confirmerPaiement(paiement: any): void {
    this.comptabiliteResource.confirmerPaiement(paiement.id).subscribe({
      next: () => {
        this.toastService.success('Succès', 'Le paiement a été confirmé avec succès.');

        this.getDetailsFacture(this.factureId);
      },
      error: (error: any) => {
        this.toastService.error(
          'Erreur',
          error.error?.message || 'Impossible de confirmer le paiement.'
        );
      }
    });
  }

  rejeterPaiement(paiement: any, motif: string): void {
    this.comptabiliteResource.rejeterPaiement(paiement.id, motif)
      .subscribe({
        next: () => {
          this.toastService.success('Succès', 'Le paiement a été rejeté avec succès.');
          this.getDetailsFacture(this.factureId);
        },
        error: (error: any) => {
          this.toastService.error(
            'Erreur',
            error.error?.message || 'Impossible de rejeter le paiement.'
          );
        }
      });
  }

  private async getOrganizationLogoBase64(): Promise<string | null> {
    const logoUuid = this.organizationData?.logo?.logoUuid;
    if (!this.organizationData?.logo?.available || !logoUuid) {
      return null;
    }

    try {
      const blob = await firstValueFrom(this.organizationConfigService.getLogoContent(logoUuid));

      return await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => {
          resolve(reader.result as string);
        };
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      });

    } catch (error) {
      console.error(
        'Impossible de récupérer le logo de l’organisation pour le PDF :',
        error
      );
      return null;
    }
  }

  private async getScoolliLogoBase64(): Promise<string | null> {
    try {
      const response = await fetch('/scoolli-logo.png');
      if (!response.ok) {
        return null;
      }

      const blob = await response.blob();

      return await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();

        reader.onloadend = () => {
          resolve(reader.result as string);
        };

        reader.onerror = reject;

        reader.readAsDataURL(blob);
      });
    } catch (error) {
      console.error('Impossible de charger le logo Scoolli :', error);
      return null;
    }
  }

  async imprimerFacture(): Promise<void> {
    const document = await this.getDocumentFicheFacture();
    pdfMake.createPdf(document).print();
  }

  async DownloadPdf(): Promise<void> {
    const document = await this.getDocumentFicheFacture();
    pdfMake.createPdf(document).download(`${this.detailsFacture?.numeroFacture || 'facture'}.pdf`);
  }

  private getPaiementsValides(): any[] {
    return (this.detailsFacture?.paiements ?? []).filter(
      (paiement: any) => {
        const etat = String(paiement?.etat || '')
          .trim()
          .toUpperCase()
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '');

        return etat === 'VALIDEE' || etat === 'VALIDÉE';
      }
    );
  }

  private buildWave(pageWidth: number, pageHeight: number): any[] {
    const c = this.pdfColors;
    const makeWave = (amp: number, base: number, phase: number, color: string) => {
      const pts: { x: number; y: number }[] = [{ x: 0, y: pageHeight }];
      for (let x = 0; x <= pageWidth; x += 8) {
        pts.push({
          x,
          y: pageHeight - base - amp * Math.sin((x / pageWidth) * Math.PI * 1.2 + phase)
        });
      }
      pts.push({ x: pageWidth, y: pageHeight });
      return { type: 'polyline', closePath: true, color, points: pts };
    };

    return [
      makeWave(9, 24, 0.4, c.waveLight),
      makeWave(7, 10, 0.2, c.blue)
    ];
  }

  async getDocumentFicheFacture(): Promise<any> {
    const c = this.pdfColors;

    const facture = this.detailsFacture;
    const lignes = facture?.detailsLigneFactureDTOS ?? [];
    const paiements = facture?.paiements ?? [];
    const etablissement = this.organizationData;
    const eleve = facture?.eleve;

    const organizationLogoBase64 = await this.getOrganizationLogoBase64();
    const logo = organizationLogoBase64 ?? await this.getScoolliLogoBase64();

    const montantTotal = Number(facture?.montant || 0);
    const montantPaye = this.getMontantDejaPaye();
    const montantRestant = this.getMontantRestantFacture();
    const remise = Number(facture?.remise || 0);

    const nomEleve = `${eleve?.prenom || ''} ${eleve?.nom || ''}`.trim();
    const periode = [facture?.mois, facture?.annee].filter(Boolean).join(' ');
    const dateEmission = facture?.dateFacture ? facture.dateFacture : '—';

    const sousTotal = lignes.reduce(
      (sum: number, l: DetailsLigneFacture) => sum + Number(l.montantInitial ?? l.montantRemise ?? 0),
      0
    );
    const montantRemiseTotal = Math.max(sousTotal - montantTotal, 0);

    const headerLeft: any[] = [];
    if (logo) {
      headerLeft.push({ image: logo, width: 95, margin: [0, 0, 0, 4] });
    }
    if (!organizationLogoBase64 || !logo) {
      headerLeft.push({
        text: etablissement?.libelle || 'ÉTABLISSEMENT SCOLAIRE',
        fontSize: 16, bold: true, color: c.navy
      });
    }

    const headerRight: any[] = [
      {
        text: etablissement?.libelle || 'Établissement Scolaire',
        fontSize: 10.5, bold: true, color: c.navy, margin: [0, 0, 0, 4]
      }
    ];
    if (etablissement?.adresse) {
      headerRight.push({ text: etablissement.adresse, fontSize: 8.5, color: c.text, margin: [0, 0, 0, 2] });
    }
    if (etablissement?.telephone) {
      headerRight.push({ text: `Tél. : ${etablissement.telephone}`, fontSize: 8.5, color: c.text, margin: [0, 0, 0, 2] });
    }
    if (etablissement?.email) {
      headerRight.push({ text: `Email : ${etablissement.email}`, fontSize: 8.5, color: c.text, margin: [0, 0, 0, 2] });
    }

    const infoLine = (label: string, value: string) => ({
      columns: [
        { text: label, width: 82, fontSize: 9, bold: true, color: c.navy },
        { text: ':', width: 10, fontSize: 9, color: c.navy },
        { text: value, width: '*', fontSize: 9, color: c.text }
      ],
      margin: [0, 0, 0, 6]
    });

    const clientStack: any[] = [
      { text: 'Élève', fontSize: 11, bold: true, color: c.navy, margin: [0, 0, 0, 8] },
      { text: nomEleve || '—', fontSize: 9.5, bold: true, color: c.navy, margin: [0, 0, 0, 4] }
    ];
    if (eleve?.matricule) {
      clientStack.push({ text: `Matricule : ${eleve.matricule}`, fontSize: 8.5, color: c.text, margin: [0, 0, 0, 2] });
    }
    if (eleve?.dateNaissance) {
      clientStack.push({
        text: `Né(e) le : ${this.dateFormat.formatDate(eleve.dateNaissance)}`,
        fontSize: 8.5, color: c.text, margin: [0, 0, 0, 2]
      });
    }
    if (periode) {
      clientStack.push({ text: `Période : ${periode}`, fontSize: 8.5, color: c.text });
    }

    // ---- TABLEAU DES LIGNES ------------------------------------------------
    const th = (text: string, alignment: string, extra: any = {}) => ({
      text, alignment, fontSize: 8.5, bold: true, color: c.white,
      fillColor: c.navy, margin: [8, 7, 8, 7], ...extra
    });

    const invoiceRows = lignes.map((ligne: DetailsLigneFacture) => {
      const initial = Number(ligne.montantInitial ?? ligne.montantRemise ?? 0);
      const net = Number(ligne.montantRemise ?? ligne.montantInitial ?? 0);

      return [
        {
          stack: [
            { text: ligne.typeServiceOffertDTO?.libelle || 'Service scolaire', fontSize: 8.5, bold: true, color: c.navy },
            ...(periode ? [{ text: `(${periode})`, fontSize: 8, color: c.muted, margin: [0, 2, 0, 0] }] : [])
          ],
          margin: [8, 8, 8, 8]
        },
        { text: '1', alignment: 'center', fontSize: 9, color: c.text, margin: [0, 8, 0, 8] },
        { text: this.formatMontant(initial), alignment: 'right', fontSize: 9, color: c.text, margin: [8, 8, 8, 8] },
        { text: this.formatMontant(net), alignment: 'right', fontSize: 9, color: c.text, margin: [8, 8, 8, 8] }
      ];
    });

    // ---- TOTAUX ------------------------------------------------------------
    const totalsBody: any[] = [
      [
        { text: 'Sous-total', fontSize: 9, bold: true, color: c.navy, fillColor: c.softBg, margin: [10, 7, 0, 7] },
        { text: this.formatMontant(sousTotal), fontSize: 9, alignment: 'right', color: c.text, fillColor: c.softBg, margin: [0, 7, 10, 7] }
      ]
    ];
    if (remise > 0) {
      totalsBody.push([
        { text: `Remise (${remise}%)`, fontSize: 9, bold: true, color: c.navy, fillColor: c.softBg, margin: [10, 7, 0, 7] },
        { text: `- ${this.formatMontant(montantRemiseTotal)}`, fontSize: 9, alignment: 'right', color: c.text, fillColor: c.softBg, margin: [0, 7, 10, 7] }
      ]);
    }
    totalsBody.push([
      { text: 'Total à payer', fontSize: 11, bold: true, color: c.white, fillColor: c.navy, margin: [10, 9, 0, 9] },
      { text: this.formatMontant(montantTotal), fontSize: 11, bold: true, alignment: 'right', color: c.white, fillColor: c.navy, margin: [0, 9, 10, 9] }
    ]);
    totalsBody.push([
      { text: 'Déjà payé', fontSize: 9, bold: true, color: c.navy, fillColor: c.softBg, margin: [10, 7, 0, 7] },
      { text: this.formatMontant(montantPaye), fontSize: 9, alignment: 'right', color: c.text, fillColor: c.softBg, margin: [0, 7, 10, 7] }
    ]);
    totalsBody.push([
      { text: 'Reste à payer', fontSize: 9.5, bold: true, color: montantRestant > 0 ? c.danger : c.success, fillColor: c.softBg, margin: [10, 7, 0, 7] },
      { text: this.formatMontant(montantRestant), fontSize: 9.5, bold: true, alignment: 'right', color: montantRestant > 0 ? c.danger : c.success, fillColor: c.softBg, margin: [0, 7, 10, 7] }
    ]);

    // ---- HISTORIQUE DES PAIEMENTS -----------------------------------------
    const pth = (text: string, alignment = 'left') => ({
      text, alignment, fontSize: 7.5, bold: true, color: c.navy, margin: [0, 0, 0, 4]
    });

    const paymentBlock: any[] = [
      { text: 'Historique des paiements', fontSize: 10.5, bold: true, color: c.navy, margin: [0, 0, 0, 8] }
    ];

    if (paiements.length > 0) {
      paymentBlock.push({
        table: {
          widths: [55, 55, '*', 62],
          headerRows: 1,
          body: [
            [pth('N° REÇU'), pth('DATE'), pth('MOYEN'), pth('MONTANT', 'right')],
            ...paiements.map((p: any) => [
              { text: p.numeroRecu || '—', fontSize: 8, color: c.text, margin: [0, 4, 0, 4] },
              { text: p.datePaiement ? this.dateFormat.formatDate(p.datePaiement) : '—', fontSize: 8, color: c.muted, margin: [0, 4, 0, 4] },
              { text: p.moyenPaiement || '—', fontSize: 8, color: c.text, margin: [0, 4, 0, 4] },
              { text: this.formatMontant(p.montant), fontSize: 8, bold: true, alignment: 'right', color: c.navy, margin: [0, 4, 0, 4] }
            ])
          ]
        },
        layout: {
          hLineWidth: (i: number) => (i === 0 ? 0 : 0.5),
          vLineWidth: () => 0,
          hLineColor: () => c.border,
          paddingLeft: () => 0, paddingRight: () => 0, paddingTop: () => 0, paddingBottom: () => 0
        }
      });
    } else {
      paymentBlock.push({ text: 'Aucun paiement enregistré pour le moment.', fontSize: 8.5, color: c.muted });
    }

    const infoBox = {
      table: {
widths: ['*'],
        body: [[
          {
            fillColor: c.softBg,
            margin: [12, 10, 12, 10],
            stack: [
              { text: 'Informations complémentaires', fontSize: 9.5, bold: true, color: c.blue, margin: [0, 0, 0, 6] },
              {
                text: `Statut de la facture : ${facture?.etat || '—'}.\n` +
                  'Cette facture est émise conformément aux conditions générales de l\'établissement. ' +
                  'En cas de question, n\'hésitez pas à nous contacter' +
                  (etablissement?.telephone ? ` au ${etablissement.telephone}.` : '.'),
                fontSize: 8.5, color: c.text, lineHeight: 1.3
              }
            ]
          }
        ]]
      },
      layout: 'noBorders'
    };

    // ---- DOCUMENT ----------------------------------------------------------
    return {
      pageSize: 'A4',
      pageMargins: [40, 36, 40, 75],

      background: (_currentPage: number, pageSize: any) => ({
        canvas: this.buildWave(pageSize.width, pageSize.height)
      }),

      content: [
        // En-tête
        {
          columns: [
            { width: '*', stack: headerLeft },
            { width: 190, stack: headerRight }
          ],
          columnGap: 20,
          margin: [0, 0, 0, 14]
        },
        {
          canvas: [{ type: 'line', x1: 0, y1: 0, x2: 515, y2: 0, lineWidth: 1, lineColor: c.blue }],
          margin: [0, 0, 0, 26]
        },

        // Titre + client
        {
          columns: [
            {
              width: '*',
              stack: [
                { text: 'FACTURE', fontSize: 30, bold: true, color: c.navy, margin: [0, 0, 0, 6] },
                {
                  text: facture?.numeroFacture ? `N° ${facture.numeroFacture}` : '',
                  fontSize: 13, bold: true, color: c.muted, margin: [0, 0, 0, 14]
                },
                infoLine('Date d\'émission', dateEmission.toString()),
                infoLine('Statut', facture?.etat || '—')
              ]
            },
            {
              width: 235,
              table: {
                widths: ['*'],
                body: [[{ fillColor: c.softBg, margin: [14, 12, 14, 12], stack: clientStack }]]
              },
              layout: 'noBorders'
            }
          ],
          columnGap: 20,
          margin: [0, 0, 0, 26]
        },

        // Tableau des lignes
        {
          table: {
            widths: ['*', 55, 85, 90],
            headerRows: 1,
            body: [
              [th('Description', 'left'), th('Quantité', 'center'), th('Prix unitaire', 'right'), th('Montant', 'right')],
              ...invoiceRows
            ]
          },
          layout: {
            hLineWidth: (i: number, node: any) => (i === 0 || i === 1 ? 0 : 0.6),
            vLineWidth: () => 0,
            hLineColor: () => c.border,
            paddingLeft: () => 0, paddingRight: () => 0, paddingTop: () => 0, paddingBottom: () => 0
          },
          margin: [0, 0, 0, 14]
        },

        // Totaux
        {
          columns: [
            { width: '*', text: '' },
            {
              width: 235,
              table: { widths: ['*', 'auto'], body: totalsBody },
              layout: 'noBorders'
            }
          ],
          margin: [0, 0, 0, 26]
        },

        // Paiements + infos complémentaires
        {
          columns: [
            { width: 255, stack: paymentBlock },
            { width: '*', stack: [infoBox] }
          ],
          columnGap: 25,
          margin: [0, 0, 0, 24],
          unbreakable: true
        },

        // Remerciement + signature
        {
          columns: [
            {
              width: '*',
              stack: [
                { text: 'Merci pour votre confiance !', fontSize: 10.5, bold: true, color: c.navy, margin: [0, 0, 0, 3] },
                { text: `L'équipe ${etablissement?.libelle || ''}`.trim(), fontSize: 8.5, italics: true, color: c.navy }
              ]
            },
            {
              width: 170,
              stack: [
                { text: 'Signature / Cachet', fontSize: 8, color: c.muted, alignment: 'center', margin: [0, 0, 0, 34] },
                { canvas: [{ type: 'line', x1: 20, y1: 0, x2: 150, y2: 0, lineWidth: 0.6, lineColor: c.muted }] }
              ]
            }
          ],
          unbreakable: true
        }
      ],

      footer: (currentPage: number, pageCount: number) => ({
        margin: [40, 0, 40, 0],
        stack: [
          {
            columns: [
              { text: 'Document généré avec Scoolli · scoolli.com', fontSize: 7, color: c.navy, alignment: 'left' },
              { text: `Page ${currentPage} / ${pageCount}`, fontSize: 7, color: c.navy, alignment: 'right' }
            ],
            margin: [0, 0, 0, 2]
          },
          {
            text: 'Une solution Wokite Technologies & Innovation',
            fontSize: 6.5, color: c.navy, alignment: 'center'
          }
        ]
      })
    };
  }


  goBack(): void {
    void this.router.navigate(['admin/comptabilite/facture']);
  }
}
