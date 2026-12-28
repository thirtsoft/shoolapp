import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, throwError } from 'rxjs';
import { catchError, tap } from 'rxjs/operators';
import { environment } from '../../../../../environments/environment';
import { ApiResponse } from '../../../../core/datamodel/api-response.model';
import { DataResult } from '../../../../core/datamodel/data-model';
import { CoursEnseigne, MatiereEnseignee } from '../../../../core/models/dossiereleve/dossier-eleve';
import { CoursParentAbsenceResponse } from '../../../../core/models/parent/cours-parent-absence-response.model';
import { ActiviteAVenir } from '../../../../core/models/planification/activite-a-venir';
import { Cours } from '../../../../core/models/planification/cours';
import { CalendrierAdministrationResponse, ClasseResponse, CoursCalendrier } from '../../../../core/models/planification/cours-calendrier-response';
import { EmploiDuTemps } from '../../../../core/models/planification/emploi-du-temp';
import { Enseignement } from '../../../../core/models/planification/enseignement';
import { Evenement } from '../../../../core/models/planification/evenement';
import { Exercice } from '../../../../core/models/planification/exercice';
import { CreateExerciceResponse } from '../../../../core/models/planification/exercice/create-exercice-response.model';
import { GetExerciceResponse } from '../../../../core/models/planification/exercice/get-exercice-response.model';
import { UpdateExerciceDocumentResponse } from '../../../../core/models/planification/exercice/update-exercice-document-response.model';
import { UpdateExerciceDTO } from '../../../../core/models/planification/exercice/update-exercice-dto.model';
import { UpdateExerciceResponseDTO } from '../../../../core/models/planification/exercice/update-exercice-response-dto.model';
import { ListeEmploiDuTemps } from '../../../../core/models/planification/list-emploi-du-temp';
import { ListeCours } from '../../../../core/models/planification/liste-cours';
import { ListeEnseignement } from '../../../../core/models/planification/liste-enseignement';
import { ListeExercie } from '../../../../core/models/planification/liste-exercice';
import { Meeting } from '../../../../core/models/planification/meeting';
import { ResponseMessage } from '../../../../core/response/response-message';

@Injectable({
  providedIn: 'root'
})
export class PlanificationResourceService {

  planificationUrl = environment.apiBaseUrl;
  enseignantUrl = this.planificationUrl + '/planification';

  httpOptions = {
    headers: new HttpHeaders({
      'Accept': 'application/json',
      'Content-Type': 'application/json'
    })
  }

  constructor(private readonly http: HttpClient) { }


  getResourceList<T>(endpoint: string): Observable<T> {
    const url = `${this.planificationUrl}/${endpoint}/list`;
    return this.http.get<T>(url, this.httpOptions);
  }


  getResourceListe<T>(endpoint: string): Observable<T> {
    const url = `${this.planificationUrl}/${endpoint}`;
    return this.http.get<T>(url, this.httpOptions);
  }

  getResources<T>(endpoint: string, userId: number): Observable<T> {
    const url = `${this.planificationUrl}/${endpoint}?userId=${userId}`;
    return this.http.get<T>(url, this.httpOptions);
  }

  getResourceListByElement<T>(endpoint: string, id: number): Observable<T[]> {
    const url = `${this.planificationUrl}/${endpoint}/${id}`;
    return this.http.get<T[]>(url, this.httpOptions);
  }


  getResourcePaged<T>(endpoint: string, page: number, size: number): Observable<DataResult<T>> {
    const url = `${this.planificationUrl}/${endpoint}/page`;
    const params = new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString());

    return this.http.get<DataResult<T>>(url, {
      ...this.httpOptions,
      params,
    });
  }

  getResourceByIdPaged<T>(endpoint: string, id: number, page: number, size: number): Observable<DataResult<T>> {
    const url = `${this.planificationUrl}/${endpoint}/${id}/page`;
    const params = new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString());

    return this.http.get<DataResult<T>>(url, {
      ...this.httpOptions,
      params,
    });
  }

  fetchFilterDataTable<T>(endpoint: string, page: number, size: number, filters?: any): Observable<DataResult<T>> {
    let url = `${this.planificationUrl}/${endpoint}`;

    if (filters) {
      const encodedFilters = encodeURIComponent(JSON.stringify(filters));
      url = `${url}/filtered/page?filtre=${encodedFilters}&page=${page}&size=${size}`;
    } else {
      url = `${url}?page=${page}&size=${size}`;
    }

    return this.http.get<DataResult<T>>(url, this.httpOptions).pipe(
      tap(response => console.log('Réponse API:', response)),
      catchError(error => {
        console.error('Erreur API:', error);
        return throwError(() => error);
      })
    );
  }

  fetchFilterByElementDataTable<T>(endpoint: string, id: number, page: number, size: number, filters?: any): Observable<DataResult<T>> {
    let url = `${this.planificationUrl}/${endpoint}/${id}`;

    if (filters) {
      const encodedFilters = encodeURIComponent(JSON.stringify(filters));
      url = `${url}/filtered/page?filtre=${encodedFilters}&page=${page}&size=${size}`;
    } else {
      url = `${url}?page=${page}&size=${size}`;
    }

    return this.http.get<DataResult<T>>(url, this.httpOptions).pipe(
      tap(response => console.log('Réponse API:', response)),
      catchError(error => {
        console.error('Erreur API:', error);
        return throwError(() => error);
      })
    );
  }

  getResourceIdPaged<T>(endpoint: string, page: number, size: number): Observable<DataResult<T>> {
    const url = `${this.planificationUrl}/${endpoint}/page`;
    const params = new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString());

    return this.http.get<DataResult<T>>(url, {
      ...this.httpOptions,
      params,
    });
  }

  getSingleResource<T>(endpoint: string, id: number): Observable<T> {
    const url = `${this.planificationUrl}/${endpoint}/${id}`;
    return this.http.get<T>(url, this.httpOptions);
  }

  getSingleResourceAttendRecordByMultiplesParameters<T>(endpoint: string, id: number, param: string): Observable<T> {
    const url = `${this.planificationUrl}/${endpoint}/${id}/attendancesource/${param}`;
    return this.http.get<T>(url, this.httpOptions);
  }

  getExercicet(id: number): Observable<Exercice> {
    return this.http.get<Exercice>(`${this.planificationUrl}/planification/exercice/${id}`);
  }

  getDetailsResource<T>(endpoint: string, id: number): Observable<T> {
    const url = `${this.planificationUrl}/${endpoint}/details/${id}`;
    return this.http.get<T>(url, this.httpOptions);
  }

  createRessource<T>(endpoint: string, resource: T): Observable<any> {
    const url = `${this.planificationUrl}/${endpoint}/save`;
    return this.http.post<ResponseMessage>(url, resource, this.httpOptions);
  }

  ajouterUneRessource<TRequest, TResponse = void>(endpoint: string, resource: TRequest) {
    const url = `${this.planificationUrl}/${endpoint}/save`;
    return this.http.post<ApiResponse<TResponse>>(url, resource, this.httpOptions);
  }

  createMultipleRessource<T>(endpoint: string, resource: T): Observable<any> {
    const url = `${this.planificationUrl}/${endpoint}/saveplus`;
    return this.http.post<ResponseMessage>(url, resource, this.httpOptions);
  }

  createEditRessource<T>(endpoint: string, resource: T): Observable<DataResult<T>> {
    const url = `${this.planificationUrl}/${endpoint}/saveedit`;
    return this.http.post<DataResult<T>>(url, resource);
  }

  updateResource<T>(endpoint: string, id: number, resource: Partial<T>): Observable<any> {
    const url = `${this.planificationUrl}/${endpoint}/update/${id}`;
    return this.http.put<ResponseMessage>(url, resource, this.httpOptions);
  }

  editerUneRessource<TRequest, TResponse = void>(endpoint: string, id: number, resource: TRequest) {
    const url = `${this.planificationUrl}/${endpoint}/update/${id}`;
    return this.http.put<ApiResponse<TResponse>>(url, resource, this.httpOptions);
  }

  changerEtatResource<T>(endpoint: string, id: number): Observable<any> {
    const url = `${this.planificationUrl}/${endpoint}/changeretat/${id}`;
    return this.http.patch<ResponseMessage>(url, this.httpOptions);
  }

  changeEtatResource<T>(endpoint: string, id: number, resource: Partial<T>): Observable<any> {
    const url = `${this.planificationUrl}/${endpoint}/${id}/changeretat`;
    return this.http.patch<ResponseMessage>(url, resource, this.httpOptions);
  }

  envoyerUneDemande<T>(endpoint: string, id: number): Observable<any> {
    const url = `${this.planificationUrl}/${endpoint}/${id}/envoyer`;
    return this.http.patch<ResponseMessage>(url, this.httpOptions);
  }


  updateMultipleResource<T>(endpoint: string, id: number, resource: Partial<T>): Observable<any> {
    const url = `${this.planificationUrl}/${endpoint}/updateplus/${id}`;
    return this.http.put<ResponseMessage>(url, resource, this.httpOptions);
  }


  deleteResource<T>(endpoint: string, id: number) {
    const url = `${this.planificationUrl}/${endpoint}/'delete'/${id}`;
    return this.http.delete<ResponseMessage>(url, this.httpOptions);
  }

  getExerciceByUuId(exerciceUuid: string): Observable<ApiResponse<GetExerciceResponse>> {
    return this.http.get<ApiResponse<GetExerciceResponse>>(`${this.planificationUrl}/planification/exercice/${exerciceUuid}`);
  }

  enregistrerExerciceAvecPiceJointe(formData: FormData): Observable<ApiResponse<CreateExerciceResponse>> {
    return this.http.post<ApiResponse<CreateExerciceResponse>>(
      this.planificationUrl + `/planification/exercice/avec-document`,
      formData
    );
  }

  modifierExercice(exerciceUuid: string, request: UpdateExerciceDTO): Observable<ApiResponse<UpdateExerciceResponseDTO>> {
    return this.http.patch<ApiResponse<UpdateExerciceResponseDTO>>(
      `${this.planificationUrl}/planification/exercice/edit/${exerciceUuid}`,
      request
    );
  }

  modifierDocumentExercice(exerciceUuid: string, file: File): Observable<ApiResponse<UpdateExerciceDocumentResponse>> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.put<ApiResponse<UpdateExerciceDocumentResponse>>(
      `${this.planificationUrl}/planification/exercice/${exerciceUuid}/document`,
      formData
    );
  }

  filteredFilterDataTable<T, F>(endpoint: string, page: number, size: number, filters?: F | null): Observable<DataResult<T>> {
    const url = `${this.planificationUrl}/${endpoint}/filtered/page`;
    const params = new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString());

    return this.http.post<DataResult<T>>(
      url,
      filters ?? {},
      {
        ...this.httpOptions,
        params
      }
    ).pipe(
      tap(response => console.log('Réponse API filtre:', response)),
      catchError(error => {
        console.error('Erreur API filtre:', error);
        return throwError(() => error);
      })
    );
  }

  /*************     Meeting      ***********/

  getAllMeetings(): Observable<Meeting[]> {
    return this.http.get<Meeting[]>(`${this.planificationUrl}/planification/meeting`);
  }

  getMeetingPaged(page: number = 0, size: number = 100): Observable<DataResult<Meeting>> {
    const url = `${this.planificationUrl}/planification/meeting/page`;

    const params = new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString());

    return this.http.get<DataResult<Meeting>>(url, {
      ...this.httpOptions,
      params,
    });
  }

  getMeetingById(id: number): Observable<Meeting> {
    return this.http.get<Meeting>(`${this.planificationUrl}/planification/meeting/${id}`);
  }

  getMeetingByCode(code: string): Observable<Meeting> {
    return this.http.get<Meeting>(`${this.planificationUrl}/planification/meeting/by-code/${code}`);
  }

  getMeetingByLibelle(libelle: string): Observable<Meeting> {
    return this.http.get<Meeting>(`${this.planificationUrl}/planification/meeting/by-libelle/${libelle}`);
  }

  createMeeting(info: Meeting) {
    return this.http.post<ResponseMessage>(`${this.planificationUrl}/planification/meeting/save`, info);
  }

  updateMeeting(id: number, value: Meeting) {
    return this.http.put<ResponseMessage>(`${this.planificationUrl}/planification/meeting/update/${id}`, value);
  }

  deleteMeeting(id?: number) {
    return this.http.delete<ResponseMessage>(`${this.planificationUrl}/planification/meeting/delete/${id}`);
  }

  /*************     Evenement      ***********/

  getAllEvenements(): Observable<Evenement[]> {
    return this.http.get<Evenement[]>(`${this.planificationUrl}/planification/evenement`);
  }

  getEvenementPaged(page: number = 0, size: number = 100): Observable<DataResult<Evenement>> {
    const url = `${this.planificationUrl}/planification/evenement/page`;

    const params = new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString());

    return this.http.get<DataResult<Evenement>>(url, {
      ...this.httpOptions,
      params,
    });
  }

  getEvenementById(id: number): Observable<Evenement> {
    return this.http.get<Evenement>(`${this.planificationUrl}/planification/evenement/${id}`);
  }

  getEvenementByLibelle(libelle: string): Observable<Evenement> {
    return this.http.get<Evenement>(`${this.planificationUrl}/planification/evenement/by-libelle/${libelle}`);
  }

  createEvenement(info: Evenement) {
    return this.http.post<ResponseMessage>(`${this.planificationUrl}/planification/evenement/save`, info);
  }

  updateEvenement(id: number, value: Evenement) {
    return this.http.put<ResponseMessage>(`${this.planificationUrl}/planification/evenement/update/${id}`, value);
  }

  deleteEvenement(id?: number) {
    return this.http.delete<ResponseMessage>(`${this.planificationUrl}/planification/evenement/delete/${id}`);
  }

  getActivitesAvenirEnseignant(): Observable<ActiviteAVenir[]> {
    return this.http.get<ActiviteAVenir[]>(`${this.planificationUrl}/planification/activites`);
  }



  /*************     Emploi du temps      ***********/

  getAllEmploiDutemps(): Observable<ListeEmploiDuTemps[]> {
    return this.http.get<ListeEmploiDuTemps[]>(`${this.planificationUrl}/planification/emploidutemps`);
  }

  getEmploiDuTempsPaged(page: number = 0, size: number = 100): Observable<DataResult<ListeEmploiDuTemps>> {
    const url = `${this.planificationUrl}/planification/emploidutemps/page`;

    const params = new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString());

    return this.http.get<DataResult<ListeEmploiDuTemps>>(url, {
      ...this.httpOptions,
      params,
    });
  }

  getEmploiDuTemps(id: number): Observable<EmploiDuTemps> {
    return this.http.get<EmploiDuTemps>(`${this.planificationUrl}/planification/emploidutemps/${id}`);
  }

  createEmploiDuTemps(info: EmploiDuTemps) {
    return this.http.post<ResponseMessage>(`${this.planificationUrl}/planification/emploidutemps/save`, info);
  }

  updateEmploiDuTemps(id: number, value: EmploiDuTemps) {
    return this.http.put<ResponseMessage>(`${this.planificationUrl}/planification/emploidutemps/update/${id}`, value);
  }

  createEmploiDuTempsAnneeScolaire(info: EmploiDuTemps) {
    return this.http.post<ResponseMessage>(`${this.planificationUrl}/planification/emploidutemps/saveedit`, info);
  }

  updateEmploiDuTempsAnneeScolaire(id: number, value: EmploiDuTemps) {
    return this.http.put<ResponseMessage>(`${this.planificationUrl}/planification/emploidutemps/edit/${id}`, value);
  }

  deleteEmploiDuTemps(id?: number) {
    return this.http.delete<ResponseMessage>(`${this.planificationUrl}/planification/emploidutemps/delete/${id}`);
  }

  /**************               Resource  *******************/
  recupererUneResource<T>(endpoint: string, id: number): Observable<T> {
    const url = `${this.planificationUrl}/${endpoint}/${id}`;
    return this.http.get<T>(url, this.httpOptions);
  }

  creerUneRessource<T>(endpoint: string, resource: T) {
    const url = `${this.planificationUrl}/${endpoint}/save`;
    return this.http.post<ResponseMessage>(url, resource, this.httpOptions);
  }

  modifierUneRessource<T>(endpoint: string, id: number, resource: T) {
    const url = `${this.planificationUrl}/${endpoint}/update/${id}`;
    return this.http.put<ResponseMessage>(url, resource, this.httpOptions);
  }

  supprimerUneResource<T>(endpoint: string, id: number) {
    const url = `${this.planificationUrl}/${endpoint}/'delete'/${id}`;
    return this.http.delete<ResponseMessage>(url, this.httpOptions);
  }

  /****************    Exercie           ****/

  getAllExercies(): Observable<ListeExercie[]> {
    return this.http.get<ListeExercie[]>(`${this.planificationUrl}/exercice/list`, this.httpOptions);
  }

  getAllNotesByClasse(classeId: number): Observable<ListeExercie[]> {
    return this.http.get<ListeExercie[]>(`${this.planificationUrl}/exercice/byclasse/${classeId}`, this.httpOptions);
  }

  getAllNotesByEnseignant(ensId: number): Observable<ListeExercie[]> {
    return this.http.get<ListeExercie[]>(`${this.planificationUrl}/exercice/byenseignant/${ensId}`, this.httpOptions);
  }

  getExercice(id: number): Observable<Exercice> {
    return this.http.get<Exercice>(`${this.planificationUrl}/exercice/find/${id}`);
  }

  ajouterExercice(info: Exercice) {
    return this.http.post<any>(`${this.planificationUrl}/exercice/save`, info);
  }

  updateExercice(id: number, value: Exercice) {
    return this.http.put<any>(`${this.planificationUrl}/exercice/update/${id}`, value);
  }

  deleteExercice(id?: number) {
    return this.http.delete<ResponseMessage>(`${this.planificationUrl}/exercice/delete/${id}`);
  }

  // *****************  Cours **********************//

  getCoursPourAbsenceParent(eleveId: number, classeId: number, date: string): Observable<CoursParentAbsenceResponse[]> {
    return this.http.get<CoursParentAbsenceResponse[]>(
      `${this.planificationUrl}/planification/parent/me/cours-absence`,
      {
        params: {
          eleveId: eleveId.toString(),
          classeId: classeId.toString(),
          date
        }
      }
    );
  }

  getMesCoursEnseignant(): Observable<CoursCalendrier[]> {
    return this.http.get<CoursCalendrier[]>(`${this.planificationUrl}/planification/enseignant/me/cours`);
  }

  getMesEnseignements(): Observable<ListeEnseignement[]> {
    return this.http.get<ListeEnseignement[]>(`${this.planificationUrl}/planification/enseignant/me/enseignements`);
  }

  getAllCourses(): Observable<ListeCours[]> {
    return this.http.get<ListeCours[]>(`${this.planificationUrl}/planification/cours/list`, this.httpOptions);
  }

  getCourseDeLaSemaine(): Observable<ListeCours[]> {
    return this.http.get<ListeCours[]>(`${this.planificationUrl}/planificationcours/semaine`, this.httpOptions);
  }

  getListeCoursByClasse(classeId: number): Observable<ListeCours[]> {
    return this.http.get<ListeCours[]>(`${this.planificationUrl}/planification/cours/byclasse/${classeId}`, this.httpOptions);
  }

  getListeCoursByMatiere(matId: number): Observable<ListeCours[]> {
    return this.http.get<ListeCours[]>(`${this.planificationUrl}/planification/cours/bymatiere/${matId}`, this.httpOptions);
  }

  getListeCoursByEnseignant(ensId: number): Observable<ListeCours[]> {
    return this.http.get<ListeCours[]>(`${this.planificationUrl}/planification/cours/byenseignant/${ensId}`, this.httpOptions);
  }

  getListeCoursSemaineByEnseignant(ensId: number): Observable<ListeCours[]> {
    return this.http.get<ListeCours[]>(`${this.planificationUrl}/planification/cours/semaine/byenseignant/${ensId}`, this.httpOptions);
  }

  getCourse(id: number): Observable<Cours> {
    return this.http.get<Cours>(`${this.planificationUrl}/planification/cours/${id}`);
  }

  ajouterCourse(info: Cours) {
    return this.http.post<ResponseMessage>(`${this.planificationUrl}/planification/cours/save`, info);
  }

  updateCourse(id: number, value: Cours) {
    return this.http.put<ResponseMessage>(`${this.planificationUrl}/planification/cours/update/${id}`, value);
  }

  deleteCourse(id?: number) {
    return this.http.delete<ResponseMessage>(`${this.planificationUrl}/planification/cours/delete/${id}`);
  }

  /****************    enseignement           ****/

  getAllEnseignement(): Observable<ListeEnseignement[]> {
    return this.http.get<ListeEnseignement[]>(`${this.planificationUrl}/planification/enseignement/list`, this.httpOptions);
  }

  getAllEnseignementByEnseignant(ensignantId: number): Observable<ListeEnseignement[]> {
    return this.http.get<ListeEnseignement[]>(`${this.planificationUrl}/planification/enseignement/enseignant/${ensignantId}`, this.httpOptions);
  }

  getAllEnseignementByclasse(classeId: number): Observable<ListeEnseignement[]> {
    return this.http.get<ListeEnseignement[]>(`${this.planificationUrl}/planification/enseignement/by-classe/${classeId}`, this.httpOptions);
  }

  getEnseignement(id: number): Observable<Enseignement> {
    return this.http.get<Enseignement>(`${this.planificationUrl}/planification/enseignement/${id}`);
  }

  ajouterEnseignement(info: Enseignement) {
    return this.http.post<ResponseMessage>(`${this.planificationUrl}/planification/enseignement/save`, info);
  }

  updateEnseignement(id: number, value: Enseignement) {
    return this.http.put<ResponseMessage>(`${this.planificationUrl}/planification/enseignement/update/${id}`, value);
  }

  deleteEnseignement(id?: number) {
    return this.http.delete<ResponseMessage>(`${this.planificationUrl}/planification/enseignement/delete/${id}`);
  }

  countEnseignementByEnseignant(id: number): Observable<number> {
    return this.http.get<number>(`${this.planificationUrl}/planification/enseignement/enseignant/${id}/count`);
  }

  publierNoteInfo(id: number): Observable<string> {
    return this.http.patch(
      `${this.planificationUrl}/planification/noteinformation/${id}/publier`,
      {},
      { responseType: 'text' }
    );
  }

  dePublierNoteInfo(id: number): Observable<string> {
    return this.http.patch(
      `${this.planificationUrl}/planification/noteinformation/${id}/depublier`,
      {},
      { responseType: 'text' }
    );
  }

  /****************    Matières et cours d'une classe           ****/

  getMatieresEnseignees(classeUuid: string,
    anneeScolaireUuid: string): Observable<MatiereEnseignee[]> {
    const params = new HttpParams()
      .set('classeUuid', classeUuid)
      .set('anneeScolaireUuid', anneeScolaireUuid);
    return this.http.get<MatiereEnseignee[]>(
      `${this.planificationUrl}/planification/matieres-enseignees`,
      {
        ...this.httpOptions,
        params
      }
    );
  }

  getCoursEnseignes(classeUuid: string, anneeScolaireUuid: string): Observable<CoursEnseigne[]> {
    const params = new HttpParams()
      .set('classeUuid', classeUuid)
      .set('anneeScolaireUuid', anneeScolaireUuid);
    return this.http.get<CoursEnseigne[]>(
      `${this.planificationUrl}/planification/cours-enseignes`,
      {
        ...this.httpOptions,
        params
      }
    );
  }

  /*************     Calendrier Administration      ***********/

  getClassesDisponiblesPourAnneeScolaire(): Observable<ClasseResponse[]> {
    return this.http.get<ClasseResponse[]>(
      `${this.planificationUrl}/planification/classes-disponible-annee-scolaire`,
      this.httpOptions
    );
  }

  getContexteCalendrier(): Observable<CalendrierAdministrationResponse> {
    return this.http.get<CalendrierAdministrationResponse>(
      `${this.planificationUrl}/planification/calendrier/contexte`,
      this.httpOptions
    );
  }

  getCoursCalendrierAdministration(classeId: number, anneeScolaireId: number): Observable<CoursCalendrier[]> {
    const params = new HttpParams()
      .set('classeId', classeId.toString())
      .set('anneeScolaireId', anneeScolaireId.toString());

    return this.http.get<CoursCalendrier[]>(
      `${this.planificationUrl}/planification/emplois-temps-classe`,
      {
        ...this.httpOptions,
        params
      }
    );
  }

}
