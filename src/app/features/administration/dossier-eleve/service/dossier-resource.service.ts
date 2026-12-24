import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable, throwError } from 'rxjs';
import { catchError, tap } from 'rxjs/operators';
import { environment } from '../../../../../environments/environment';
import { ApiResponse } from '../../../../core/datamodel/api-response.model';
import { DataResult } from '../../../../core/datamodel/data-model';
import { AttendanceRecordResponse } from '../../../../core/models/dossiereleve/absence/attendance-record-response';
import { FaireAppelRequest } from '../../../../core/models/dossiereleve/absence/faire-appel-request';
import { DetailsEleveResponse, DossierDocumentsEleveResponse, DossierPaiementEleve, ListeResultatEleve, ParcoursScolaireEleve, PresenceEleve, RechercheFactureEleve, RecherchePresenceEleve, RechercheResultatEleve } from '../../../../core/models/dossiereleve/dossier-eleve';
import { EvaluationDetailResponse } from '../../../../core/models/dossiereleve/evaluation/evaluation-details-response';
import { InscrireEleveServiceRequest, ServiceEleveResponse } from '../../../../core/models/dossiereleve/service-eleve-response';
import { PieceJointeResponse } from '../../../../core/piecejointe/piece-jointe';
import { ResponseMessage } from '../../../../core/response/response-message';

@Injectable({
  providedIn: 'root'
})
export class DossierResourceService {

  baseUrl_1 = environment.apiBaseUrl;

  httpOptions = {
    headers: new HttpHeaders({
      'Accept': 'application/json',
      'Content-Type': 'application/json'
    })
  }

  private readonly http = inject(HttpClient);

  getResourceList<T>(endpoint: string): Observable<T[]> {
    const url = `${this.baseUrl_1}/${endpoint}`;
    return this.http.get<T[]>(url, this.httpOptions);
  }

  getInscriptionsFiltered(filters: any): Observable<any> {
    let params = new HttpParams();
    Object.keys(filters).forEach(key => {
      params = params.append(key, filters[key]);
    });
    return this.http.get<any>(`${this.baseUrl_1}/inscription/filtered/page`, { params });
  }

  getResourceListByElement<T>(endpoint: string, id: number): Observable<T[]> {
    const url = `${this.baseUrl_1}/${endpoint}/${id}`;
    return this.http.get<T[]>(url, this.httpOptions);

  }

  getResourcesByIdPaged<T>(endpoint: string, id: number, page: number, size: number): Observable<DataResult<T>> {
    const url = `${this.baseUrl_1}/${endpoint}/${id}/page`;
    const params = new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString());

    return this.http.get<DataResult<T>>(url, {
      ...this.httpOptions,
      params,
    });
  }

  getResourcePaged<T>(endpoint: string, page: number, size: number): Observable<DataResult<T>> {
    const url = `${this.baseUrl_1}/${endpoint}/page`;
    const params = new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString());

    return this.http.get<DataResult<T>>(url, {
      ...this.httpOptions,
      params,
    });
  }

  getResourceFiltred(endpoint: string, page: number, size: number, filters: any): Observable<any> {
    if (!endpoint || !Number.isInteger(page) || !Number.isInteger(size)) {
      return throwError(() => new Error('Paramètres invalides'));
    }
    const cleanedFilters = this.cleanFilters(filters);

    const url = this.buildFilterUrl(endpoint, page, size, cleanedFilters);

    return this.http.get<any>(url).pipe(
      catchError(error => {
        console.error('Erreur de filtrage:', error);
        return throwError(() => new Error('Échec du filtrage'));
      })
    );
  }

  private cleanFilters(filters: any): any {
    if (!filters) return {};
    const result = { ...filters };
    Object.keys(result).forEach(key => {
      if (result[key] == null || result[key] === '') {
        delete result[key];
      }
    });
    return result;
  }

  private buildFilterUrl(endpoint: string, page: number, size: number, filters: any): string {
    const baseUrl = `${this.baseUrl_1}/${endpoint}/filtered/page`;
    const paginationParams = `page=${page}&size=${size}`;
    if (Object.keys(filters).length === 0) {
      return `${baseUrl}?${paginationParams}`;
    }
    try {
      const encodedFilters = encodeURIComponent(JSON.stringify(filters));
      return `${baseUrl}?${paginationParams}&filtre=${encodedFilters}`;
    } catch (e) {
      console.error('Erreur encodage filtres:', e);
      return `${baseUrl}?${paginationParams}`;
    }
  }

  fetchFilterDataTable<T>(endpoint: string, page: number, size: number, filters?: any): Observable<DataResult<T>> {
    let url = `${this.baseUrl_1}/${endpoint}`;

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

  filteredFilterDataTable<T, F>(endpoint: string, page: number, size: number, filters?: F | null): Observable<DataResult<T>> {
    const url = `${this.baseUrl_1}/${endpoint}/filtered/page`;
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

  getDetailsDossierEleve(eleveUuid: string, anneeScolaireUuid: string): Observable<DetailsEleveResponse> {
    return this.http.get<DetailsEleveResponse>(
      `${this.baseUrl_1}/dossiers-eleves/${eleveUuid}`,
      {
        params: { anneeScolaireUuid }
      }
    );
  }

  getParcoursScolaireEleve(eleveUuid: string): Observable<ParcoursScolaireEleve[]> {
    const url = `${this.baseUrl_1}/dossiers-eleves/${eleveUuid}/parcours-scolaire`;
    return this.http.get<ParcoursScolaireEleve[]>(
      url, this.httpOptions
    ).pipe(
      tap(response =>
        console.log('Parcours scolaire élève :', response)
      ),
      catchError(error => {
        console.error(
          'Erreur API parcours scolaire :',
          error
        );
        return throwError(() => error);
      })
    );
  }

  getResultatsElevePaged(page: number, size: number, recherche: RechercheResultatEleve): Observable<DataResult<ListeResultatEleve>> {

    return this.filteredFilterDataTable<
      ListeResultatEleve,
      RechercheResultatEleve
    >(
      'dossiers-eleves/resultat',
      page,
      size,
      recherche
    );
  }

  getPresencesElevePaged(page: number, size: number, recherche: RecherchePresenceEleve): Observable<DataResult<PresenceEleve>> {

    return this.filteredFilterDataTable<
      PresenceEleve,
      RecherchePresenceEleve
    >(
      'dossiers-eleves/presence',
      page,
      size,
      recherche
    );
  }


  getPaiementEleve(page: number, size: number, recherche: RechercheFactureEleve): Observable<DossierPaiementEleve> {
    const url = `${this.baseUrl_1}/dossiers-eleves/paiement/filtered/page`;
    const params = new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString());

    return this.http.post<DossierPaiementEleve>(
      url,
      recherche ?? {},
      {
        ...this.httpOptions,
        params
      }
    ).pipe(
      tap(response => {
        console.log('Réponse paiement élève :', response);
      }),
      catchError(error => {
        console.error(
          'Erreur API paiement élève :',
          error
        );
        return throwError(() => error);
      })
    );
  }

  getDocumentsEleve(eleveUuid: string, anneeScolaireUuid: string): Observable<DossierDocumentsEleveResponse> {
    return this.http.get<DossierDocumentsEleveResponse>(
      `${this.baseUrl_1}/dossiers-eleves/${eleveUuid}/documents`,
      {
        ...this.httpOptions,
        params: { anneeScolaireUuid }
      }
    );
  }

  ajouterDocumentEleve(eleveUuid: string, typeDocument: string, file: File): Observable<ApiResponse<PieceJointeResponse>> {
    const formData = new FormData();
    formData.append('typeDocument', typeDocument);
    formData.append('file', file);
    return this.http.post<ApiResponse<PieceJointeResponse>>(
      `${this.baseUrl_1}/eleve/${eleveUuid}/ajout-documents`,
      formData
    );
  }

  remplacerDocumentEleve(eleveUuid: string, documentUuid: string, file: File): Observable<ApiResponse<PieceJointeResponse>> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.put<ApiResponse<PieceJointeResponse>>(
      `${this.baseUrl_1}/eleve/${eleveUuid}/documents/${documentUuid}`,
      formData
    );
  }

  //


  fetchFilterByElementDataTable<T>(endpoint: string, id: number, page: number, size: number, filters?: any): Observable<DataResult<T>> {
    let url = `${this.baseUrl_1}/${endpoint}/${id}`;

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

  getSingleResource<T>(endpoint: string, id: number): Observable<T> {
    const url = `${this.baseUrl_1}/${endpoint}/${id}`;
    return this.http.get<T>(url, this.httpOptions);
  }

  getDetailsResource<T>(endpoint: string, id: number): Observable<T> {
    const url = `${this.baseUrl_1}/${endpoint}/${id}`;
    return this.http.get<T>(url, this.httpOptions);
  }

  afficherDetailsResource<T>(endpoint: string, id: number): Observable<T> {
    const url = `${this.baseUrl_1}/${endpoint}/details/${id}`;
    return this.http.get<T>(url, this.httpOptions);
  }

  changeEtatResource<T>(endpoint: string, id: number, resource: Partial<T>): Observable<any> {
    const url = `${this.baseUrl_1}/${endpoint}/${id}/changeretat`;
    return this.http.patch<ResponseMessage>(url, resource, this.httpOptions);
  }

  afficherListeEleveParClassEtAnneeScolaire<T>(endpoint: string, classId: number, anneeId: number): Observable<T[]> {
    const url = `${this.baseUrl_1}/${endpoint}/classe/${classId}/anneescolaire/${anneeId}`;
    return this.http.get<T[]>(url, this.httpOptions);
  }

  createEditRessource<T>(endpoint: string, resource: T): Observable<DataResult<T>> {
    const url = `${this.baseUrl_1}/${endpoint}/saveedit`;
    return this.http.post<DataResult<T>>(url, resource);
  }


  ajouterEditResource(endpoint: string, resource: any) {
    const url = `${this.baseUrl_1}/${endpoint}/saveedit`;
    return this.http.post<ResponseMessage>(url, resource);
  }


  createUneEvaluationRessource<T>(endpoint: string, resource: T): Observable<ResponseMessage> {
    const url = `${this.baseUrl_1}/${endpoint}/save`;
    return this.http.post<ResponseMessage>(url, resource, this.httpOptions);
  }

  ajouterUneRessource<TRequest, TResponse = void>(endpoint: string, resource: TRequest) {
    const url = `${this.baseUrl_1}/${endpoint}/save`;
    return this.http.post<ApiResponse<TResponse>>(url, resource, this.httpOptions);
  }

  updateUneReource(endpoint: string, id: number, value: any) {
    const url = `${this.baseUrl_1}/${endpoint}/update/${id}`;
    return this.http.put<ResponseMessage>(url, value);
  }

  editerUneRessource<TRequest, TResponse = void>(endpoint: string, id: number, resource: TRequest) {
    const url = `${this.baseUrl_1}/${endpoint}/update/${id}`;
    return this.http.put<ApiResponse<TResponse>>(url, resource, this.httpOptions);
  }

  updateNotesEvaluationsReource(endpoint: string, id: number, value: any) {
    const url = `${this.baseUrl_1}/${endpoint}/update/${id}/notes`;
    return this.http.put<ResponseMessage>(url, value);
  }

  editerNotesRessource<TRequest, TResponse = void>(endpoint: string, id: number, resource: TRequest) {
    const url = `${this.baseUrl_1}/${endpoint}/update/${id}/notes`;
    return this.http.put<ApiResponse<TResponse>>(url, resource, this.httpOptions);
  }



  createRessource<T>(endpoint: string, resource: T): Observable<DataResult<T>> {
    const url = `${this.baseUrl_1}/${endpoint}/save`;
    return this.http.post<DataResult<T>>(url, resource, this.httpOptions);
  }

  genererBulletinEleveResource<T>(endpoint: string, eleveId: number, semestre: number, annee: number) {
    const url = `${this.baseUrl_1}/${endpoint}/eleve/${eleveId}/semestre/${semestre}/annee/${annee}`;
    return this.http.post<ResponseMessage>(url, this.httpOptions);
  }

  genererUneResource<T>(endpoint: string, classeId: number, semestre: number, annee: number) {
    const url = `${this.baseUrl_1}/${endpoint}/generer/classe/${classeId}/semestre/${semestre}/annee/${annee}`;
    return this.http.post<ResponseMessage>(url, this.httpOptions);
  }

  genererBulletinPourEleve(eleveUuid: string, periodeScolaireUuid: string): Observable<ApiResponse<any>> {
    const url = `${this.baseUrl_1}/bulletin/eleve/${eleveUuid}/periodescolaire/${periodeScolaireUuid}`;
    return this.http.post<ApiResponse<any>>(url, null, this.httpOptions);
  }

  genererBulletinsPourClasse(classeUuid: string, periodeScolaireUuid: string): Observable<ApiResponse<any[]>> {
    const url = `${this.baseUrl_1}/bulletin/classe/${classeUuid}/periodescolaire/${periodeScolaireUuid}`;
    return this.http.post<ApiResponse<any[]>>(url, null, this.httpOptions);
  }

  updateResource<T>(endpoint: string, id: number, resource: Partial<T>): Observable<T> {
    const url = `${this.baseUrl_1}/${endpoint}/update/${id}`;
    return this.http.put<T>(url, resource, this.httpOptions);
  }


  deleteResource<T>(endpoint: string, id: number) {
    const url = `${this.baseUrl_1}/${endpoint}/'delete'/${id}`;
    return this.http.delete<ResponseMessage>(url, this.httpOptions);
  }

  faireAppelV1(request: FaireAppelRequest): Observable<any> {
    const url = `${this.baseUrl_1}/attendancerecord/enseignant/faire-appel`;
    return this.http.post<any>(url, request);
  }

  faireAppel<TRequest, TResponse = void>(endpoint: string, resource: TRequest) {
    const url = `${this.baseUrl_1}/${endpoint}/enseignant/faire-appel`;
    return this.http.post<ApiResponse<TResponse>>(url, resource);
  }


  getAppelDuJour(courseId: number, attendanceDate: string): Observable<AttendanceRecordResponse[]> {
    return this.getResourceList(`attendancerecord/course/${courseId}/date/${attendanceDate}`);
  }

  getDetailsEvaluation(evalId: number): Observable<EvaluationDetailResponse> {
    return this.http.get<EvaluationDetailResponse>(
      `${this.baseUrl_1}/evaluation/${evalId}/details`,

    );
  }

  getServicesEleve(inscriptionId: number): Observable<ServiceEleveResponse[]> {
    const url = `${this.baseUrl_1}/inscriptions/${inscriptionId}/services`;

    return this.http.get<ServiceEleveResponse[]>(
      url,
      this.httpOptions
    ).pipe(
      tap(response =>
        console.log('Services élève :', response)
      ),
      catchError(error => {
        console.error(
          'Erreur API services élève :',
          error
        );
        return throwError(() => error);
      })
    );
  }

  inscrireEleveService(request: InscrireEleveServiceRequest): Observable<void> {

    const url = `${this.baseUrl_1}/inscriptions/services`;

    return this.http.post<void>(
      url,
      request,
      this.httpOptions
    ).pipe(
      tap(() =>
        console.log('Souscriptions et remises élève enregistrées.')
      ),
      catchError(error => {
        console.error(
          'Erreur API inscription services élève :',
          error
        );
        return throwError(() => error);
      })
    );
  }
}
