# Frontend

React 19 + Vite single-page application. API request and response shapes are defined in [`../docs/openapi.yaml`](../docs/openapi.yaml); the backend is not implemented yet.

## Local development

```sh
npm install
npm run dev
```

Use `npm run build` for a production build and `npm run lint` for ESLint. Set `VITE_API_PROXY_TARGET` in `.env.local` to point the Vite `/api` proxy at a local API service; it defaults to `http://localhost:8000`.

## Page routes

| Path | Current page |
| --- | --- |
| `/` | Home |
| `/events` | Events and announcements |
| `/bible-study` | Four-year Bible study curriculum |
| `/resources` | Academic and spiritual resources |
| `/gallery` | Gallery |
| `/bahre-hasab` | Ethiopian Orthodox calendar |
| `/contact` | Contact and feedback form |

The `/events` page displays community events and announcements using local mock data until the backend endpoints are available. Ethiopian Calendar date integration is pending the shared date helper from FE-01.

Routes still needed for the approved product scope are listed in [`../docs/architecture.md`](../docs/architecture.md#baseline-gaps).
