# Studexa — Student Management REST API

**Course:** BASDLI507 · AI Assisted Software Development Lab  
**Project:** Student API / Backend Service  
**Prepared by:** Fathima Noorain

Studexa replaces a shared student spreadsheet with a MongoDB-backed REST API and a React interface.

## Requirements
- Node.js 18+
- MongoDB local installation or MongoDB Atlas connection string
- npm
- Optional: Postman or curl for API testing

## Project structure
```text
Studexa/
├── server/
│   ├── server.js
│   ├── config/db.js
│   ├── models/Student.js
│   ├── models/User.js
│   ├── routes/studentRoutes.js
│   ├── routes/authRoutes.js
│   ├── middleware/authMiddleware.js
│   ├── middleware/errorMiddleware.js
│   ├── utils/asyncHandler.js
│   ├── .env.example
│   └── package.json
└── client/
    ├── src/
    │   ├── App.jsx
    │   ├── main.jsx
    │   ├── api/studentService.js
    │   └── styles.css
    ├── index.html
    └── package.json
```

## 1. Configure the backend
Open a terminal in `server`:
```bash
npm install
```
Copy `.env.example` to `.env`, then set your MongoDB connection string and secrets:
```env
PORT=3001
MONGO_URI=mongodb://127.0.0.1:27017/studexa
JWT_SECRET=replace_with_a_long_random_secret
JWT_REFRESH_SECRET=replace_with_a_different_long_random_secret
CLIENT_URL=http://localhost:5173
```
Do not commit `.env` or share your secrets.

Start the backend:
```bash
npm run dev
```
Health check: `http://localhost:3001/health` should return `{"status":"ok"}`.

## 2. Start the React frontend
Open a second terminal in `client`:
```bash
npm install
npm run dev
```
Open the local URL printed by Vite (normally `http://localhost:5173`).

The frontend supports registration, login, listing/searching/sorting/paginating students, adding a student, and logging out. Student API requests use the JWT access token.

## 3. API contract

| Method | Endpoint | Purpose | Expected success |
|---|---|---|---|
| GET | `/api/students` | List students | 200 |
| GET | `/api/students/:id` | Get one student | 200 |
| POST | `/api/students` | Create student | 201 |
| PUT | `/api/students/:id` | Replace/update full student | 200 |
| PATCH | `/api/students/:id` | Partially update student | 200 |
| DELETE | `/api/students/:id` | Delete student | 204, empty body |
| POST | `/api/auth/register` | Register account | 201 |
| POST | `/api/auth/login` | Login | 200 |
| POST | `/api/auth/refresh` | Issue a new access token | 200 |

Student routes are protected. Send:
```http
Authorization: Bearer <accessToken>
```

### Student document
- `name`: required string
- `rollNumber`: unique string
- `email`: unique, valid email
- `marks`: array of `{ subject, score }`
- `enrolledAt`: date, defaults to now
- `isActive`: boolean, defaults to true

### Pagination, search and sorting
Example:
```http
GET /api/students?page=1&limit=10&search=ra&sort=marks
```
Response includes `success`, `data`, `total`, `page`, `limit`, and `totalPages`. `sort=marks` sorts by average marks.

## 4. Quick API test sequence
1. `POST /api/auth/register` with `{ "name":"Fathima", "email":"fathima@example.com", "password":"StrongPass123" }`.
2. Copy `accessToken` from the response.
3. Use it as a Bearer token for student requests.
4. `POST /api/students` with:
```json
{
  "name": "Meera Sharma",
  "rollNumber": "R001",
  "email": "meera@example.com",
  "marks": [
    { "subject": "Mathematics", "score": 95 },
    { "subject": "Computer Science", "score": 92 }
  ]
}
```
5. Test list, single-record, PUT, PATCH, and DELETE endpoints.
6. Test pagination/search/sort with query parameters.
7. Use `POST /api/auth/refresh` with `{ "refreshToken":"<refreshToken>" }` to receive a new access token.

## 5. Notes
- Passwords are hashed with bcryptjs; plaintext passwords are never stored.
- Access JWTs expire in 7 days, as required by the lab brief. Refresh tokens are signed with a separate secret and also expire after 30 days.
- The refresh endpoint accepts the refresh token in the request body. For a production deployment, use secure, httpOnly cookies and token rotation/revocation.
- `PUT` replaces the editable student fields; `PATCH` updates only supplied fields.
- The PDF specifies the React-to-API-to-MongoDB flow. The included React client demonstrates this flow with an authenticated student form.
- AI-generated code should be reviewed, run, and tested before submission. Configure your own database and verify the endpoints in your environment.
