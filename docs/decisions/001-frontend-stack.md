# ADR-001: Frontend Stack and UI Reference

- **Status:** Accepted (Frozen)
- **Date:** 2026-12-29

## Decision

1. **Frontend framework and build tooling:** Keep **React 19 + Vite + JavaScript** (`frontend/`) with `react-router-dom` and `frontend/src/index.css` as the single frontend stack.
2. **UI source of truth:** Use [`frontend/ui design/editable_html/፬ኪሎ ግቢ ጉባኤ — Website UI.html`](../../frontend/ui%20design/editable_html/%E1%8D%A4%E1%8A%AA%E1%88%8E%20%E1%8C%8D%E1%89%A2%20%E1%8C%89%E1%89%A3%E1%8A%A4%20%E2%80%94%20Website%20UI.html) as the single visual reference. The older PNG mockups (`frontend/ui design/png/`) have been removed.
3. **API communication:** The browser calls `/api/v1` on the same origin through [`frontend/src/services/api.js`](../../frontend/src/services/api.js). In local development, Vite proxies `/api` to `VITE_API_PROXY_TARGET` (default `http://localhost:8000`).

## Rejected Alternatives

- **Rewriting the frontend in Next.js + TypeScript + Tailwind:** Rejected because `frontend/` already implements the core layout, Bahre Hasab calculator, Bible Study curriculum and export utilities, tests, and CI checks (`lint`, `test`, `build`).
- **Maintaining dual PNG and HTML UI references:** Rejected because updates are made directly in the editable HTML prototype, causing static PNGs to drift.

## Consequences

- No second frontend toolchain may be added at the repository root.
- Frontend code must never contain database credentials, Supabase `service_role` keys, or private member data.
