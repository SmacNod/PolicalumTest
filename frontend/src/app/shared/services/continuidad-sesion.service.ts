import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { LoginResponse } from '../../models/user.model';

export interface ContinuidadEmission {
  token: string;
  expiraEnSegundos: number;
}

@Injectable({ providedIn: 'root' })
export class ContinuidadSesionService {
  private readonly base = `${environment.apiUrl}/api/v1/sesiones/continuidad`;

  constructor(private readonly http: HttpClient) {}

  emitir(): Observable<ContinuidadEmission> {
    return this.http.post<ContinuidadEmission>(`${this.base}/emitir`, {});
  }

  redimir(token: string): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${this.base}/redimir`, { token });
  }
}
