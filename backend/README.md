# CampusCore Backend API

Complete Spring Boot REST API for the CampusCore School Management System.

## Features

- **Authentication & Authorization**: JWT-based authentication with role-based access (Admin, Teacher, Student)
- **User Management**: CRUD operations for students and teachers
- **Admission Management**: Online admission form submission and status tracking
- **Attendance Management**: Mark and track student attendance
- **Fee Management**: Create, update, and track fee payments
- **Results Management**: Upload and manage student exam results

## Tech Stack

- **Framework**: Spring Boot 4.0.2
- **Database**: MySQL
- **Security**: Spring Security with JWT
- **ORM**: Spring Data JPA / Hibernate
- **Build Tool**: Maven
- **Java Version**: 21

## Prerequisites

- JDK 21 or higher
- MySQL 8.0 or higher
- Maven 3.6 or higher

## Database Setup

No manual setup needed — the app connects to a MySQL database named `campuscore2` and creates it automatically on first run (`createDatabaseIfNotExist=true`), as long as the configured MySQL user has permission to create databases.

## Configuration & Running

Credentials are read from environment variables, not hardcoded — the app fails fast at startup if any are missing:

| Variable | Purpose |
|---|---|
| `DB_PASSWORD` | Your MySQL password (`DB_USERNAME` defaults to `root`) |
| `MAIL_USERNAME` | Gmail address used to send notification emails (also used as the visible sender address) |
| `MAIL_PASSWORD` | A Gmail **App Password** (not your account password) |
| `JWT_SECRET` | Signing key for JWTs (`JwtUtil`) |

Optional (these *do* have defaults):

| Variable | Default | Purpose |
|---|---|---|
| `DB_HOST` | `localhost` | MySQL host |
| `DB_PORT` | `3306` | MySQL port |
| `DB_NAME` | `campuscore2` | MySQL database name |
| `DB_USERNAME` | `root` | MySQL user |
| `PORT` | `9090` | HTTP port the app listens on (Railway sets this automatically) |
| `FRONTEND_URL` | `http://localhost:5173` | Used to build password-reset links |
| `CORS_ALLOWED_ORIGINS` | `http://localhost:3000,http://localhost:3001,http://localhost:5173` | Comma-separated origins allowed to call this API |
| `ADMIN_USERNAME` | `admin` | Seeded Admin's username (see [Default Admin Account](#default-admin-account)) |
| `ADMIN_EMAIL` | `admin@campuscore.local` | Seeded Admin's login email |
| `ADMIN_PASSWORD` | `Admin@123` | Seeded Admin's password |

Build and run (from this `backend/` directory):
```bash
mvn clean install
DB_PASSWORD=your_mysql_password MAIL_USERNAME=you@gmail.com MAIL_PASSWORD=your_app_password JWT_SECRET=any_long_random_string mvn spring-boot:run
```

The API will start on `http://localhost:9090`

For Railway/Vercel deployment, see [`DEPLOYMENT.md`](../DEPLOYMENT.md) at the repo root.

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - User login
- `GET /api/auth/health` - Health check

### User Management
- `GET /api/user/students` - Get all students
- `GET /api/user/students/{id}` - Get student by ID
- `GET /api/user/classes` - Get all class names (Admin, Teacher)
- `GET /api/user/teachers` - Get all teachers (Admin)
- `GET /api/user/teachers/{id}` - Get teacher by ID (Admin)
- `POST /api/user/teachers` - Create teacher; emails an invite code (Admin)
- `PUT /api/user/teachers/{id}` - Update teacher (Admin)
- `DELETE /api/user/teachers/{id}` - Delete teacher (Admin)

### Admission
- `POST /api/admission/apply` - Submit admission application
- `GET /api/admission/check-status` - Check admission status
- `GET /api/admission/all` - Get all admissions (Admin)
- `GET /api/admission/{id}` - Get admission by ID (Admin)
- `PUT /api/admission/{id}/status` - Update admission status/remarks
- `DELETE /api/admission/{id}` - Delete admission

### Attendance
- `POST /api/attendance/mark` - Mark attendance
- `GET /api/attendance/all` - Get all attendance records
- `GET /api/attendance/student/{studentId}` - Get student attendance

### Results
- `POST /api/result/upload-bulk` - Upload results in bulk
- `GET /api/result/all` - Get all results
- `GET /api/result/student/{studentId}` - Get student results
- `PUT /api/result/{id}` - Update result
- `DELETE /api/result/{id}` - Delete result

### Fee Management
- `POST /api/studentmanagement/fee` - Create fee
- `GET /api/studentmanagement/fee/all` - Get all fees
- `GET /api/studentmanagement/fee/student/{studentId}` - Get student fees
- `PUT /api/studentmanagement/fee/{id}` - Update fee
- `PUT /api/studentmanagement/fee/pay/{id}` - Pay fee
- `DELETE /api/studentmanagement/fee/{id}` - Delete fee
- `GET /api/studentmanagement/fee/receipt/{id}` - Download fee receipt as PDF (Student, Admin)

### Profile
- `GET /api/teachermanagement/profile/{id}` - Get a teacher's own profile
- `GET /api/studentmanagement/profile/{id}` - Get a student's own profile

### Notifications
- `GET /api/notifications/unread/{userId}` - Get a user's unread notifications
- `PUT /api/notifications/read/{notificationId}` - Mark a notification as read

## Project Structure

```
src/main/java/com/campuscore/
├── config/          # Security and application configuration
├── controller/      # REST API controllers
├── dto/            # Data Transfer Objects
├── entity/         # JPA entities
├── repository/     # Spring Data JPA repositories
├── service/        # Business logic services
└── util/           # Utility classes (JWT, etc.)
```

## Database Schema

The application automatically creates the following tables:
- `users` - User authentication data
- `students` - Student information
- `teachers` - Teacher information
- `admissions` - Admission applications
- `attendance` - Attendance records
- `results` - Exam results
- `fees` - Fee records

## CORS Configuration

Allowed origins are configurable via `CORS_ALLOWED_ORIGINS` (comma-separated). By default, the API accepts requests from:
- http://localhost:5173 (Vite default)
- http://localhost:3000
- http://localhost:3001

In production, set `CORS_ALLOWED_ORIGINS` to the deployed frontend's URL.

## Default Admin Account

Public registration (`/api/auth/register`) only allows self-signup as **Student** or **Teacher** — it deliberately rejects any other role. So on first startup, `AdminSeeder` automatically creates exactly one Admin account for you, but only if no Admin exists yet (safe to leave running on every future restart — it no-ops once an Admin is present).

Default login (email, not username — login is by email):

| Field | Default | Override with |
|---|---|---|
| Email | `admin@campuscore.local` | `ADMIN_EMAIL` |
| Password | `Admin@123` | `ADMIN_PASSWORD` |
| Username | `admin` | `ADMIN_USERNAME` |

**Change the password after first login.** The startup log also prints a `WARN` line with the seeded credentials as a reminder.

Teacher and Student accounts are created afterward, from inside the app: Admin sends a teacher invite (emailed invite code) or approves an admission (emailed roll number), and the invitee/applicant completes self-registration with that code/roll number.

## Notes

- The application uses BCrypt for password encryption
- JWT tokens expire after 24 hours
- Database schema is auto-updated on application startup (`spring.jpa.hibernate.ddl-auto=update`)
