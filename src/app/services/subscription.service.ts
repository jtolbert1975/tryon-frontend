import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface CurrentUser {
  tier: string;
  generations_remaining: number;
  accessory_limit: number;
}

@Injectable({ providedIn: 'root' })
export class SubscriptionService {
  private http = inject(HttpClient);
  private apiUrl = environment.apiUrl;

  checkout(tier: string): Observable<{ checkout_url: string }> {
    return this.http.post<{ checkout_url: string }>(
      `${this.apiUrl}/subscribe`,
      { tier }
    );
  }

  billingPortal(): Observable<{ portal_url: string }> {
    return this.http.post<{ portal_url: string }>(`${this.apiUrl}/billing-portal`, {});
  }

  getCurrentUser(): Observable<CurrentUser> {
    return this.http.get<CurrentUser>(`${this.apiUrl}/user`);
  }
}