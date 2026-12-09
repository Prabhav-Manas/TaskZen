import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { LoaderService } from './core/services/loader/loader.service';
import { TokenService } from './core/services/token/token.service';
import { SessionService } from './core/services/session/session.service';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css']
})
export class AppComponent implements OnInit{
  isLoading = false;
  label = '';

  constructor(private loaderService: LoaderService, private cdr: ChangeDetectorRef, private tokenService: TokenService, private sessionService: SessionService){}

  ngOnInit(): void {
    this.sessionService.restoreSession();

    this.loaderService.loader$.subscribe((state) => {
      this.isLoading = state.isLoading;
      this.label = state.label;
      this.cdr.detectChanges();
    });
  }
}
