# HealthLink — Book a Doctor Consultation

A patient portal for browsing doctors, booking online consultations, and viewing consultation history.

## Stack

- TypeScript with Angular 22 (standalone app) in `frontend/`
- JavaScript (ES modules) on Node.js with Express 5 in `backend/`
- REST API
- In-memory seeded data (resets when the API restarts)

## How the project works

```mermaid
graph TD
    devCommand["npm run dev"] --> frontend["Angular website - localhost:4201"]
    devCommand --> backend["Express API - localhost:3001"]

    frontend --> load["App loads doctors and consultation history"]
    load --> proxy["Angular proxy removes /api and forwards requests to the API"]
    proxy --> getDoctors["GET /doctors"]
    proxy --> getVisits["GET /consultations"]
    getDoctors --> data["Seeded in-memory data"]
    getVisits --> data
    data --> display["Show doctors and consultation history"]

    display --> form["Choose a doctor and submit booking form"]
    form --> post["POST /consultations via proxy"]
    post --> validate["API validates doctor, type, time, and reason"]
    validate --> save["Save scheduled consultation in memory"]
    save --> refresh["Return success; frontend refreshes consultation history"]
    refresh --> proxy
```

## Run locally

Requires Node.js 20.19+ (or 22.12+) and npm.

```bash
npm install
npm run dev
```

Open <http://localhost:4201>. The Angular dev server proxies `/api` to the API at <http://localhost:3001>.

Run either part separately with `npm run start:api` or `npm run start:web`. Build the frontend with `npm run build`.

## Tests

Run both test suites from the project root:

```bash
npm test
```

- The API suite exercises the Express route handlers, including doctor listing, patient-specific consultation history, successful bookings, validation errors, and unknown routes. 
- The Angular component suite checks doctor/history rendering and simulates submitting a video consultation through the form, including the history refresh after success.

## API

| Method | Route | Purpose |
| --- | --- | --- |
| `GET` | `/doctors` | List seeded doctors |
| `POST` | `/consultations` | Validate and create a scheduled consultation |
| `GET` | `/consultations?patientId=patient-jamie-lee` | List a patient's consultations |
| `GET` | `/health` | API health check |

The booking endpoint requires `doctorId`, `type` (`Chat` or `Video`), a future ISO `preferredTime`, and a 5–500 character `reason`. It uses a fixed patient ID and in-memory storage.

## Assessment submission

1. Brief reflection and MyHealthAdvisor feedback: [`submission/reflection-and-myha-feedback.md`](submission/reflection-and-myha-feedback.md).
2. Completed HIGH5 test result: [`submission/HIGH5-Strengths-Certificate-JoyceWoo.pdf`](submission/HIGH5-Strengths-Certificate-JoyceWoo.pdf).
