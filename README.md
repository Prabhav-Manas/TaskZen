![Angular](https://img.shields.io/badge/Angular-DD0031?style=flat-square&logo=angular&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-339933?style=flat-square&logo=node.js&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-47A248?style=flat-square&logo=mongodb&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-2496ED?style=flat-square&logo=docker&logoColor=white)
![GitHub Actions](https://img.shields.io/badge/GitHub%20Actions-2088FF?style=flat-square&logo=githubactions&logoColor=white)

# 🚀 TaskZen: Plan | Trace | Achieve
## A Full-Stack Project & Task Management Application
TaskZen is a modern full-stack Project and Task Management application built using the MEAN stack (MongoDB, Express.js, Angular, and Node.js). It provides a centralized platform for managing projects, organizing tasks, collaborating with team members, and tracking project workflows.

The application follows a modular architecture with a strong emphasis on secure authentication, session management, scalable backend development, reusable frontend components, and production-oriented engineering practices.

TaskZen is being developed with Docker containerization and CI/CD automation to support consistent development, testing, and deployment workflows.

## ✨ Features
### 🔐 Authentication and Security
- User sign up with email verification
- Secure sign in with JWT-based authentication
- Short-lived Access Tokens and Refresh Tokens
- HTTP-only cookie-based refresh token storage
- Refresh token rotation to prevent refresh token reuse
- SHA-256 hashing of refresh tokens before database storage
- MongoDB-backed session management
- Session-based signout and server-side session revocation
- Automatic access-token renewal using Angular HTTP Interceptor
- Automatic logout when the session expires or refresh authentication fails
- Absolute session lifetime enforcement
- Account locked after multiple failed sign in attempts
- Rate limiting on authentication endpoints to prevent brute-force attacks
- Forgot & Reset password with OTP verification via registered email
- Secure email verification and verification email resend functionality
- Route Guards for protected navigation

### 📁 Project Management
- Create Project
- Edit Existing Project
- Delete Project
- View Project Details
- Assign multiple members to project
- Add project members
- Track project status (Active / Completed)
- Display project statistics
- Fetch and display project-related information
- UI updates after successful project operations

### 📝 Task Management
- Create tasks within a project
- Fetch and display tasks associated with a project
- View individual task details
- Project-specific task listing
- Dedicated task management services and API integration
- Integration of task information with project details

### 👥 User & Team Management
- Fetch registered users
- Assign members to project
- Multi-select dropdown for team collaboration
- Display team member information
- Avatar initials for users
- Project member management

### 🧾 UI/UX
- Responsive dashboard layout
- Responsive header and navigation
- Mobile sidebar navigation
- Dashboard with Quick Actions and Recent Projects
- Project details page
- Project statistics cards
- Team member cards
- Task listing and task details views
- Loader and popup notifications
- Reusable UI components
- Responsive layouts using Bootstrap and custom CSS

#### Reusable Components
- Header
- Card
- Button
- Modal
- Multi-Select Dropdown
- Loader
- Popup Alert

## 🛠️ Tech Stack
### Frontend
- Angular
- TypeScript
- RxJS
- Bootstrap
- HTML5
- CSS3

### Backend
- Node.js
- Express.js
- MongoDB
- Mongoose
- JSON Web Tokens (JWT)
- bcryptjs
- Crypto (Cryptographic Utilities)

### Email & Communication
- Brevo API for transactional emails.
- Email-based account verification.
- OTP-based password recovery.

### Containerization & CI/CD
- Docker
- Docker Compose
- GitHub Actions

### Deployment
- Frontend: Netlify
- Backend: Render
- Database: MongoDB Atlas

## 🧩 Architecture Highlights
### Frontend Architecture
- Modular Angular architecture
- Core, Features, and Shared module organization
- Feature-based organization for Authentication, Dashboard, Projects, and Tasks
- Centralized API service for HTTP communication
- HTTP Interceptor for attaching authentication credentials and refreshing access tokens
- Route Guards for protected navigation
- Dedicated Authentication, Session, Token, and User State services
- Dedicated Project and Task services for API integration
- RxJS-based asynchronous state management
- Reusable components and services
- Responsive UI built using Bootstrap and custom CSS

### Backend Architecture
- Modular, feature-based backend architecture
- Controller → Service → Repository design pattern
- RESTful API development using Express.js
- JWT-based authentication and authorization
- MongoDB and Mongoose for persistent data management
- Dedicated session model for refresh-token lifecycle management
- Centralized error-handling middleware
- Authentication middleware and request validation
- Secure password hashing using bcrypt

## 🔐 Authentication & Session Management
TaskZen implements a JWT-based authentication system with refresh-token rotation and server-side session management.

### Authentication Workflow
- Sign Up: User registers with their name, email, and password.
- Email Verification: A cryptographically generated verification token is sent to the registered email address.
- Sign In: After successful email verification, the user can authenticate using their credentials.
- Token Generation: The backend generates a short-lived Access Token and a Refresh Token.
- Secure Refresh Token Storage: The Refresh Token is stored in an HTTP-only cookie, while its SHA-256 hash is persisted in the MongoDB Session collection.
- Authenticated Requests: The Angular HTTP Interceptor attaches the Access Token to protected API requests.
- Automatic Token Refresh: When the Access Token expires, the interceptor initiates the Refresh Token API request.
- Refresh Token Rotation: The backend validates the existing session and rotates the refresh token, issuing a new Access Token and Refresh Token.
- Session Expiry: Sessions are subject to refresh-token expiry and an absolute session lifetime.
- Sign Out: The backend revokes the current session and clears the refresh-token cookie.

### Session Security Highlights

Security Mechanism          Implementation
Access Token                Short-lived JWT
Refresh Token               JWT stored in HTTP-only cookie
Refresh Token Storage       SHA-256 hash in MongoDB
Token Rotation              Refresh token replaced after successful refresh
Session Management          Dedicated MongoDB Session collection
Session Revocation          Server-side session revocation
Automatic Logout            Triggered when session renewal fails or the session expires
Absolute Session Lifetime   30 days
Access Token Lifetime       15 minutes
Refresh Token Lifetime      7 days

#### Security Note:
Refresh tokens are never stored in browser localStorage. The backend validates session ownership, token validity, revocation status, expiry, and stored token hash before issuing a new access token.

## 📝 Task Management Workflow
TaskZen extends project management with project-specific task management capabilities.

### Current Task Workflow
- Create Task: Users can create tasks within a project.
- Fetch Project Tasks: The application retrieves tasks associated with the selected project.
- Display Tasks: Retrieved tasks are displayed within the project interface.
- View Task Details: Users can access individual task details.

The task management module is designed to integrate with the existing project architecture, allowing project-related tasks to be managed within their respective project contexts.

# 🐳 Docker Support
TaskZen is fully containerized for local development, production, and CI pipelines.

## Docker Files
### Frontend
 - Dockerfile
 - Dockerfile.dev
### Backend
 - Dockerfile
 - Dockerfile.dev
### Docker Compose
 - docker-compose.dev.yml
 - docker-compose.prod.yml
 - docker-compose.ci.yml

⚙️ CI/CD
GitHub Actions automates the project's build workflow.

### Current pipeline includes:
 - Install Dependencies
 - Frontend Build
 - Backend Build
 - Docker Image Build
 - Container Validation
 - Continuous Integration Checks

## 📦 Installations
### Clone Repository
```bash
git clone https://github.com/Prabhav-Manas/TaskZen.git
cd TaskZen
```

### Set up Backend
```bash
cd backend
npm install
npm run dev
```

### Set up Frontend
```bash
cd frontend
npm install
ng serve
```

## 🚀 Run with Docker
### Development
```bash
docker compose -f docker-compose.dev.yml up --build
```

### Production
```bash
docker compose -f docker-compose.prod.yml up --build
```

### CI Environment
```bash
docker compose -f docker-compose.ci.yml up --build
```

### 🌐 Live Deployment
TaskZen uses the following deployment infrastructure:
- Frontend: Netlify
- Backend: Render
- Database: MongoDB Atlas

Production environment variables and secrets are configured through the respective deployment platform dashboards rather than committed to the repository.

## 🚀 Upcoming Features
- Activity logs
- Notifications
- File attachments
- Search & filter projects

## 📌 Status
- ✅ Authentication & Authorization
- ✅ Email Verification
- ✅ Password Recovery with OTP
- ✅ Refresh Token Rotation
- ✅ Session Management
- ✅ Automatic Logout
- ✅ Project CRUD
- ✅ Member Management
- ✅ Docker Configuration
- ✅ CI/CD Integration
- ✅ Task Management (Planned)

TaskZen is actively evolving with a focus on security, scalability, maintainability, and user experience.

## 👤 Author
Developed by **Prabhav Manas** Full-Stack Developer (MEAN Stack)

## Contact Info
#### Email: prabhavmanas17@gmail.com

⭐ If you find TaskZen interesting, consider giving the repository a star!