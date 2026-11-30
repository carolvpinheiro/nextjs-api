# 🍓 JamJar

JamJar is a Next.js frontend for the Laravel Project Management Workspace API, built for Assessment 3 at North Metropolitan TAFE. It brings projects, tasks, checklists, milestones, and comments into one workspace.

## Technology

- **Next.js 15 App Router and JavaScript** for routing and interactive pages.
- **Tailwind CSS** for responsive layouts, consistent styling, and reusable UI components.
- **Laravel API** for authentication and workspace data. JamJar saves the login session in the browser's session storage and sends the bearer token on authenticated requests.

## Assessment 3 materials

Sign in with your North Metropolitan TAFE account and open the
[Web Application Development course on Blackboard](https://blackboard.northmetrotafe.wa.edu.au/ultra/courses/_13770_1/cl/outline)
to access the Assessment 3 instructions and supporting materials.

To test the deployed application, open the
[JamJar sign-in page](https://nextjs-api-k4e2.vercel.app/login)
and sign in with the demo client account provided in the assessment submission.

## Run locally

Install Node.js 20 or later and start your Laravel API. In the root of this repository, install the dependencies:

```bash
npm ci
```

Create `.env.local` with the base URL of your API, including its version prefix:

```dotenv
NEXT_PUBLIC_API_URL=http://127.0.0.1:8000/api/v1
```

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) and sign in with an account from the configured workspace.

## Pages

| Route | Purpose |
| --- | --- |
| `/` | Home |
| `/login` | Sign in and sign out |
| `/projects` | Browse, create, edit, and delete projects |
| `/projects/[id]` | View a project and manage its tasks, milestones, and comments |
| `/tasks` | Browse workspace tasks |
| `/tasks/[taskId]` | View a task and manage its checklist and comments |

## Project structure

- `app/` contains the App Router pages and shared layout.
- `components/` contains reusable UI such as cards, forms, and icons.
- `lib/` contains API request functions for projects, tasks, users, milestones, checklist items, and comments.
- `styles/` contains global styles.

## API usage

Sign-in calls `POST /auth/login`. The frontend uses the configured API base URL for `/projects`, `/tasks`, `/users`, `/milestones`, `/checklist-items`, and `/comments`. Several write operations return `202 Accepted`; the interface can refresh the relevant list to check whether the change has been saved.

[Project Management Workspace API documentation](https://documenter.getpostman.com/view/30237461/2sBY4HT3hk)

## Checks and deployment

```bash
npm run eslint
npm run build
npm run start
```

For a hosted build, set `NEXT_PUBLIC_API_URL` to the HTTPS Laravel API URL before building. The Laravel API must allow requests from the frontend's origin. Deploy the current build to a host that supports Next.js and its dynamic routes. A static export requires the dynamic paths to be available at build time or the detail pages to be adapted for static hosting.

**Live deployment:** Pending verification.
