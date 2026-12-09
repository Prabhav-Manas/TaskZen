
import { Injectable, OnDestroy } from '@angular/core';
import { EMPTY, Subscription, catchError, finalize, tap, timer } from 'rxjs';

import { TokenService } from '../token/token.service';
import { UserStateService } from '../user-state/user-state.service';
import { Router } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { AuthService } from '../auth/auth.service';

@Injectable({
  providedIn: 'root'
})
export class SessionService implements OnDestroy {

  private expirySubscription?: Subscription;
  private isLoggingOut = false;

  // Refresh 30 seconds before access-token expiry.
  private readonly refreshBuffer = 30 * 1000;

  constructor(
    private tokenService: TokenService,
    private userStateService: UserStateService,
    private router: Router,
    private toastr: ToastrService,
    private authService: AuthService
  ) {}

  private getTokenExpiry(token: string): number | null {

    try {
      const payload = token.split('.')[1];

      if (!payload) return null;

      const base64 = payload
        .replace(/-/g, '+')
        .replace(/_/g, '/');

      const decoded = JSON.parse(atob(base64));

      return typeof decoded.exp === 'number'
        ? decoded.exp * 1000
        : null;

    } catch {
      return null;
    }
  }

  startSession(token: string): void {

    this.expirySubscription?.unsubscribe();

    this.isLoggingOut = false;

    const expiryTime = this.getTokenExpiry(token);

    if (!expiryTime) {
      this.logout('Invalid authentication token.');
      return;
    }

    const remainingTime = expiryTime - Date.now();

    const refreshDelay = Math.max(
      0,
      remainingTime - this.refreshBuffer
    );

    this.expirySubscription = timer(refreshDelay).subscribe(() => {
      this.refreshSession();
    });
  }

  private refreshSession(): void {

    this.authService.refreshToken().pipe(

      tap((res) => {

        this.tokenService.setAccessToken(res.accessToken);

        this.startSession(res.accessToken);

      }),

      catchError(() => {

        this.logout(
          'Your session has expired. Please sign in again.'
        );

        return EMPTY;
      })

    ).subscribe();
  }

  restoreSession(): void {
    const accessToken = this.tokenService.getAccessToken();

    if (accessToken) {
      this.startSession(accessToken);
      return;
    }

    // Only attempt restoration when there is a previously stored user.
    const user = this.userStateService.getUser();

    if (!user) {
      return;
    }

    this.authService.refreshToken().subscribe({
      next: (res) => {
        this.tokenService.setAccessToken(res.accessToken);
        this.startSession(res.accessToken);
      },
      error: () => {
        this.logout();
      }
    });
  }

  logout(message?: string): void {

    if (this.isLoggingOut) return;

    this.isLoggingOut = true;

    this.expirySubscription?.unsubscribe();
    this.expirySubscription = undefined;

    this.tokenService.clearTokens();
    this.userStateService.clearUser();

    if (message) {
      this.toastr.warning(message, 'Logged Out');
    }

    this.router.navigate(['/auth/signin']);
  }

  // signout() {
  //   return this.authService.signout().pipe(
  //     tap(() => {
  //       // Server successfully revoked the session.
  //     }),
  //     catchError((error) => {
  //       // Local logout must still happen if the network fails.
  //       throw error;
  //     }),
  //     finalize(() => {
  //       this.logout();
  //     })
  //   );
  // }

  signout() {
    return this.authService.signout().pipe(
      finalize(() => {
        this.logout();
      })
    );
  }

  ngOnDestroy(): void {
    this.expirySubscription?.unsubscribe();
  }
}
