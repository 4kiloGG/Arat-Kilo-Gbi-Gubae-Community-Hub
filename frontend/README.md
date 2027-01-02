# Frontend

React 19 + Vite single-page application. API request and response shapes are defined in [`../docs/openapi.yaml`](../docs/openapi.yaml); the backend is not implemented yet.

## Local development

```sh
npm install
npm run dev
```

Use `npm run build` for a production build and `npm run lint` for ESLint. Set `VITE_API_PROXY_TARGET` in `.env.local` to point the Vite `/api` proxy at a local API service; it defaults to `http://localhost:8000`.

## Page routes

Public routes (not wrapped in `ProtectedRoute`):

| Path | Page | Status |
| --- | --- | --- |
| `/` | Home (`ዋና ገጽ`) | Existing |
| `/about` | About Us (`ስለ እኛ`) | Placeholder |
| `/divisions` | Divisions (`ክፍላት`) | Placeholder |
| `/resources` | Academic and spiritual resources (`ግብአቶች`) | Existing |
| `/events` | Events and announcements (`መርሐ ግብራት`) | Implemented with mock data; API routes planned |
| `/gallery` | Gallery (`ፎቶዎች`) | Existing |
| `/bahre-hasab` | Ethiopian Orthodox calendar (`ባህረ ሐሳብ`) | Existing (reuses `src/utils/ethiopianDate.js`) |
| `/volunteering` | Volunteering (`በጎ አድራጎት`) | Paginated open opportunities, urgent highlights, and loading/empty/error states; fixture data pending BE-03 |
| `/hymns` | Hymns (`መዝሙር`) | Placeholder |
| `/bible-study` | Four-year Bible study curriculum (`የመጽሐፍ ቅዱስ ጥናት`) | Existing |
| `/contact` | Contact and feedback form (`አግኙን`) | Existing |
| `/login` | Mock Sign In (`ወደ መለያዎ ይግቡ`) | Mock session only (no passwords/tokens) |

Protected routes (guarded by `ProtectedRoute` + `AuthContext` mock session):

| Path | Page | Allowed mock roles | Status |
| --- | --- | --- | --- |
| `/family` | Family Allocation (`ቤተሰብ ምደባ`) | `member`, `hawarya`, `media_team` | Placeholder |
| `/dashboard/hawaryat` | Hawaryat Dashboard (`የሐዋርያት ዳሽቦርድ`) | `hawarya` | Placeholder |
| `/dashboard/media` | Media Dashboard (`የሚዲያ ዳሽቦርድ`) | `media_team` | Placeholder |

Unknown paths redirect to `/`.

## Brand color variables

All reusable color tokens are defined in `:root` inside [`src/index.css`](src/index.css). Do not hardcode hex, `rgb()`, `rgba()`, or named colors inside components or page styles — reference these variables instead.

| Name | Hex | 100% | 50% | 25% | RGB channel |
| --- | --- | --- | --- | --- | --- |
| Golden Yellow | `#FFE500` | `--color-golden-yellow` | `--color-golden-yellow-50` | `--color-golden-yellow-25` | `--color-golden-yellow-rgb` |
| Dark Green | `#022118` | `--color-dark-green` | `--color-dark-green-50` | `--color-dark-green-25` | `--color-dark-green-rgb` |
| Faded Yellow | `#FFFC76` | `--color-faded-yellow` | `--color-faded-yellow-50` | `--color-faded-yellow-25` | `--color-faded-yellow-rgb` |
| White | `#FFFFFF` | `--color-white` | `--color-white-50` | `--color-white-25` | `--color-white-rgb` |
| Black | `#000000` | `--color-black` | `--color-black-50` | `--color-black-25` | `--color-black-rgb` |

Common semantic tokens mapped to the palette above:

- **Brand / accent**: `--primary`, `--primary-light`, `--secondary`, `--accent`, `--focus-ring`
- **Backgrounds & surfaces**: `--bg-primary`, `--bg-secondary`, `--bg-tertiary`, `--bg-dark`, `--card-bg`, `--surface-elevated`, `--surface-input`, `--surface-overlay`
- **Text**: `--text-main`, `--text-secondary`, `--text-dim`, `--text-light`, `--text-on-primary`
- **Borders & shadows**: `--border-color`, `--border-subtle`, `--border-accent`, `--shadow-color`
- **Podium / status**: `--gold`, `--silver`, `--bronze`, `--color-success`, `--color-success-bg`, `--color-success-border`, `--color-error-text`, `--color-error-text-light`, `--color-error-bg`, `--color-error-border`

For custom opacity steps, use `rgba(var(--color-*-rgb), <alpha>)` (for example, `rgba(var(--color-golden-yellow-rgb), 0.15)`).

Tests run with `npm test` (both `node --test src/utils/*.test.js` and `vitest run`).
