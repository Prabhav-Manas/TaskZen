import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { AuthService } from 'src/app/core/services/auth/auth.service';
import { LoaderService } from 'src/app/core/services/loader/loader.service';
import { SessionService } from 'src/app/core/services/session/session.service';
import { TokenService } from 'src/app/core/services/token/token.service';
import { UserStateService } from 'src/app/core/services/user-state/user-state.service';

@Component({
  selector: 'app-header',
  templateUrl: './header.component.html',
  styleUrls: ['./header.component.css']
})
export class HeaderComponent implements OnInit{
  isSidebarOpen = false;

  constructor(private authService:AuthService, private tokenService:TokenService, private router:Router, private toastr:ToastrService, private loaderService:LoaderService, private userStateService:UserStateService, private sessionService:SessionService){}

  ngOnInit(): void {
    
  }

  toggleSidebar(){
    this.isSidebarOpen = !this.isSidebarOpen;
  }

  onCloseSideBar(){
    this.isSidebarOpen=false;
  }

  logout(){
    // this.loaderService.show('Signing out');

    // this.authService.signout().subscribe({next:(res)=>{
    //   if(res.status===200){
    //     this.tokenService.clearTokens();
    //     this.router.navigate(['/']);

    //     this.toastr.success(res.message, 'Sign out Sucessful!');

    //     this.userStateService.clearUser();
    //   }

    //   this.loaderService.hide();
    // }, error:(error)=>{
    //   this.tokenService.clearTokens(); //still logout
    //   this.router.navigate(['/']);

    //   this.toastr.error(error.error.message, 'Sign out Error!');

    //   this.loaderService.hide();
    // }})


    this.sessionService.signout().subscribe({
      next: () => {
        this.toastr.success('You have signed out successfully.', 'Signed Out');
      },
      error: (error:any) => {
        console.log('Signout Error:', error);
        this.toastr.warning('Your local session was cleared, but the server could not confirm signout.', 'Signed Out');
      }
    });
  }
}
