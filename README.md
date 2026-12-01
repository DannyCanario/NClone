# NClone

Plataforma de streaming tipo Netflix para películas y series: cuentas, perfiles
independientes, catálogo navegable, reproductor HLS/MP4, «Mi lista», progreso de
reproducción y panel de administración de contenido.

Proyecto **full-stack** pensado como demo funcional y como base real de
arquitectura: **React + TypeScript + Vite** en el frontend y **FastAPI +
SQLAlchemy 2 + PostgreSQL** en el backend.

---

## Funcionalidades

- **Autenticación JWT**: registro, login, refresh tokens rotativos y logout con
  revocación. Contraseñas con bcrypt.
- **Varios perfiles por cuenta** (hasta 5), con color, modo infantil y datos
  aislados. El perfil activo viaja en la cabecera `X-Profile-Id`.
- **Inicio tipo Netflix**: hero con títulos destacados, «Continuar viendo» y
  filas por género, películas, series, novedades y valoración.
- **Catálogo**: búsqueda por texto, filtros por tipo/género, orden por
  novedad, valoración o alfabético y paginación.
- **Ficha de título**: sinopsis, reparto, géneros y temporadas/episodios.
- **Reproductor**: MP4 nativo y HLS con `hls.js` (carga diferida), reanudación
  desde el último punto y guardado automático del progreso.
- **Mi lista**: añadir/quitar títulos por perfil.
- **Panel de administración** (solo superusuarios): CRUD de títulos, géneros,
  temporadas y episodios.
- **Medios de demo locales**: pósters y backdrops SVG generados por el seed,
  sin depender de servicios de imágenes.

---

## Stack

| Capa | Tecnología |
| --- | --- |
| Frontend | React 18, TypeScript, Vite 6, React Router, TanStack Query, axios, hls.js |
| Backend | FastAPI, Pydantic v2, SQLAlchemy 2.0, Alembic, python-jose, passlib/bcrypt |
| Base de datos | PostgreSQL 16 (Docker) o SQLite (desarrollo local) |
| Servidor web | nginx (sirve el SPA y hace proxy de `/api` y `/media`) |
| Infraestructura | Docker Compose |

---

## Arranque rápido con Docker

Requisitos: Docker Desktop con Compose v2.

```bash
# 1. Variables de entorno (opcional; hay valores por defecto)
cp .env.example .env

# 2. Levantar base de datos, API y web
docker compose up --build
```

Cuando termine el arranque:

| Servicio | URL |
| --- | --- |
| Aplicación | http://localhost:8080 |
| API | http://localhost:8000/api/v1 |
| Documentación OpenAPI | http://localhost:8000/docs |
| Salud | http://localhost:8000/api/v1/health |

El backend aplica las migraciones de Alembic al arrancar y, con
`SEED_ON_START=true` (por defecto en Compose), siembra el catálogo de demo la
primera vez.

### Credenciales de demostración

| Rol | Email | Contraseña |
| --- | --- | --- |
| Administrador | `admin@nclone.dev` | `Admin1234!` |
| Usuario demo | `demo@nclone.dev` | `Demo1234!` |

El usuario demo tiene los perfiles **Daniel** y **Pequeños**. El usuario admin
tiene el perfil **Admin** y acceso al panel en `/admin`.

> Cambia `SECRET_KEY`, las contraseñas del seed y desactiva `SEED_ON_START` en
> cualquier despliegue real.

---

## Desarrollo local (sin Docker)

Requisitos: Python 3.10+ y Node.js 20+.

### Backend

```bash
cd backend

python -m venv .venv
# Windows
.venv\Scripts\activate
# macOS / Linux
source .venv/bin/activate

pip install -r requirements.txt
cp .env.example .env
```

Edita `backend/.env` y usa SQLite para no necesitar PostgreSQL:

```env
DATABASE_URL=sqlite:///./nclone.db
```

Crea el esquema, siembra la demo y arranca la API:

```bash
python -m app.scripts.seed
uvicorn app.main:app --reload
```

El seed crea las tablas si no existen, así que sirve tanto en una base vacía
como en una ya migrada con Alembic.

Con PostgreSQL, el flujo equivalente es:

```bash
alembic upgrade head
python -m app.scripts.seed
uvicorn app.main:app --reload
```

### Frontend

```bash
cd frontend
npm install
cp .env.example .env    # opcional: VITE_API_URL=/api/v1
npm run dev
```

Abre http://localhost:5173. Vite hace proxy de `/api` y `/media` a
`http://localhost:8000`, por lo que no hay que tocar CORS en desarrollo.

### Scripts útiles

```bash
# Frontend
npm run dev        # servidor de desarrollo
npm run typecheck  # TypeScript sin emitir
npm run build      # typecheck + build de producción
npm run preview    # sirve el build

# Backend
pytest -q                    # tests de API
alembic upgrade head         # migraciones
alembic revision --autogenerate -m "cambio"
ruff check app tests         # lint (si ruff está instalado)
```

---

## Estructura del proyecto

```
NClone/
├─ backend/
│  ├─ app/
│  │  ├─ api/v1/endpoints/   # auth, profiles, catalog, watchlist, progress, admin
│  │  ├─ core/               # configuración y seguridad (JWT, hashing)
│  │  ├─ db/                 # sesión, base declarativa y seed de demo
│  │  ├─ models/             # SQLAlchemy: user, profile, catálogo, interacciones
│  │  ├─ schemas/            # contratos Pydantic de entrada/salida
│  │  ├─ services/           # lógica de catálogo, progreso, etc.
│  │  ├─ scripts/seed.py     # entrada CLI del seed
│  │  └─ main.py             # app factory, CORS, estáticos y lifespan
│  ├─ alembic/               # migraciones
│  ├─ media/                 # pósters/backdrops SVG generados (gitignored)
│  ├─ tests/                 # pytest con SQLite en memoria/archivo
│  ├─ Dockerfile
│  └─ requirements.txt
├─ frontend/
│  ├─ src/
│  │  ├─ api/                # axios + refresco de tokens + endpoints
│  │  ├─ components/         # navbar, hero, filas, tarjetas, reproductor…
│  │  ├─ context/            # AuthContext (sesión + perfil activo)
│  │  ├─ hooks/              # queries de React Query
│  │  ├─ pages/              # login, perfiles, home, browse, título, watch, admin
│  │  ├─ styles/global.css   # sistema de diseño oscuro y responsive
│  │  └─ types/              # tipos compartidos con la API
│  ├─ Dockerfile
│  └─ nginx.conf
├─ docker-compose.yml
├─ .env.example
└─ docs/ARCHITECTURE.md
```

---

## API (resumen)

Base: `http://localhost:8000/api/v1`

| Método | Ruta | Descripción |
| --- | --- | --- |
| POST | `/auth/register` | Crea cuenta + perfil «Principal» y devuelve tokens |
| POST | `/auth/login` | Devuelve `access_token` y `refresh_token` |
| POST | `/auth/refresh` | Rota el refresh token |
| POST | `/auth/logout` | Revoca el refresh token |
| GET | `/auth/me` | Usuario autenticado |
| GET/POST | `/profiles` | Lista / crea perfiles |
| PATCH/DELETE | `/profiles/{id}` | Edita / elimina perfil |
| GET | `/genres` | Géneros del catálogo |
| GET | `/titles` | Búsqueda paginada (`q`, `type`, `genre`, `sort`, `page`) |
| GET | `/titles/home` | Hero, continuar viendo y filas |
| GET | `/titles/{slug}` | Ficha con temporadas y episodios |
| GET/POST | `/watchlist` · `/watchlist/{title_id}` | Mi lista / añadir título |
| GET | `/watchlist/ids` | IDs guardados (para el botón) |
| DELETE | `/watchlist/{title_id}` | Quitar de Mi lista |
| PUT | `/progress` | Guardar posición de reproducción |
| GET | `/progress/{title_id}` | Progreso del título/episodio |
| DELETE | `/progress/{title_id}` | Borrar progreso |
| POST/PATCH/DELETE | `/admin/titles…` | CRUD de títulos |
| POST/PATCH/DELETE | `/admin/genres…` | CRUD de géneros |
| POST/PATCH/DELETE | `/admin/seasons…`, `/admin/episodes…` | CRUD de series |

Los endpoints marcados con perfil requieren `X-Profile-Id` además del Bearer
token. Los de `/admin` requieren `is_superuser`.

---

## Tests

```bash
cd backend
.venv\Scripts\python.exe -m pytest -q     # Windows
# source .venv/bin/activate && pytest -q  # macOS / Linux
```

Cubren autenticación y refresh, permisos de administración, perfiles, catálogo,
búsqueda, watchlist y progreso. Actualmente: **21 tests**.

---

## Notas

- Los vídeos del seed apuntan a streams públicos de demostración
  (`BigBuckBunny`, HLS de Mux…). Necesitan conexión a internet; puedes
  sustituirlos por tus propias URLs desde el panel de administración.
- Los pósters y backdrops se generan localmente como SVG, así que la interfaz
  se ve completa incluso sin red externa (salvo los vídeos).
- El límite de perfiles (5), la duración de tokens y las credenciales del seed
  son configurables por variables de entorno.
- Para el detalle de la arquitectura, decisiones de diseño y flujo de
  autenticación consulta [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).
