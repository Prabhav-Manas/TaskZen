
import { Injectable } from '@angular/core';

import {
  HttpEvent,
  HttpHandler,
  HttpInterceptor,
  HttpRequest,
  HttpErrorResponse
} from '@angular/common/http';

import {
  Observable,
  catchError,
  switchMap,
  throwError
} from 'rxjs';

import { TokenService } from '../services/token/token.service';
import { AuthService } from '../services/auth/auth.service';
import { SessionService } from '../services/session/session.service';

@Injectable()
export class AuthInterceptor implements HttpInterceptor {

  private readonly retryHeader = 'X-Auth-Retry';

  constructor(
    private tokenService: TokenService,
    private authService: AuthService,
    private sessionService: SessionService
  ) {}

  intercept(
    req: HttpRequest<any>,
    next: HttpHandler
  ): Observable<HttpEvent<any>> {

    const token = this.tokenService.getAccessToken();

    const authReq = this.addCredentials(req, token);

    return next.handle(authReq).pipe(

      catchError((error: HttpErrorResponse) => {

        if (error.status !== 401) {
          return throwError(() => error);
        }

        if (
          this.isAuthEndpoint(req.url) ||
          req.headers.has(this.retryHeader)
        ) {
          return throwError(() => error);
        }

        const requestToken = authReq.headers
          .get('Authorization')
          ?.replace(/^Bearer\s+/i, '');

        const currentToken = this.tokenService.getAccessToken();

        // No access token: let the caller or route guard handle it.
        if (!currentToken) {
          return throwError(() => error);
        }

        // Another request has already refreshed the access token.
        if (requestToken && requestToken !== currentToken) {
          return next.handle(
            this.addCredentials(
              req,
              currentToken,
              true
            )
          );
        }

        // Refresh using the HTTP-only refresh cookie.
        return this.authService.refreshToken().pipe(

          switchMap((res) => {

            this.tokenService.setAccessToken(res.accessToken);

            this.sessionService.startSession(res.accessToken);

            return next.handle(
              this.addCredentials(
                req,
                res.accessToken,
                true
              )
            );
          }),

          catchError((refreshError) => {

            this.sessionService.logout(
              'Your session has expired. Please sign in again.'
            );

            return throwError(() => refreshError);
          })

        );

      })

    );
  }

  private addCredentials(
    req: HttpRequest<any>,
    token: string | null,
    isRetry = false
  ): HttpRequest<any> {

    let headers = req.headers.delete(this.retryHeader);

    if (token) {
      headers = headers.set(
        'Authorization',
        `Bearer ${token}`
      );
    }

    if (isRetry) {
      headers = headers.set(this.retryHeader, 'true');
    }

    return req.clone({
      headers,
      withCredentials: true
    });
  }

  private isAuthEndpoint(url: string): boolean {

    const authEndpoints = [
      '/auth/signup',
      '/auth/signin',
      '/auth/refresh-token',
      '/auth/signout',
      '/auth/verify-email/',
      '/auth/resend-verification',
      '/auth/forgot-password',
      '/auth/verify-otp',
      '/auth/resend-otp',
      '/auth/reset-password/'
    ];

    return authEndpoints.some(endpoint =>
      url.includes(endpoint)
    );
  }
}