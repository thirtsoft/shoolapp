import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { ConfigOrganizationService } from '../../../../configorganization/services/configorganization.service';
import { SharedResourceService } from '../../../../../../core/services/shared-resource.service';
import { OrganizationMiniResponse } from '../../../../../../core/models/onboarding/organization/organization-mini-response';


declare const pdfMake: any;

@Injectable({
  providedIn: 'root'
})
export class BulletinPdfService {

  private readonly sharedResourceService = inject(SharedResourceService);
  private readonly organizationConfigService = inject(ConfigOrganizationService);

  private organizationData: OrganizationMiniResponse | null = null;

  async generer(bulletinId: number): Promise<void> {
  if (!bulletinId) {
    console.error('Bulletin ID manquant');
    return;
  }

  try {
    const details = await firstValueFrom(
      this.sharedResourceService.afficherDetailsResource(
        'bulletin',
        bulletinId
      )
    );

    console.log('DETAILS BULLETIN V2 :', details);

    if (!details) {
      console.error('Aucun détail de bulletin retourné.');
      return;
    }

    /*
     * Le chargement de l'organisation ne doit jamais empêcher
     * la génération du bulletin.
     */
    try {
      this.organizationData = await this.chargerOrganization();
      console.log(
        'ORGANISATION PDF :',
        this.organizationData
      );
    } catch (error) {
      console.error(
        'Erreur chargement organisation, génération du PDF poursuivie :',
        error
      );

      this.organizationData = null;
    }

    const documentDefinition =
      await this.construireDocumentSelonBulletin(details);

    console.log(
      'DOCUMENT PDF :',
      documentDefinition
    );

    if (!documentDefinition) {
      console.error(
        'Aucune définition de document PDF générée.'
      );
      return;
    }

    this.ouvrirPdf(documentDefinition);

  } catch (error) {
    console.error(
      'ERREUR GENERATION BULLETIN PDF :',
      error
    );
  }
}
  
  // ============================================================
  // ORGANISATION
  // ============================================================

  private async chargerOrganization(): Promise<OrganizationMiniResponse | null> {
    const organizationUuid =
      localStorage.getItem('v2_organization_uuid');

    if (!organizationUuid) {
      console.error('Organisation non trouvée.');
      return null;
    }

    try {
      return await firstValueFrom(
        this.organizationConfigService.getOrganizationConfigInfos(
          organizationUuid
        )
      );
    } catch (error) {
      console.error(
        'Impossible de charger les informations de l’organisation :',
        error
      );

      return null;
    }
  }

  private async getOrganizationLogoBase64(): Promise<string | null> {
    const logoUuid =
      this.organizationData?.logo?.logoUuid;

    if (
      !this.organizationData?.logo?.available ||
      !logoUuid
    ) {
      return null;
    }

    try {
      const blob = await firstValueFrom(
        this.organizationConfigService.getLogoContent(logoUuid)
      );

      return await this.blobToBase64(blob);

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

      return await this.blobToBase64(blob);

    } catch (error) {
      console.error(
        'Impossible de charger le logo Scoolli :',
        error
      );

      return null;
    }
  }

  private async blobToBase64(blob: Blob): Promise<string> {
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();

      reader.onloadend = () => {
        resolve(reader.result as string);
      };

      reader.onerror = reject;

      reader.readAsDataURL(blob);
    });
  }

  // ============================================================
  // ROUTAGE DU BULLETIN
  // ============================================================

  private async construireDocumentSelonBulletin(
    details: any
  ): Promise<any | null> {

    const cycle = this.normaliser(details?.cycle);

    const periode = this.normaliser(
      details?.periodeScolaire
    );

    if (
      cycle === 'PRIMAIRE' ||
      cycle === 'ELEMENTAIRE'
    ) {
      return await this.construireDocumentPrimaire(
        details,
        periode
      );
    }

    if (cycle === 'COLLEGE') {
      console.error(
        'Le modèle PDF collège sera ajouté ensuite.'
      );
      return null;
    }

    if (cycle === 'LYCEE') {
      console.error(
        'Le modèle PDF lycée sera ajouté ensuite.'
      );
      return null;
    }

    console.error(
      `Cycle non pris en charge pour le PDF : ${details?.cycle}`
    );

    return null;
  }

  // ============================================================
  // PRIMAIRE
  // ============================================================

  private async construireDocumentPrimaire(
    details: any,
    periode: string
  ): Promise<any> {

    const matieres = Array.isArray(details?.matieres)
      ? details.matieres
      : [];

    const organization =
      this.organizationData || {};

    const nomEtablissement =
      organization.libelle ||
      'ÉCOLE';

    const adresseEtablissement =
      organization.adresse ||
      '';

    const telephoneEtablissement =
      organization.telephone ||
      organization.mobile ||
      '';

    const emailEtablissement =
      organization.email ||
      '';

    const siteEtablissement =
      organization.siteWeb ||
      '';

    const bpEtablissement =
      organization.boitePostale ||
      '';

    const sloganEtablissement =
      organization.slogan ||
      '';

    const nomEleve =
      details?.nomCompletEleve ||
      'Non renseigné';

    const dateNaissance =
      details?.dateNaissanceEleve ||
      '';

    const lieuNaissance =
      details?.lieuNaissanceEleve ||
      '';

    const classe =
      details?.classe ||
      'Non renseignée';

    const niveau =
      details?.niveau ||
      classe;

    const anneeScolaire =
      details?.anneeScolaire ||
      'Non renseignée';

    const nombreEleves =
      Number(details?.nombreEleve || 0);

    const rangEleve =
      details?.rangEleve !== null &&
      details?.rangEleve !== undefined
        ? Number(details.rangEleve)
        : 0;

    const absenceRetard =
      details?.absenceRetard !== null &&
      details?.absenceRetard !== undefined
        ? Number(details.absenceRetard)
        : 0;

    const moyenneGenerale =
      details?.moyenneEleve !== null &&
      details?.moyenneEleve !== undefined
        ? Number(details.moyenneEleve)
        : null;

    const moyenneClasse =
      details?.moyenneClasse !== null &&
      details?.moyenneClasse !== undefined
        ? Number(details.moyenneClasse)
        : null;

    const appreciationGenerale =
      details?.appreciationGenerale ||
      '';

    const bulletinId =
      details?.id !== null &&
      details?.id !== undefined
        ? String(details.id).padStart(6, '0')
        : '000000';

    const referenceBulletin =
      `BUL-${new Date().getFullYear()}-${bulletinId}`;

    const dateEdition =
      new Date().toLocaleDateString(
        'fr-FR',
        {
          day: '2-digit',
          month: '2-digit',
          year: 'numeric'
        }
      );

    const estT3 =
      this.estT3(periode);

    // ------------------------------------------------------------
    // LOGO
    // ------------------------------------------------------------

    let logoBase64 =
      await this.getOrganizationLogoBase64();

    let isOrganizationLogo = true;

    if (!logoBase64) {
      logoBase64 =
        await this.getScoolliLogoBase64();

      isOrganizationLogo = false;
    }

    // ------------------------------------------------------------
    // HEADER
    // ------------------------------------------------------------

    const blocLogo: any = logoBase64
      ? {
          image: logoBase64,
          width: isOrganizationLogo ? 58 : 65,
          height: 58,
          fit: [58, 58],
          alignment: 'center',
          margin: [0, 0, 8, 0]
        }
      : {
          text: '',
          width: 58,
          height: 58,
          margin: [0, 0, 8, 0]
        };

    const blocEtablissement: any = {
      stack: [
        {
          text: nomEtablissement.toUpperCase(),
          bold: true,
          fontSize: 10,
          alignment: 'center',
          margin: [0, 1, 0, 3]
        },
        ...(adresseEtablissement
          ? [{
              text: adresseEtablissement,
              fontSize: 6.5,
              alignment: 'center',
              margin: [0, 0, 0, 1]
            }]
          : []),
        ...(telephoneEtablissement
          ? [{
              text: `Tél : ${telephoneEtablissement}`,
              fontSize: 6.5,
              alignment: 'center',
              margin: [0, 0, 0, 1]
            }]
          : []),
        ...(bpEtablissement
          ? [{
              text: bpEtablissement,
              fontSize: 6.5,
              alignment: 'center',
              margin: [0, 0, 0, 1]
            }]
          : []),
        ...(siteEtablissement
          ? [{
              text: siteEtablissement,
              fontSize: 6.5,
              alignment: 'center',
              margin: [0, 0, 0, 1]
            }]
          : []),
        ...(emailEtablissement
          ? [{
              text: emailEtablissement,
              fontSize: 6.5,
              alignment: 'center',
              margin: [0, 0, 0, 1]
            }]
          : []),
        ...(sloganEtablissement
          ? [{
              text: sloganEtablissement,
              italics: true,
              fontSize: 6.5,
              alignment: 'center',
              margin: [0, 1, 0, 0]
            }]
          : [])
      ],
      alignment: 'center'
    };

    const blocAnnee = {
      text: `Année scolaire : ${anneeScolaire}`,
      fontSize: 7,
      alignment: 'center',
      margin: [5, 2, 5, 2]
    };

    const header = {
      table: {
        widths: [70, '*', 115],
        body: [
          [
            {
              stack: [blocLogo],
              border: [true, true, true, true],
              margin: [3, 3, 3, 3]
            },
            {
              stack: [blocEtablissement],
              fillColor: '#BDBDBD',
              margin: [5, 5, 5, 5],
              border: [true, true, true, true]
            },
            {
              stack: [
                blocAnnee
              ],
              fillColor: '#EEEEEE',
              border: [true, true, true, true],
              margin: [2, 12, 2, 12]
            }
          ]
        ]
      },
      layout: {
        hLineWidth: () => 0.6,
        vLineWidth: () => 0.6,
        hLineColor: () => '#222222',
        vLineColor: () => '#222222',
        paddingLeft: () => 2,
        paddingRight: () => 2,
        paddingTop: () => 2,
        paddingBottom: () => 2
      },
      margin: [0, 0, 0, 8]
    };

    // ------------------------------------------------------------
    // TITRE
    // ------------------------------------------------------------

    const titrePeriode =
      this.libellePeriodePrimaire(periode);

    const titre = {
      stack: [
        {
          text: `Composition du ${titrePeriode}`,
          bold: true,
          fontSize: 11,
          alignment: 'center',
          decoration: 'underline',
          margin: [0, 2, 0, 10]
        }
      ]
    };

    // ------------------------------------------------------------
    // INFORMATIONS ELEVE
    // ------------------------------------------------------------

    const informationsEleve = {
      table: {
        widths: [45, '*', 35, '*'],
        body: [
          [
            {
              text: 'Prénom :',
              bold: true,
              fontSize: 7
            },
            {
              text: this.extrairePrenom(nomEleve),
              fontSize: 7
            },
            {
              text: 'Nom :',
              bold: true,
              fontSize: 7
            },
            {
              text: this.extraireNom(nomEleve),
              fontSize: 7
            }
          ],
          [
            {
              text: 'Classe :',
              bold: true,
              fontSize: 7
            },
            {
              text: classe,
              fontSize: 7
            },
            {
              text: '',
              fontSize: 7
            },
            {
              text: '',
              fontSize: 7
            }
          ]
        ]
      },
      layout: 'noBorders',
      margin: [5, 0, 5, 7]
    };

    // ------------------------------------------------------------
    // TABLEAU DES NOTES
    // ------------------------------------------------------------

    const tableauNotes =
      this.construireTableauNotesPrimaire(matieres);

    // ------------------------------------------------------------
    // TOTAL BAREMES
    // ------------------------------------------------------------

    const totalBareme =
      this.calculerTotalBareme(matieres);

    // ------------------------------------------------------------
    // SYNTHESE
    // ------------------------------------------------------------

    const synthese =
      this.construireSynthesePrimaire(
        moyenneGenerale,
        moyenneClasse,
        rangEleve,
        nombreEleves,
        totalBareme,
        absenceRetard
      );

    // ------------------------------------------------------------
    // APPRECIATION
    // ------------------------------------------------------------

    const appreciation =
      this.construireAppreciation(
        appreciationGenerale,
        estT3
      );

    // ------------------------------------------------------------
    // SIGNATURE
    // ------------------------------------------------------------

    const signature = {
      columns: [
        {
          width: '*',
          stack: [
            {
              text: 'Le Directeur',
              bold: true,
              fontSize: 8,
              alignment: 'center',
              margin: [0, 5, 0, 25]
            }
          ]
        },
        {
          width: '*',
          stack: [
            {
              text: 'La Maîtresse',
              bold: true,
              fontSize: 8,
              alignment: 'center',
              margin: [0, 5, 0, 25]
            }
          ]
        }
      ],
      margin: [0, 2, 0, 0]
    };

    // ------------------------------------------------------------
    // BILAN ANNUEL T3
    // ------------------------------------------------------------

    const bilanAnnuel =
      estT3
        ? this.construireBilanAnnuel()
        : null;

    // ------------------------------------------------------------
    // DOCUMENT
    // ------------------------------------------------------------

    const content: any[] = [
      header,
      titre,
      informationsEleve,

      {
        text: 'DISCIPLINES',
        fontSize: 0.1,
        color: '#FFFFFF',
        margin: [0, 0, 0, 0]
      },

      tableauNotes,

      synthese,

      appreciation
    ];

    if (bilanAnnuel) {
      content.push(bilanAnnuel);
    }

    content.push(signature);

    return {
      pageSize: 'A4',
      pageOrientation: 'portrait',

      pageMargins: [28, 25, 28, 28],

      content,

      background: (
        currentPage: number
      ) => {
        return {
          canvas: [
            {
              type: 'rect',
              x: 12,
              y: 12,
              w: 567,
              h: 817,
              lineWidth: 1,
              lineColor: '#111111'
            },
            {
              type: 'rect',
              x: 17,
              y: 17,
              w: 557,
              h: 807,
              lineWidth: 0.5,
              lineColor: '#777777'
            }
          ]
        };
      },

      footer: {
        columns: [
          {
            text: `Référence : ${referenceBulletin}`,
            fontSize: 5.5,
            color: '#777777',
            margin: [30, 0, 0, 0]
          },
          {
            text: `Édité le ${dateEdition}`,
            fontSize: 5.5,
            color: '#777777',
            alignment: 'right',
            margin: [0, 0, 30, 0]
          }
        ]
      },

      defaultStyle: {
        font: 'Roboto',
        fontSize: 7
      },

      info: {
        title: `Bulletin ${nomEleve}`,
        author: 'Scoolli',
        subject: `Bulletin ${titrePeriode} - ${anneeScolaire}`,
        creator: 'Scoolli',
        keywords: 'bulletin, primaire, scoolli'
      }
    };
  }

  // ============================================================
  // TABLEAU PRIMAIRE
  // ============================================================

private construireTableauNotesPrimaire(
  matieres: any[]
): any {

  const body: any[] = [
    [
      {
        text: 'DISCIPLINES',
        bold: true,
        alignment: 'center',
        fontSize: 7.5
      },
      {
        text: 'COMPOSANTES',
        bold: true,
        alignment: 'center',
        fontSize: 7.5
      },
      {
        text: 'NOTE',
        bold: true,
        alignment: 'center',
        fontSize: 7.5
      },
      {
        text: 'SUR',
        bold: true,
        alignment: 'center',
        fontSize: 7.5
      }
    ]
  ];

  matieres
    .filter((matiere: any) => matiere?.actif !== 0)
    .forEach((matiere: any) => {

      const composantes =
        Array.isArray(matiere?.composantes)
          ? matiere.composantes.filter(
              (c: any) => c?.actif !== 0
            )
          : [];

      /*
       * Matière avec composantes
       */
      if (composantes.length > 0) {

        composantes.forEach(
          (composante: any, index: number) => {

            body.push([
              index === 0
                ? {
                    text: matiere?.matiere || '',
                    bold: true,
                    fontSize: 7,
                    alignment: 'center',
                    verticalAlignment: 'middle',
                    rowSpan: composantes.length
                  }
                : {},

              {
                text: composante?.libelle || '',
                fontSize: 6.8,
                alignment: 'left',
                margin: [3, 1, 2, 1]
              },

              {
                text: this.formaterNombre(
                  composante?.totalPoints
                ),
                fontSize: 7,
                alignment: 'center'
              },

              {
                text: this.formaterBareme(
                  composante?.bareme
                ),
                fontSize: 7,
                alignment: 'center'
              }
            ]);
          }
        );

        return;
      }

      /*
       * Matière sans composantes
       */
      body.push([
        {
          text: matiere?.matiere || '',
          bold: true,
          fontSize: 7,
          alignment: 'center',
          verticalAlignment: 'middle'
        },

        {
          text: '',
          fontSize: 6.8
        },

        {
          text: this.formaterNombre(
            matiere?.moyenneFinale
          ),
          fontSize: 7,
          alignment: 'center'
        },

        {
          text: this.formaterBareme(
            matiere?.bareme
          ),
          fontSize: 7,
          alignment: 'center'
        }
      ]);
    });

  return {
    table: {
      headerRows: 1,

      /*
       * 4 colonnes correspondant exactement
       * aux 4 cellules de chaque ligne.
       */
      widths: ['*', '*', 48, 35],

      body
    },

    layout: {
      fillColor: (
        rowIndex: number
      ) => {
        return rowIndex === 0
          ? '#EEEEEE'
          : null;
      },

      hLineWidth: () => 0.6,
      vLineWidth: () => 0.6,

      hLineColor: () => '#222222',
      vLineColor: () => '#222222',

      paddingLeft: () => 2,
      paddingRight: () => 2,
      paddingTop: () => 2,
      paddingBottom: () => 2
    },

    margin: [0, 0, 0, 7]
  };
}

  // ============================================================
  // SYNTHESE
  // ============================================================

  private construireSynthesePrimaire(
    moyenneEleve: number | null,
    moyenneClasse: number | null,
    rangEleve: number,
    nombreEleves: number,
    totalBareme: number,
    absenceRetard: number
  ): any {

    let rang = '-';

    if (rangEleve > 0) {
      rang =
        rangEleve === 1
          ? `1er / ${nombreEleves}`
          : `${rangEleve}e / ${nombreEleves}`;
    }

    return {
      stack: [

        {
          table: {
            widths: ['*', 45, 45],
            body: [
              [
                {
                  text: 'TOTAL POINTS',
                  bold: true,
                  alignment: 'center',
                  fontSize: 7
                },
                {
                  text: '',
                  fontSize: 7
                },
                {
                  text: this.formaterBareme(
                    totalBareme
                  ),
                  bold: true,
                  alignment: 'center',
                  fontSize: 7
                }
              ],
              [
                {
                  text: "MOYENNE DE L'ÉLÈVE",
                  bold: true,
                  alignment: 'center',
                  fontSize: 7
                },
                {
                  text:
                    this.formaterNombre(
                      moyenneEleve
                    ),
                  bold: true,
                  alignment: 'center',
                  fontSize: 8
                },
                {
                  text: '10',
                  bold: true,
                  alignment: 'center',
                  fontSize: 7
                }
              ],
              [
                {
                  text: 'MOYENNE DE LA CLASSE',
                  bold: true,
                  alignment: 'center',
                  fontSize: 7
                },
                {
                  text:
                    this.formaterNombre(
                      moyenneClasse
                    ),
                  bold: true,
                  alignment: 'center',
                  fontSize: 8
                },
                {
                  text: '10',
                  bold: true,
                  alignment: 'center',
                  fontSize: 7
                }
              ]
            ]
          },

          layout: {
            hLineWidth: () => 0.6,
            vLineWidth: () => 0.6,
            hLineColor: () => '#222222',
            vLineColor: () => '#222222',
            paddingLeft: () => 3,
            paddingRight: () => 3,
            paddingTop: () => 3,
            paddingBottom: () => 3
          },

          margin: [0, 0, 0, 0]
        },

        {
          table: {
            widths: ['*', 48],
            body: [
              [
                {
                  text: '',
                  border: [true, false, false, true]
                },
                {
                  stack: [
                    {
                      text: 'ABSENCES',
                      bold: true,
                      fontSize: 5.5,
                      alignment: 'center'
                    }
                  ],
                  border: [true, true, true, true]
                }
              ],
              [
                {
                  text: `Rang : ${rang}`,
                  fontSize: 6.5,
                  alignment: 'left',
                  border: [true, true, false, true],
                  margin: [4, 4, 0, 4]
                },
                {
                  text: String(absenceRetard),
                  fontSize: 7,
                  alignment: 'center',
                  border: [true, true, true, true],
                  margin: [0, 4, 0, 4]
                }
              ]
            ]
          },

          layout: 'noBorders',

          margin: [0, 0, 0, 7]
        }
      ]
    };
  }

  // ============================================================
  // APPRECIATION
  // ============================================================

  private construireAppreciation(
    appreciationGenerale: string,
    estT3: boolean
  ): any {

    return {
      table: {
        widths: ['*'],
        body: [
          [
            {
              text: 'OBSERVATIONS',
              bold: true,
              fontSize: 7,
              alignment: 'left'
            }
          ],
          [
            {
              text:
                appreciationGenerale ||
                '',
              fontSize: 8,
              minHeight: estT3 ? 48 : 35,
              margin: [4, 4, 4, 4]
            }
          ]
        ]
      },

      layout: {
        hLineWidth: () => 0.6,
        vLineWidth: () => 0.6,
        hLineColor: () => '#222222',
        vLineColor: () => '#222222',
        paddingLeft: () => 4,
        paddingRight: () => 4,
        paddingTop: () => 3,
        paddingBottom: () => 3
      },

      margin: [0, 0, 0, 7]
    };
  }

  // ============================================================
  // BILAN ANNUEL T3
  // ============================================================

  private construireBilanAnnuel(): any {

    return {
      table: {
        widths: ['*', '*', '*', '*'],
        body: [
          [
            {
              text: 'BILAN ANNUEL',
              bold: true,
              alignment: 'center',
              fontSize: 6.5,
              rowSpan: 2
            },
            {
              text: '1er TRIM',
              bold: true,
              alignment: 'center',
              fontSize: 6.5
            },
            {
              text: '2ème TRIM',
              bold: true,
              alignment: 'center',
              fontSize: 6.5
            },
            {
              text: '3ème TRIM',
              bold: true,
              alignment: 'center',
              fontSize: 6.5
            }
          ],
          [
            {},
            {
              text: '— /10',
              alignment: 'center',
              fontSize: 7
            },
            {
              text: '— /10',
              alignment: 'center',
              fontSize: 7
            },
            {
              text: '— /10',
              alignment: 'center',
              fontSize: 7
            }
          ],
          [
            {
              text: 'MOYENNE ANNUELLE',
              bold: true,
              alignment: 'center',
              fontSize: 6.5,
              colSpan: 3
            },
            {},
            {},
            {
              text: '— /10',
              bold: true,
              alignment: 'center',
              fontSize: 7
            }
          ]
        ]
      },

      layout: {
        hLineWidth: () => 0.6,
        vLineWidth: () => 0.6,
        hLineColor: () => '#222222',
        vLineColor: () => '#222222',
        paddingLeft: () => 3,
        paddingRight: () => 3,
        paddingTop: () => 3,
        paddingBottom: () => 3
      },

      margin: [0, 0, 0, 8]
    };
  }

  // ============================================================
  // UTILITAIRES
  // ============================================================

  private calculerTotalBareme(
    matieres: any[]
  ): number {

    let total = 0;

    for (const matiere of matieres) {

      if (matiere?.actif === 0) {
        continue;
      }

      const composantes =
        Array.isArray(matiere?.composantes)
          ? matiere.composantes.filter(
              (c: any) => c?.actif !== 0
            )
          : [];

      if (composantes.length > 0) {

        for (const composante of composantes) {

          const bareme =
            Number(composante?.bareme);

          if (
            Number.isFinite(bareme) &&
            bareme > 0
          ) {
            total += bareme;
          }
        }

      } else {

        const bareme =
          Number(matiere?.bareme);

        if (
          Number.isFinite(bareme) &&
          bareme > 0
        ) {
          total += bareme;
        }
      }
    }

    return total;
  }

  private formaterNombre(
    value: any
  ): string {

    if (
      value === null ||
      value === undefined ||
      value === ''
    ) {
      return '-';
    }

    const nombre =
      Number(value);

    if (
      !Number.isFinite(nombre)
    ) {
      return '-';
    }

    return nombre.toFixed(2);
  }

  private formaterBareme(
    value: any
  ): string {

    if (
      value === null ||
      value === undefined ||
      value === ''
    ) {
      return '-';
    }

    const nombre =
      Number(value);

    if (
      !Number.isFinite(nombre) ||
      nombre <= 0
    ) {
      return '-';
    }

    return Number.isInteger(nombre)
      ? String(nombre)
      : nombre.toFixed(2);
  }

  private normaliser(
    value: any
  ): string {

    return String(value || '')
      .trim()
      .toUpperCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
  }

  private estT3(
    periode: string
  ): boolean {

    return (
      periode === 'T3' ||
      periode.includes('3EME') ||
      periode.includes('3E TRIM')
    );
  }

  private libellePeriodePrimaire(
    periode: string
  ): string {

    if (periode === 'T1') {
      return '1er trimestre';
    }

    if (periode === 'T2') {
      return '2ème trimestre';
    }

    if (periode === 'T3') {
      return '3ème trimestre';
    }

    return periode || 'trimestre';
  }

  private extrairePrenom(
    nomComplet: string
  ): string {

    const valeur =
      String(nomComplet || '').trim();

    if (!valeur) {
      return '';
    }

    const morceaux =
      valeur.split(/\s+/);

    if (morceaux.length <= 1) {
      return valeur;
    }

    return morceaux
      .slice(0, -1)
      .join(' ');
  }

  private extraireNom(
    nomComplet: string
  ): string {

    const valeur =
      String(nomComplet || '').trim();

    if (!valeur) {
      return '';
    }

    const morceaux =
      valeur.split(/\s+/);

    return morceaux[morceaux.length - 1];
  }

  private ouvrirPdf(
    documentDefinition: any
  ): void {

    if (
      typeof pdfMake === 'undefined'
    ) {
      console.error(
        'pdfMake n’est pas disponible.'
      );
      return;
    }

    pdfMake
      .createPdf(documentDefinition)
      .open();
  }
}