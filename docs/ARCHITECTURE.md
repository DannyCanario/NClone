# Arquitectura de NClone

Documento de referencia sobre cómo está organizado el proyecto, por qué se
tomaron ciertas decisiones y cómo extenderlo sin romper los contratos actuales.

---

## 1. Visión general

NClone sigue una separación clásica **SPA + API REST**:

```mermaid
flowchart LR
  U[Usuario] -->|HTTPS| N[nginx :80]
  N -->|/| SPA[React + Vite]
  N -->|/api/v1| API[FastAPI]
  N -->|/media| M[(SVG / vídeos)]
  API --> DB[(PostgreSQL)]
  API --> M
  SPA -->|fetch /api/v1| N
```

- En desarrollo, **Vite** hace de proxy de `/api` y `/media` hacia
  `http://localhost:8000`.
- En Docker, **nginx** sirve el build estático y hace de reverse proxy hacia el
  contenedor `backend`.
- El frontend nunca conoce la base de datos ni el secreto JWT: solo consume
  contratos HTTP documentados con OpenAPI.

### Principios aplicados

1. **Contratos explícitos**: Pydantic define la entrada y la salida; TypeScript
   replica los mismos tipos en `frontend/src/types`.
2. **Capas en el backend**: endpoints finos, lógica en `services/`, persistencia
   en `models/` y validación en `schemas/`.
3. **Un perfil activo por petición**: el estado de «quién ve» no vive en el
   servidor; viaja en `X-Profile-Id`.
4. **Demo autosuficiente**: pósters y backdrops se generan localmente; no hay
   dependencia de una CDN de imágenes.
5. **Migraciones primero**: Alembic es la fuente de verdad del esquema en
   producción; `AUTO_CREATE_TABLES` queda para desarrollo local.

---

## 2. Backend

### Estructura

```
app/
├─ main.py                 # create_app, CORS, /media, lifespan
├─ core/
│  ├─ config.py            # Settings (pydantic-settings) desde .env
│  ├─ security.py          # bcrypt + JWT (access/refresh)
│  └─ deps.py              # get_db, CurrentUser, SuperUser, ActiveProfile
├─ api/v1/
│  ├─ router.py            # /health + inclusión de routers
│  └─ endpoints/           # auth, profiles, catalog, watchlist, progress, admin
├─ models/                 # SQLAlchemy 2.0 (Mapped / mapped_column)
├─ schemas/                # Pydantic v2 (entrada y salida)
├─ services/               # reglas de negocio y consultas complejas
├─ db/
│  ├─ session.py           # engine, SessionLocal, get_db
│  ├─ base.py              # Base declarativa
│  └─ seed.py              # datos y SVG de demostración
└─ scripts/seed.py         # CLI del seed
```

### Flujo de una petición

1. `main.py` monta el router en `/api/v1` y los estáticos en `/media`.
2. Las dependencias resuelven en orden: sesión de BD → usuario (Bearer) →
   perfil (`X-Profile-Id`) → superusuario si aplica.
3. El endpoint valida el cuerpo con Pydantic y delega en `services/`.
4. El servicio consulta o muta con SQLAlchemy y devuelve entidades.
5. Pydantic serializa la respuesta con el esquema de salida.

### Autenticación

- Contraseñas: `passlib` + **bcrypt** (`hash_password` / `verify_password`).
- **Access token**: JWT corto (`ACCESS_TOKEN_EXPIRE_MINUTES`, 30 min por
  defecto) con `sub`, `type="access"`, `iat`, `exp`, `jti`.
- **Refresh token**: JWT largo (`REFRESH_TOKEN_EXPIRE_DAYS`, 14 días) cuyo
  `jti` se persiste en `refresh_tokens`, junto a `user_id`, `expires_at` y
  `revoked`.
- **Rotación**: `POST /auth/refresh` valida el JWT, comprueba que el `jti`
  existe y no está revocado, marca el antiguo como revocado y emite un par
  nuevo. Un refresh reutilizado falla con 401.
- **Logout**: revoca el `jti` del refresh enviado. Es idempotente y no filtra
  si el token existía.
- Los refresh tokens **no se guardan en claro**: solo se guarda su `jti` y
  metadatos. El token completo vive en el cliente.

### Perfiles

- Una cuenta puede tener hasta **5 perfiles** (límite validado en el servicio
  de perfiles).
- `X-Profile-Id` es obligatorio en home, watchlist y progreso. La dependencia
  `get_active_profile` comprueba que el perfil pertenece al usuario autenticado;
  si no, responde 404 para no revelar perfiles ajenos.
- El registro crea automáticamente un perfil «Principal» con un color derivado
  del email, de modo que la cuenta es usable al instante.

### Modelo de datos

```mermaid
erDiagram
  USERS ||--o{ PROFILES : tiene
  USERS ||--o{ REFRESH_TOKENS : emite
  PROFILES ||--o{ WATCHLIST_ITEMS : guarda
  PROFILES ||--o{ WATCH_PROGRESS : registra
  TITLES ||--o{ WATCHLIST_ITEMS : aparece
  TITLES ||--o{ WATCH_PROGRESS : progreso
  TITLES ||--o{ SEASONS : contiene
  SEASONS ||--o{ EPISODES : contiene
  TITLES }o--o{ GENRES : clasifica
  EPISODES ||--o{ WATCH_PROGRESS : progreso
```

- `Title.type` es `movie` o `series`. Solo las series admiten temporadas y
  episodios; el backend lo valida al crearlos.
- `watch_progress` guarda una fila por película o por episodio. Un índice
  único parcial (`episode_id IS NULL`) impide duplicados de película, y la
  restricción de tripleta cubre los episodios. Se implementa de forma
  compatible con PostgreSQL y SQLite.
- Borrados en cascada: eliminar un título limpia temporadas, episodios,
  watchlist y progreso asociados.

### Catálogo y home

- `GET /titles` aplica filtros combinables (`q`, `type`, `genre`, `sort`) y
  paginación. `q` busca en `name` y `original_name` con `ILIKE`.
- `GET /titles/home` compone en una sola respuesta:
  - `featured`: títulos destacados (o los mejor valorados si no hay ninguno).
  - `continue_watching`: progreso no completado con más de 5 s vistos.
  - `rows`: tendencias, novedades, películas, series y hasta 5 géneros.
- Las respuestas usan `TitleCard` (ligero) para filas y `TitleDetail` (con
  temporadas/episodios) para la ficha.

### Progreso de reproducción

- El reproductor guarda como máximo cada 10 s y al pausar/terminar mediante
  `PUT /progress`.
- Si `position_seconds / duration_seconds` supera el umbral de finalización, la
  fila se marca `completed` y deja de aparecer en «Continuar viendo».
- Al reanudar, el frontend consulta `GET /progress/{title_id}` (con
  `episode_id` opcional) y posiciona el vídeo unos segundos antes del final
  guardado.

### Administración

- Todas las rutas `/admin/*` exigen `is_superuser`.
- Crear un título acepta `genre_ids`; el `slug` es opcional y se genera del
  nombre.
- Los géneros se pueden renombrar o eliminar desde el panel. Al borrar uno, se
  eliminan sus asociaciones con títulos, pero no los títulos.
- El panel permite además crear/editar temporadas y episodios de una serie.

---

## 3. Frontend

### Estructura

```
src/
├─ api/
│  ├─ client.ts       # axios, tokens, X-Profile-Id, refresh automático
│  └─ endpoints.ts    # funciones tipadas por recurso
├─ context/AuthContext.tsx
├─ hooks/queries.ts   # React Query (home, títulos, watchlist, progreso)
├─ components/        # navbar, hero, filas, tarjetas, reproductor, guards
├─ pages/             # una página por ruta principal
├─ styles/global.css  # design tokens + componentes + responsive
├─ types/index.ts     # espejo de los esquemas de la API
└─ utils/format.ts    # duraciones, fechas, ratings en formato es-ES
```

### Estado y datos

- **Sesión**: `AuthContext` mantiene usuario, perfiles y perfil activo.
  Persiste tokens y `profile_id` en `localStorage`.
- **Datos del servidor**: TanStack Query con claves que incluyen el perfil
  activo (`["home", profileId]`, `["watchlist", profileId]`). Al cambiar de
  perfil se limpia la caché para evitar fugas de datos entre perfiles.
- **Formularios**: estado local con `useState`; las mutaciones invalidan las
  queries afectadas (`titles`, `home`, `watchlist`, `progress`).

### Refresco transparente de tokens

```mermaid
sequenceDiagram
  participant C as Cliente
  participant A as API
  C->>A: Petición con access token caducado
  A-->>C: 401
  C->>C: ¿refresh token disponible?
  C->>A: POST /auth/refresh
  A-->>C: Nuevo par (rota el anterior)
  C->>A: Reintenta la petición original
  A-->>C: 200
```

El interceptor de axios:

1. Evita bucles marcando la petición con `_retry`.
2. Comparte una única promesa de refresh para peticiones concurrentes.
3. Si el refresh falla, limpia la sesión y emite `nclone:session-expired`.
4. `AuthContext` escucha ese evento y redirige al login.

### Rutas y guards

| Guard | Comportamiento |
| --- | --- |
| `PublicOnlyRoute` | Login/registro solo si no hay sesión |
| `ProtectedRoute` | Exige usuario autenticado |
| `RequireProfile` | Exige perfil activo; si no, `/profiles` |
| `AdminRoute` | Exige `is_superuser` |

Las páginas se cargan con `React.lazy` + `Suspense`, y `hls.js` se importa de
forma dinámica solo cuando hace falta. El bundle inicial queda en ~275 kB
(~92 kB gzip).

### Reproductor

- MP4: `<video>` nativo.
- HLS: reproducción nativa si el navegador la soporta; si no, `hls.js`.
- `startAt` se aplica en `loadedmetadata`, con margen de 3 s antes del final.
- La barra de progreso de «Continuar viendo» refleja el porcentaje guardado.

---

## 4. Medios y seed

- El seed genera un SVG por título (póster 600×900 y backdrop 1600×900) en
  `backend/media/posters` y `backend/media/backdrops`, con paletas y tipografía
  propias de la demo.
- La base de datos guarda rutas relativas (`/media/...`), servidas por FastAPI
  en local y por nginx en Docker.
- Los vídeos apuntan a streams públicos de ejemplo (MP4 de Google y HLS de
  Mux). Se pueden sustituir desde el panel de administración.
- `seed_database` es idempotente: si ya existe el usuario admin, no duplica
  datos.

---

## 5. Configuración y despliegue

### Variables principales

| Variable | Uso |
| --- | --- |
| `DATABASE_URL` | PostgreSQL o SQLite |
| `SECRET_KEY` | Firma de JWT (obligatorio cambiarla) |
| `ACCESS_TOKEN_EXPIRE_MINUTES` / `REFRESH_TOKEN_EXPIRE_DAYS` | Caducidad |
| `BACKEND_CORS_ORIGINS` | Orígenes permitidos (lista separada por comas) |
| `MEDIA_DIR` | Directorio de medios |
| `AUTO_CREATE_TABLES` | Crea tablas sin migraciones (solo desarrollo) |
| `SEED_ON_START` | Siembra la demo al arrancar |
| `SEED_*_EMAIL` / `SEED_*_PASSWORD` | Credenciales de demo |

### Docker Compose

1. `db` (PostgreSQL 16) con healthcheck.
2. `backend` espera a que `db` esté sana, aplica `alembic upgrade head` en el
   entrypoint y arranca uvicorn.
3. `frontend` construye el SPA y lo sirve con nginx en el puerto 8080,
   proxyando `/api` y `/media` al backend.

El volumen `./backend/media` se comparte con el contenedor para que los SVG
generados por el seed sobrevivan a los reinicios.

### Checklist antes de producción

- [ ] Cambiar `SECRET_KEY` y las contraseñas del seed.
- [ ] Poner `SEED_ON_START=false` y `AUTO_CREATE_TABLES=false`.
- [ ] Servir todo por HTTPS (terminar TLS en un proxy delante de nginx).
- [ ] Fijar `BACKEND_CORS_ORIGINS` al dominio real.
- [ ] Configurar backups de PostgreSQL.
- [ ] Revisar el límite de intentos de login y añadir rate limiting.
- [ ] Alojar los vídeos en un almacenamiento propio o CDN.

---

## 6. Tests y calidad

- `backend/tests` levanta una app de pruebas con SQLite y cubre:
  - registro/login/refresh/logout y tokens inválidos;
  - permisos de administrador;
  - CRUD de perfiles y aislamiento por usuario;
  - catálogo, búsqueda, filtros y home;
  - watchlist y progreso (incluido `completed`);
  - validaciones de series/temporadas.
- El frontend se valida con `tsc --noEmit` dentro de `npm run build`.
- Estilo de código backend: `ruff` (configurado en `pyproject.toml`, línea 100).

---

## 7. Decisiones y posibles extensiones

| Decisión | Motivo |
| --- | --- |
| Refresh tokens persistidos con rotación | Permite revocar sesiones y detectar reutilización |
| Perfil por cabecera | Evita estado de sesión por perfil en el servidor y simplifica el escalado |
| React Query | Caché, invalidación y estados de carga sin boilerplate |
| SVG generados | Demo visual completa sin red ni assets binarios |
| SQLite en tests | Rapidez y compatibilidad; los índices parciales están adaptados |

Extensiones naturales:

- Reproducción con múltiples pistas de audio/subtítulos y control parental por
  clasificación.
- Historial completo (no solo «continuar viendo») y recomendaciones basadas en
  géneros vistos.
- Subida de pósters y vídeos al backend en lugar de URLs externas.
- Rate limiting, verificación de email y recuperación de contraseña.
- Tests E2E con Playwright para los flujos críticos.
