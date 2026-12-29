import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, throwError } from 'rxjs';
import { catchError, tap } from 'rxjs/operators';
import { environment } from '../../../../environments/environment';
import { DataResult } from '../../../core/datamodel/data-model';
import { EtatFinancier } from '../../../core/models/comptabilite/etatfinancier/etat-financier-model';
import { RelanceCibleeRequest, RelanceCreationResponse, RelanceGlobaleRequest, RelanceGlobaleResponse, RelanceParentDashboard } from '../../../core/models/comptabilite/relance/relance-globale-request.model';
import { ResponseMessage } from '../../../core/response/response-message';
import { ApiResponse } from '../../../core/datamodel/api-response.model';

@Injectable({
  providedIn: 'root'
})
export class ComptabiliteResourceService {

  baseUrl_1 = environment.apiBaseUrl;
  comptabiliteUrl = this.baseUrl_1 + '/comptabilite';

  httpOptions = {
    headers: new HttpHeaders({
      'Accept': 'application/json',
      'Content-Type': 'application/json'
    })
  }

  constructor(private readonly http: HttpClient) { }


  getResourceList<T>(endpoint: string): Observable<T[]> {
    const url = `${this.comptabiliteUrl}/${endpoint}`;
    return this.http.get<T[]>(url, this.httpOptions);
  }

  getResourceListByElement<T>(endpoint: string, id: number): Observable<T[]> {
    const url = `${this.comptabiliteUrl}/${endpoint}/${id}`;
    return this.http.get<T[]>(url, this.httpOptions);
  }

  getResourcePaged<T>(endpoint: string, page: number, size: number): Observable<DataResult<T>> {
    const url = `${this.comptabiliteUrl}/${endpoint}/page`;
    const params = new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString());

    return this.http.get<DataResult<T>>(url, {
      ...this.httpOptions,
      params,
    });
  }

  getResourceByIdPaged<T>(endpoint: string, id: any, page: number, size: number): Observable<DataResult<T>> {
    const url = `${this.comptabiliteUrl}/${endpoint}/${id}/page`;
    const params = new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString());

    return this.http.get<DataResult<T>>(url, {
      ...this.httpOptions,
      params,
    });
  }

  fetchFilterByElementDataTable<T>(endpoint: string, id: any, page: number, size: number, filters?: any): Observable<DataResult<T>> {
    let url = `${this.baseUrl_1}/${endpoint}/${id}`;

    if (filters) {
      const encodedFilters = encodeURIComponent(JSON.stringify(filters));
      url = `${url}/filtered/page?filtre=${encodedFilters}&page=${page}&size=${size}`;
    } else {
      url = `${url}?page=${page}&size=${size}`;
    }

    console.log('URL:', url); // Debug URL

    return this.http.get<DataResult<T>>(url, this.httpOptions).pipe(
      tap(response => console.log('Réponse API:', response)),
      catchError(error => {
        console.error('Erreur API:', error);
        return throwError(() => error);
      })
    );
  }

  fetchFilterDataTable<T>(endpoint: string, page: number, size: number, filters?: any): Observable<DataResult<T>> {
    let url = `${this.comptabiliteUrl}/${endpoint}`;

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
    const url = `${this.comptabiliteUrl}/${endpoint}/filtered/page`;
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

  recupererUneResource<T>(endpoint: string, id: number): Observable<T> {
    const url = `${this.comptabiliteUrl}/${endpoint}/${id}`;
    return this.http.get<T>(url, this.httpOptions);
  }

  afficherDetailsResource<T>(endpoint: string, id: number): Observable<T> {
    const url = `${this.comptabiliteUrl}/${endpoint}/details/${id}`;
    return this.http.get<T>(url, this.httpOptions);
  }

  creerUneRessource<T>(endpoint: string, resource: T) {
    const url = `${this.comptabiliteUrl}/${endpoint}/save`;
    return this.http.post<ResponseMessage>(url, resource, this.httpOptions);
  }

  generersUneResource<T>(endpoint: string, classeId: number) {
    const url = `${this.comptabiliteUrl}/${endpoint}/generer/${classeId}`;
    return this.http.post<ResponseMessage>(url, this.httpOptions);
  }

  genererUneResource<T>(endpoint: string, classeId: number, mois: number, annee: number) {
    const url = `${this.comptabiliteUrl}/${endpoint}/generer/${classeId}/mois/${mois}/annee/${annee}`;
    return this.http.post<ResponseMessage>(url, this.httpOptions);
  }

  genererUneResourceClasse<T>(endpoint: string, resource: T) {
    const url = `${this.comptabiliteUrl}/${endpoint}/generer`;
    return this.http.post<ResponseMessage>(url, resource, this.httpOptions);
  }

  regulariserRemiseFacture(
    factureId: number,
    resource: { ligneFactureId: number; montantFinal: number; motifRegularisation: string; }) {

    const endpoint = `facture/${factureId}/regulariser-remise`;

    return this.http.post<ApiResponse<void>>(`${this.comptabiliteUrl}/${endpoint}`, resource, this.httpOptions);
  }

  regulariserRemiseServicesFacture(
    factureId: number,
    resource: { lignes: { ligneFactureId: number; montantFinal: number; }[]; motifRegularisation: string; }) {

    const endpoint = `facture/${factureId}/regulariser-remise-services`;

    return this.http.post<ApiResponse<void>>(`${this.comptabiliteUrl}/${endpoint}`, resource, this.httpOptions);
  }

  modifierUneRessource<T>(endpoint: string, id: number, resource: T) {
    const url = `${this.comptabiliteUrl}/${endpoint}/update/${id}`;
    return this.http.put<ResponseMessage>(url, resource, this.httpOptions);
  }

  modifierPieceJointeRessource(endpoint: string, id: number, file: File) {
    const url = `${this.comptabiliteUrl}/${endpoint}/${id}/piece-jointe`;
    const formData = new FormData();
    formData.append('file', file, file.name);
    return this.http.put<ResponseMessage>(url, formData);
  }

  supprimerUneResource<T>(endpoint: string, id: number) {
    const url = `${this.comptabiliteUrl}/${endpoint}/'delete'/${id}`;
    return this.http.delete<ResponseMessage>(url, this.httpOptions);
  }


  changeEtatResource<T>(endpoint: string, id: number, resource: Partial<T>): Observable<any> {
    const url = `${this.comptabiliteUrl}/${endpoint}/${id}/changeretat`;
    return this.http.patch<ResponseMessage>(url, resource, this.httpOptions);
  }

  executerActionResource(endpoint: string, id: number, action: string): Observable<string> {
    const url = `${this.comptabiliteUrl}/${endpoint}/${id}/${action}`;
    return this.http.patch(url, {}, {
      ...this.httpOptions, responseType: 'text'
    });
  }

  confirmerPaiement(id: number): Observable<ResponseMessage> {
    return this.http.patch<ResponseMessage>(
      `${this.comptabiliteUrl}/payement/${id}/confirmer`,
      {}
    );
  }

  rejeterPaiement(id: number, motif: string): Observable<ResponseMessage> {
    return this.http.patch<ResponseMessage>(
      `${this.comptabiliteUrl}/payement/${id}/rejeter`,
      {
        motif: motif
      }
    );
  }

  enregistrerExercicetWithFiles<T>(endpoint: string, formData: FormData) {
    const url = `${this.comptabiliteUrl}/${endpoint}/enregistrerwithfiles`;
    return this.http.post<ResponseMessage>(url, formData);
  }

  enregistrerResourcetWithFiles<T>(endpoint: string, formData: FormData) {
    const url = `${this.comptabiliteUrl}/${endpoint}/enregistrerwithfiles`;
    return this.http.post<ResponseMessage>(url, formData);
  }

  obtenirEtatFinancier(): Observable<EtatFinancier> {
    return this.http.get<EtatFinancier>(`${this.comptabiliteUrl}/etat-financier`);
  }
  //
  relancerGlobalement(request: RelanceGlobaleRequest): Observable<RelanceGlobaleResponse> {
    return this.http.post<RelanceGlobaleResponse>(
      `${this.comptabiliteUrl}/relances/global`,
      request
    );
  }

  creerRelanceCiblee(request: RelanceCibleeRequest): Observable<RelanceCreationResponse> {
    return this.http.post<RelanceCreationResponse>(
      `${this.comptabiliteUrl}/relances/ciblee`,
      request
    );
  }

  fetchRelancesFilteredDataTable(
    page: number, size: number,
    filtre: {
      parentUuid?: string;
      createurUuid?: string;
      type?: string;
      statut?: string;
    }
  ): Observable<any> {

    let params = new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString());

    if (filtre.parentUuid) {
      params = params.set('parentUuid', filtre.parentUuid);
    }

    if (filtre.createurUuid) {
      params = params.set('createurUuid', filtre.createurUuid);
    }

    if (filtre.type) {
      params = params.set('type', filtre.type);
    }

    if (filtre.statut) {
      params = params.set('statut', filtre.statut);
    }

    return this.http.get<any>(
      `${this.comptabiliteUrl}/relances/filtered/page`,
      {
        ...this.httpOptions,
        params
      }
    );
  }

  dernierRelanceParents(): Observable<RelanceParentDashboard[]> {
    return this.http.get<RelanceParentDashboard[]>(`${this.comptabiliteUrl}/relances/parents-relances`);
  }

}
