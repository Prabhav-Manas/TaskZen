import { Component, inject, OnInit } from '@angular/core';
import { FormBuilder, FormControl, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { AuthStateService } from 'src/app/core/services/auth-state/auth-state.service';
import { AuthService } from 'src/app/core/services/auth/auth.service';
import { LoaderService } from 'src/app/core/services/loader/loader.service';

@Component({
  selector: 'app-forgot-password',
  templateUrl: './forgot-password.component.html',
  styleUrls: ['./forgot-password.component.css']
})
export class ForgotPasswordComponent implements OnInit{
  forgotPasswordForm!: FormGroup;

  toastr = inject(ToastrService);

  constructor(private fb:FormBuilder, private authService:AuthService, private authStateService:AuthStateService, private router:Router, private loaderService:LoaderService){
    this.forgotPasswordForm=this.fb.group({
      email:new FormControl('', [Validators.required, Validators.pattern(/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/)])
    })
  }

  ngOnInit(): void {
    
  }


  onSubmit(): void {
    if (this.forgotPasswordForm.invalid) {
      this.forgotPasswordForm.markAllAsTouched();
      return;
    }

    this.loaderService.show('Sending OTP');

    const email = this.forgotPasswordForm.value.email.trim().toLowerCase();

    this.authStateService.setEmail(email);
    localStorage.setItem('resetEmail', email);

    this.authService.forgotPassword({ email }).subscribe({
      next: (res) => {
        if (res.status === 200) {
          this.router.navigate(['/auth/otp']);

          this.toastr.success(res.message, 'OTP Request Successful!');
        }

        this.loaderService.hide();
      },

      error: (error) => {
        console.log('Forgot Password Error:', error);
        this.toastr.error(error.error?.message || 'Unable to process your request.', 'Forgot Password Failed');

        this.loaderService.hide();
      }
    });
  }
}
