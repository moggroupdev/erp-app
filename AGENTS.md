# AGENTS.md - ERP App

Next.js (App Router) + React 19 + Mantine + TanStack React Query frontend. Follow existing patterns; keep changes focused.

Path alias: `@/*` → `./src/*`.

---

## Browser verification

Do **not** open the browser to verify work on every task. Browser checks use extra tokens.

Before starting a task that would change UI, layout, styling, routing, client state, or rendered data, ask the developer whether to verify in the browser. Wait for **yes** or **no**. Do not assume a default.

- **Yes:** after the change, verify the affected flow in the browser.
- **No:** skip browser verification and finish without opening the browser.

Ask again on every new task. A previous yes or no does not carry over.

---

## File encoding (Windows)

All source files must be **UTF-8** (no BOM). Never leave UTF-16 / UTF-16 LE files in the repo — they break Next.js with `Unexpected character '\0'`.

After creating or rewriting any new `.ts` / `.tsx` / `.js` / `.json` / `.md` / `.css` file on Windows:

1. Check the first ~40 bytes for nulls (`\0`) or a UTF-16 LE BOM (`FF FE`).
2. If UTF-16, re-save immediately as UTF-8 without BOM (e.g. PowerShell `[IO.File]::WriteAllText($path, $text, (New-Object Text.UTF8Encoding $false))` after reading with Unicode).
3. Do not consider the file done until that check passes.

Prefer editing existing UTF-8 files in place over delete+recreate when possible.

---

## Project structure

```
src/
├── app/[locale]/                # All routes are locale-prefixed (/en/…, /ar/…)
│   ├── layout.tsx               # Root providers + <html lang/dir>
│   ├── (inner)/                 # Authenticated ERP app (sidebar shell)
│   ├── (outer)/                 # Guest-only (e.g. login)
│   ├── (public)/                # Public pages (no auth gate)
│   └── [...not-found]/
├── components/
│   ├── global/                  # Cross-feature UI (sidebar, logo, address-card, …)
│   │   ├── data-modals/         # Shared create/edit entity modals
│   │   └── selections/          # Shared select wrappers
│   │       ├── enum-based/      # Options from `lib/constants/enums`
│   │       ├── reference-based/ # Options from `@/hooks/reference` (cached full lists)
│   │       └── remote-based/    # Options from domain APIs (server keyword + pagination)
│   ├── guards/                  # Auth + permission guards
│   ├── layouts/                 # Inner shell / page chrome
│   ├── mantine/                 # Mantine setup helpers
│   └── ui/                      # Reusable primitives (LayoutBox, sections, …)
├── contexts/
│   └── user/                    # Auth user state (context + provider + hook)
├── providers/
│   └── query.tsx                # React Query client + Devtools
├── hooks/                       # Shared hooks (private request, permissions, …)
│   └── reference/               # Cached reference data hooks
├── lib/
│   ├── api/                     # Domain API modules + query-keys/
│   ├── constants/               # Enums (incl. derived/), stale times, color palette, global flags
│   ├── helpers/                 # api-request, get-error-message, metadata, …
│   └── i18n/                    # Locales, hooks, utils, dictionaries
├── middlewares/                 # Localization (used from proxy.ts)
└── types/                       # Shared DTOs / domain types (+ reports/ for aggregate shapes)
```

Providers in `src/app/[locale]/layout.tsx`:

```
QueryProvider → UserProvider → MantineProvider → PwaProvider
```

Locale routing: `src/proxy.ts` → `src/middlewares/localization.middleware.ts` (no root `middleware.ts`).

---

## Route groups: `(inner)` / `(outer)` / `(public)`

All live under `src/app/[locale]/`. The group name is **not** in the URL — only `[locale]` and the page path are.

| Group      | Auth               | Layout behavior                                                        | When to use                                  |
| ---------- | ------------------ | ---------------------------------------------------------------------- | -------------------------------------------- |
| `(inner)`  | Must be logged in  | `AuthenticationGuard access="authenticated"` + `InnerLayout` (sidebar) | ERP feature pages (CRUD, dashboard, profile) |
| `(outer)`  | Must be logged out | `AuthenticationGuard access="guest"`                                   | Login and other guest-only flows             |
| `(public)` | Anyone             | No auth guard (no group layout today)                                  | Marketing/legal: privacy, terms, contact     |

**Behavior:**

- Unauthenticated visit to `(inner)` → redirect to `/login?from=<currentPath>`.
- Authenticated visit to `(outer)` → redirect to `from` query or `/dashboard`.
- `(public)` is reachable signed in or out; do **not** wrap it with `AuthenticationGuard` unless requirements change.
- Permission checks (`PermissionGuard` / layout `PERMISSIONS.*`) apply inside `(inner)` feature areas — separate from auth.

**Do** place new pages in the correct group by access model. **Don’t** put login under `(inner)`, or put authenticated CRUD under `(public)`.

---

## Data fetching (React Query)

| Piece       | Path                                   |
| ----------- | -------------------------------------- |
| Provider    | `src/providers/query.tsx`              |
| Query keys  | `src/lib/api/query-keys/index.ts`      |
| Stale times | `src/lib/constants/stale-times.ts`     |
| Errors      | `src/lib/helpers/get-error-message.ts` |

Defaults (in `QueryProvider`): `retry: 0`, `staleTime: 0`, `refetchOnWindowFocus: false`. Override `staleTime` per resource via `staleTimes`.

### Stale times

Most resources use a flat entry (`staleTimes.materials`). When a domain has **multiple caches with different lifetimes** (reports), nest by feature:

```ts
staleTimes.reports.materialsInventorySummary;
```

Do **not** share one stale time across all reports — each report gets its own key under `staleTimes.reports`.

### Query keys

Import from `@/lib/api/query-keys`. Use `queryKeys` only — never hardcode key arrays in pages/modals.

Hierarchy (see JSDoc on `query-keys/index.ts`):

- `all` → everything under a resource
- `lists()` / `list(filters)` → all lists vs one filtered list
- `details()` / `detail(id)` → all details vs one item (materials use `detail(code)`)
- Nested keys (e.g. `addresses(id)`) hang off `detail(id)`

**New resource:** add entries to `queryKeys` (+ `staleTimes` when caching should differ from default).

### Queries

- `"use client"` pages use `useQuery` with `queryKey` from `queryKeys` and `queryFn` that passes `signal` into the API when supported.
- Authenticated fetches: inject `usePrivateRequest()`.
- Paginated lists: `placeholderData: keepPreviousData`.
- **Loading UI:** drive from `isFetching` (full loading on every fetch/refetch), not `isPending` alone.
- Manual refresh: `RefetchButton` in `LayoutBox` header `sideElements` + `refetch()` / shared retry handler.

### Mutations & cache

| After write                        | Prefer                                                                  |
| ---------------------------------- | ----------------------------------------------------------------------- |
| Create / update entity             | `invalidateQueries({ queryKey: queryKeys.<resource>.all })`             |
| Nested collection only (addresses) | `invalidateQueries` on that nested key (e.g. `suppliers.addresses(id)`) |

---

## Reference data hooks

Cached, rarely changing shared data lives under `src/hooks/reference/`. Each hook returns `{ data, loading, error, reload, helpers }`.

Do **not**:

- Inline `.find()` against the list in pages/components
- Add separate `use-*-helpers` files
- Reintroduce Locations / Departments / Roles (or categories) context providers

| Hook                      | Path                                             | `helpers`                                                                                               |
| ------------------------- | ------------------------------------------------ | ------------------------------------------------------------------------------------------------------- |
| `useLocations()`          | `src/hooks/reference/use-locations.ts`           | `getCountryById`, `getGovernorateById`, `getCityById`, `getGovernorateOfCity`, `getCitiesOfGovernorate` |
| `useDepartments()`        | `src/hooks/reference/use-departments.ts`         | `getDepartmentById`                                                                                     |
| `useRoles()`              | `src/hooks/reference/use-roles.ts`               | `getRoleById`                                                                                           |
| `useMaterialCategories()` | `src/hooks/reference/use-material-categories.ts` | `getMaterialCategoryMainById`, `getMaterialCategorySubById`, `getMaterialSubcategoriesOfMain`           |
| `useProductCategories()`  | `src/hooks/reference/use-product-categories.ts`  | `getProductCategoryMainById`, `getProductCategorySubById`, `getProductSubcategoriesOfMain`              |

```ts
import useDepartments from "@/hooks/reference/use-departments";
import useLocations from "@/hooks/reference/use-locations";

const { data: departments, loading, helpers } = useDepartments();
const department = helpers.getDepartmentById(departmentId);

const { helpers: locationHelpers } = useLocations();
const city = locationHelpers.getCityById(cityId);
```

**New reference hook:** add it under `src/hooks/reference/` with the same return shape and lookup helpers under `helpers`.

Reference-based selects under `components/global/selections/reference-based/` should use these hooks (not fetch ad hoc). Remote-based selects (`selections/remote-based/`) load options via domain APIs with server-side keyword search and pagination — do not preload full entity lists into reference hooks.

---

## API layer

| Piece            | Path                                              |
| ---------------- | ------------------------------------------------- |
| HTTP wrapper     | `src/lib/helpers/api-request.ts`                  |
| Domain APIs      | `src/lib/api/<domain>.ts` (default-export object) |
| Query keys       | `src/lib/api/query-keys/`                         |
| Types            | `src/types/api.ts` (`PrivateRequest`, options)    |
| Private requests | `src/hooks/use-private-request.ts`                |

- Public endpoints (login, locations, categories): call via `apiRequest` / domain API without bearer injection.
- Protected endpoints: API methods accept `{ privateRequest, … }` and call `privateRequest(...)`.
- Pages/modals must not set `Authorization` themselves — `usePrivateRequest` does.
- Base URL: `NEXT_PUBLIC_API_URL`. Pass React Query `signal` through for cancellation.
- Surface errors with `getErrorMessage(locale, error)` (mutations: often with `ErrorAlert`).

---

## Reports

Reports differ from CRUD domains: response shapes are custom aggregates, not entity DTOs.

| Piece       | Path                                                                 |
| ----------- | -------------------------------------------------------------------- |
| API         | `src/lib/api/reports.ts` — nest by domain (`reportsApi.materials.*`) |
| Types       | `src/types/reports/<domain>.ts` + barrel `index.ts`                  |
| Query keys  | `queryKeys.reports.<domain>.…`                                       |
| Stale times | `staleTimes.reports.<reportName>` (per report, not one shared value) |

**Types:** do **not** put report shapes in a flat `src/types/<domain>.ts` CRUD file. Use `src/types/reports/<domain>.ts` (e.g. `materials.ts`) and re-export from `src/types/reports/index.ts`. Import via `@/types/reports`.

**New report:** add types under the matching domain file, API method under `reportsApi.<domain>`, query key, and a dedicated `staleTimes.reports.<reportName>` entry.

---

## Auth & permissions

| Piece             | Path                                                               |
| ----------------- | ------------------------------------------------------------------ |
| User context      | `src/contexts/user/` (`useUser`)                                   |
| Auth guard        | `src/components/guards/auth.tsx`                                   |
| Permission guard  | `src/components/guards/permission.tsx`                             |
| Permission hook   | `src/hooks/use-has-permission.ts`                                  |
| Permission module | `src/lib/constants/enums/permissions/` → `PERMISSIONS`, catalog, … |

- Use `PERMISSIONS.*` constants only — never invent permission strings.
- Page access: layout-level `<PermissionGuard permission={…} isForPage>`.
- Buttons/actions: wrap with `PermissionGuard` or gate with `useHasPermission`.
- Admins (`user.isAdmin`) bypass permission checks.
- **Permission catalog:** Labels and role-form grouping are defined only in `PERMISSION_CATALOG` (`permissions/catalog/` + `catalog.ts`). `PERMISSION_LABELS`, `PERMISSION_DOMAIN_GROUPS`, and the report-hub arrays are derived from it (`derived.ts`). Do not hand-maintain a second label or group list.
- **Backend sync:** `PERMISSION_VALUES` in `permissions/values.ts` must match erp-server `PERMISSION_VALUES` (same order). Compile-time checks fail if the catalog and `PERMISSION_VALUES` disagree in either direction; a runtime assert rejects duplicate catalog entries. Role forms assign only catalog (server) permissions via `PERMISSION_DOMAIN_GROUPS`.
- **Adding a permission:** (1) add the value to erp-server `PERMISSION_VALUES` and to app `PERMISSION_VALUES` in the same order; (2) add it under the matching domain/resource in `permissions/catalog/` with en/ar labels (action order: View → Look up → Add → Update → Delete → specials → Print / Download); (3) if it is a report hub gate, update the matching hub array in `derived.ts` (do not put download-only permissions in hub arrays).
- **Nav placeholders:** `NAV_PLACEHOLDER_PERMISSION_VALUES` are app-only strings used to gate planned sidebar entries in `components/global/inner-sidabar/components/config.ts` before the backend exposes them. Keep this list limited to sidebar `requiredPermission` values; do not add extras or duplicates. Labels for placeholders live in `derived.ts` (not the assignable catalog). The app-wide union is `APP_PERMISSION_VALUES` (`PERMISSION_VALUES` + placeholders). When a feature ships on the backend, move the permission into `PERMISSION_VALUES` and into its domain/resource in the catalog, and remove it from `NAV_PLACEHOLDER_PERMISSION_VALUES`.

---

## Enums & constants

Domain enums live under `src/lib/constants/enums/`. Most mirror DB-backed values from the server (`erp-server` `src/utils/constants.ts`).

| Concern                  | Where                                                                                                        |
| ------------------------ | ------------------------------------------------------------------------------------------------------------ |
| DB-backed enums          | `src/lib/constants/enums/<name>.ts` (e.g. material types, permissions)                                       |
| Derived / app-only enums | `src/lib/constants/enums/derived/<name>.ts` — no DB enum counterpart (e.g. stock status computed in reports) |
| Values + typed map       | e.g. `PERMISSION_VALUES` → `PERMISSIONS`, `PRODUCT_SOURCE_TYPE_VALUES` → `PRODUCT_SOURCE_TYPES`              |
| Labels / lists / helpers | Same file (`*_LABELS`, `get*Label`, …)                                                                       |
| Other constants          | `src/lib/constants/` (`stale-times.ts`, `global.ts`, `regex.ts`, …)                                          |

**Rules:**

1. Define new **DB-backed** enums in `src/lib/constants/enums/<name>.ts` first — values, TypeScript type, `SCREAMING_MAP`, and bilingual labels when needed. Keep them aligned with the server constants.
2. Define **derived** enums (computed classifications, report-only statuses, anything with no DB enum) under `src/lib/constants/enums/derived/` — same file pattern, different folder.
3. Import those constants in pages/components/API code.
4. **Never** hardcode enum strings (permission names, source types, …) directly in components or pages.
5. Enum-backed selects belong under `components/global/selections/enum-based/`. Reference-hook selects → `reference-based/`. Large entity typeahead selects (users, materials, …) → `remote-based/`.

Permissions are part of this rule: always `PERMISSIONS.READ_SUPPLIERS`, never `"read_suppliers"` inline.

---

## Color theme

Semantic UI colors are **muted** and role-based. Do not introduce random Mantine defaults (`red`, `orange`, `blue`, …) or duplicate hex values outside the palette file.

### Single source of hex values

| File                                       | Role                                                                                                                     |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------ |
| `src/lib/constants/color-palette.json`     | **Only place to edit theme hex** (brand navy, semantic shades 50/100/200/600/700, Mantine mid-ramp, chart neutral stone) |
| `src/lib/constants/color-palette.ts`       | Typed imports from JSON; `semanticTw()`, `sidebarNavTheme`, chart helpers                                                |
| `src/lib/constants/color-theme.ts`         | Color lab copy (labels, usage, examples); shades reference `semanticPalette`                                             |
| `src/lib/constants/color-theme-mantine.ts` | Mantine 10-step tuples → `src/components/mantine/theme.ts`                                                               |
| `src/lib/constants/status-colors.ts`       | Status → Mantine color + Tailwind classes (`getSemanticStatusColors`)                                                    |
| `src/lib/constants/global.ts`              | `NAVY` / `NAVY_WASH` re-exported from `brandColors` (viewport, not status UI)                                            |

After changing **`color-palette.json`**, run:

```bash
npm run generate:theme
```

That script patches the marked block in `src/app/globals.css` (`@theme-palette-start` … `@theme-palette-end`) and syncs `public/manifest.webmanifest` `theme_color`. `dev` and `build` run it automatically. Do **not** add a separate CSS import for generated theme files (Turbopack cannot resolve them).

### Semantic roles

| Token | Mantine / Tailwind name | Use for                                                                                                                                    |
| ----- | ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Haze  | `haze`                  | Primary actions, create/save, links, guidance; **sidebar** nav (filled parent + light child via `sidebarNavTheme`). Mantine `primaryColor` |
| Teal  | `teal`                  | Success: approved, confirmed, in stock                                                                                                     |
| Ochre | `ochre`                 | Warning, pending, low stock                                                                                                                |
| Clay  | `clay`                  | Danger, delete, rejected, errors                                                                                                           |
| Plum  | `plum`                  | Categories, chart series accents (not success/error)                                                                                       |
| Navy  | `navy` / `navy-wash`    | Brand only: selection, caret, PWA theme (not status badges)                                                                                |

Use **`color="haze"`** for primary actions and **`color="teal"`** (etc.) for other semantic roles on Mantine components, and **`text-haze-600`**, **`bg-teal-50`**, … in Tailwind. Prefer `getSemanticStatusColors()` or `semanticTw()` over hand-written class strings when mapping status.

**Do not** mix unrelated semantic families on one control (e.g. haze + teal on the same nav row). Gray/dark stays for neutral metadata and secondary buttons.

### Color lab (development only)

`src/app/[locale]/(inner)/development/color-theme/` — previews palette and Mantine specimens; gated with `notFound()` outside `NODE_ENV === "development"`.

---

## PWA

Installable **online-only** PWA. Do not add Serwist, `next-pwa`, Workbox precaching, or Cache Storage for HTML/API responses.

| Piece | Path |
| ----- | ---- |
| Manifest | `public/manifest.webmanifest` (`theme_color` synced by `generate:theme`) |
| Service worker | `public/sw.js` (pass-through fetch; bump `SW_VERSION` when changing it) |
| Client UI | `src/components/pwa/` + `src/contexts/pwa/` + `src/hooks/use-pwa.ts` |

- Register the service worker only in production.
- Update banner lives under `components/pwa`; Install stays on the sidebar user menu while `canInstall`.
- Keep safe-area insets on the mobile header and inner layout for standalone display.

---

## i18n

Locales: `en` `ar` (default `ar`). Config: `src/lib/i18n/config.ts`.

### Primary helpers

| Helper                           | Where                   | Use for                                                      |
| -------------------------------- | ----------------------- | ------------------------------------------------------------ |
| `useI18n()`                      | `src/lib/i18n/hooks.ts` | **Client** components — `{ locale, translate, translation }` |
| `getI18nFromParams(params)`      | `src/lib/i18n/utils.ts` | **Server** components / pages / `generateMetadata`           |
| `useLocaleHref()`                | `src/lib/i18n/hooks.ts` | **Client** links — returns `(path) => /${locale}${path}`     |
| `getLocalizedHref(locale, path)` | `src/lib/i18n/utils.ts` | **Server** links / redirects                                 |

### Usage

```ts
// Client component
const { locale, translate } = useI18n();
const href = useLocaleHref();
<a href={href("/procurement/suppliers")}>{translate("Suppliers", "الموردون")}</a>

// Server page / components
const { locale, translate, translation } = await getI18nFromParams(params);
const url = getLocalizedHref(locale, "/privacy-policy");
```

**Rules:**

- Pass paths **without** a locale prefix (`"/dashboard"`, not `"/ar/dashboard"`).
- Never hardcode `/en/...` or `/ar/...` in hrefs.
- Inline bilingual UI copy via `translate("English", "العربية")`.
- Dictionary strings (dir, shared messages) via `translation` when appropriate.
- Do **not** use the em dash character (`—`) in UI copy or string literals.
- Input **placeholders** are instructional (`Enter reception voucher number` / `أدخل رقم سند الاستلام`), not examples (`e.g. 120` / `مثال: ١٢٠`).

---

## UI patterns

| Pattern                 | Path                                                   |
| ----------------------- | ------------------------------------------------------ |
| Page shell              | `src/components/ui/layout-box.tsx`                     |
| Loading / error / empty | `src/components/ui/sections/{loading,error,empty}.tsx` |
| No search results       | `src/components/ui/sections/no-results.tsx`            |
| Refetch control         | `src/components/ui/refetch-button.tsx`                 |
| Modal shell             | `src/components/ui/modal.tsx`                          |
| Unit toggle             | `src/components/ui/unit-toggle.tsx`                    |
| Data modals             | `src/components/global/data-modals/*-modal`            |
| Enum-based selects      | `src/components/global/selections/enum-based/*`        |
| Reference-based selects | `src/components/global/selections/reference-based/*`   |
| Remote-based selects    | `src/components/global/selections/remote-based/*`      |

Typical list/detail body: `isFetching` → `LoadingSection` → else `ErrorSection` (retry) → else empty/no-results → else content.

- Modal open/close: `@mantine/hooks` `useDisclosure`.
- Submit loading: `mutation.isPending` on Mantine `Button loading`.
- Document title: `useDocumentTitle` with bilingual titles.
- Icons: prefer `lucide-react`.
- Do **not** use heavy hover translate/lift (`translate-y`, etc.) or heavy hover shadow changes on cards and list items. Prefer quiet hover.
- **Repeated same-format tables:** When a page or printable document renders **more than one** table of the same format (same columns / same entity shape — e.g. category-grouped BOM rows), give columns **fixed widths** (`table-fixed` / `w-full` plus shared `%` or pixel widths on headers) so columns align across tables. Not required when the page has only one such table.
- **Printable documents (page breaks):** Never let a heading (section title, category label, sub-label) land at the bottom of a page with its content on the next. Use `PrintSectionHeading` for section titles (it already has `break-after-avoid`); for any other label placed above a `PrintTable`, add `break-after-avoid` to it. Do not use `text-nowrap` header cells that collide in narrow fixed columns; pass `wrapHeaders` to `PrintTable`.
- **Material units:** Two storage conventions coexist:
  - **Entered-unit storage** (BOMs, requisitions, legacy issue permits): `quantity` is stored in `unitOfMeasurementSelected` as entered. Use `formatEnteredQuantityForDisplay` when toggling display units.
  - **Base-unit storage** (`materials.quantity`, inventory, purchasing reports): quantities are in the material's base unit. Use `UnitToggle` with `formatBaseQuantityForDisplay` / `toDisplayUnitPrice` for display-only conversion.
  - Build unit select options with `getMaterialUnitSelectOptions(baseUnit, unitConversions, locale)`.
  - Reuse `UnitToggle` (`src/components/ui/unit-toggle.tsx`); do not reimplement per table.

**Selects:** enum options → `selections/enum-based/`; reference-hook options (locations, departments, roles, categories, …) → `selections/reference-based/`; large paginated entities with server keyword search (users, materials, …) → `selections/remote-based/`. Do not leave new shared selects at `components/global/select-*`.

Match existing CRUD pages (suppliers, customers, materials, departments) when adding new ones.
