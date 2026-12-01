"""Seed de demostración: usuarios, géneros, catálogo y arte SVG local.

Los pósters y backdrops se generan como SVG para que la demo funcione sin
dependencias externas. Los vídeos apuntan a streams públicos de prueba.
"""

from xml.sax.saxutils import escape

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.security import hash_password
from app.models import (
    Episode,
    Genre,
    Profile,
    Season,
    Title,
    User,
    WatchlistItem,
    WatchProgress,
)
from app.utils.slugs import slugify

SAMPLE_MP4 = [
    "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4",
    "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4",
    "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
    "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4",
    "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4",
    "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyrides.mp4",
    "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/Sintel.mp4",
    "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4",
]
SAMPLE_HLS = "https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8"

PALETTES = [
    ("#1e1b4b", "#7c3aed", "#a78bfa"),
    ("#0f172a", "#0e7490", "#67e8f9"),
    ("#450a0a", "#b91c1c", "#fb923c"),
    ("#052e16", "#15803d", "#bef264"),
    ("#312e81", "#4338ca", "#c7d2fe"),
    ("#500724", "#be185d", "#fbcfe8"),
    ("#082f49", "#0369a1", "#7dd3fc"),
    ("#3b0764", "#a21caf", "#f0abfc"),
    ("#422006", "#b45309", "#fcd34d"),
    ("#111827", "#475569", "#cbd5e1"),
    ("#2e1065", "#6d28d9", "#ddd6fe"),
    ("#042f2e", "#0f766e", "#99f6e4"),
]

GENRES = [
    "Acción",
    "Animación",
    "Ciencia ficción",
    "Comedia",
    "Documental",
    "Drama",
    "Fantasía",
    "Romance",
    "Terror",
    "Thriller",
]

TITLES = [
    {
        "name": "El Último Horizonte",
        "type": "movie",
        "year": 2024,
        "maturity": "16+",
        "rating": 8.4,
        "runtime": 128,
        "genres": ["Ciencia ficción", "Drama"],
        "synopsis": (
            "Una tripulación de exploradores despierta a bordo de una nave a la deriva "
            "sin recordar cómo llegó allí. Mientras reconstruyen su pasado, descubren "
            "que el horizonte al que se dirigen podría no existir."
        ),
        "director": "Lucía Ferrer",
        "cast": ["Álvaro Mendo", "Carla Rivas", "Iker Salas", "Nerea Prats"],
        "country": "España",
        "featured": True,
    },
    {
        "name": "Sombras de Neón",
        "type": "series",
        "year": 2025,
        "maturity": "18+",
        "rating": 9.1,
        "runtime": 52,
        "genres": ["Thriller", "Ciencia ficción"],
        "synopsis": (
            "En una ciudad donde la luz nunca se apaga, una detective con memoria "
            "quirúrgica investiga una serie de desapariciones que apuntan a la "
            "corporación que controla la red eléctrica de todo el distrito."
        ),
        "director": "Marc Soler",
        "cast": ["Elena Vidal", "Bruno Cañas", "Iris Nogueira", "Damián Roca"],
        "country": "México",
        "featured": True,
        "seasons": [(1, 6), (2, 6)],
    },
    {
        "name": "La Casa del Eco",
        "type": "movie",
        "year": 2023,
        "maturity": "18+",
        "rating": 7.6,
        "runtime": 104,
        "genres": ["Terror", "Thriller"],
        "synopsis": (
            "Una familia se muda a una casa rural donde cada sonido regresa con un "
            "segundo de retraso. Cuando el eco empieza a responder preguntas que nadie "
            "ha hecho, entenderán que ya no están solos."
        ),
        "director": "Paula Aranda",
        "cast": ["Sergio Baena", "Miriam Cruz", "Leo Ferrán"],
        "country": "Argentina",
    },
    {
        "name": "Código Aurora",
        "type": "series",
        "year": 2024,
        "maturity": "16+",
        "rating": 8.7,
        "runtime": 45,
        "genres": ["Ciencia ficción", "Acción"],
        "synopsis": (
            "Una ingeniera descubre un mensaje oculto en las auroras boreales: un "
            "protocolo de defensa planetaria activado por error. Ahora tiene siete "
            "días para desactivarlo antes de que la Tierra se apague."
        ),
        "director": "Andrés Vega",
        "cast": ["Noa Serrano", "Hugo Marín", "Laura Peña", "Emilio Cazorla"],
        "country": "Chile",
        "featured": True,
        "seasons": [(1, 8)],
    },
    {
        "name": "Risas en Marte",
        "type": "movie",
        "year": 2022,
        "maturity": "12+",
        "rating": 7.2,
        "runtime": 96,
        "genres": ["Comedia", "Ciencia ficción"],
        "synopsis": (
            "Un cómico fracasado acepta ser el primer humorista en Marte para pagar "
            "sus deudas. El problema: la colonia marciana no tiene sentido del humor "
            "y él solo tiene una rutina de cinco minutos."
        ),
        "director": "Rocío Gil",
        "cast": ["Pablo Antúnez", "Vera Lamas", "Tomás Iriarte"],
        "country": "España",
    },
    {
        "name": "El Jardín de Cristal",
        "type": "series",
        "year": 2023,
        "maturity": "16+",
        "rating": 8.9,
        "runtime": 55,
        "genres": ["Drama", "Romance"],
        "synopsis": (
            "Tres hermanas heredan un invernadero abandonado y, con él, las cartas "
            "que su madre nunca envió. Cada temporada revela una verdad distinta "
            "sobre la familia que creían conocer."
        ),
        "director": "Isabel Rojo",
        "cast": ["Claudia Prats", "Ana Belmonte", "Rita Ochoa"],
        "country": "España",
        "seasons": [(1, 5), (2, 5)],
    },
    {
        "name": "Ruta 47",
        "type": "movie",
        "year": 2025,
        "maturity": "16+",
        "rating": 8.1,
        "runtime": 112,
        "genres": ["Thriller", "Acción"],
        "synopsis": (
            "Un transportista acepta un encargo anónimo por una carretera que no "
            "aparece en ningún mapa. Cuanto más avanza, más claro es que la carga "
            "lo está llevando a él."
        ),
        "director": "Diego Sanz",
        "cast": ["Mario Cabrera", "Lucía Terán", "Félix Andrade"],
        "country": "Uruguay",
    },
    {
        "name": "Planeta Azul: Origen",
        "type": "series",
        "year": 2024,
        "maturity": "TP",
        "rating": 9.0,
        "runtime": 48,
        "genres": ["Documental"],
        "synopsis": (
            "Un viaje de cuatro episodios por los ecosistemas que sostienen la vida "
            "en el planeta, rodado durante tres años en los océanos más remotos."
        ),
        "director": "Marta Ocejo",
        "cast": ["Narrado por Julián Etxeberria"],
        "country": "España",
        "seasons": [(1, 4)],
    },
    {
        "name": "Corazones de Papel",
        "type": "movie",
        "year": 2021,
        "maturity": "12+",
        "rating": 7.8,
        "runtime": 101,
        "genres": ["Romance", "Drama"],
        "synopsis": (
            "Dos desconocidos se escriben cartas que nunca envían y que alguien "
            "publica por error. Cuando sus palabras se vuelven virales, tendrán que "
            "decidir si el amor que construyeron en papel existe de verdad."
        ),
        "director": "Celia Márquez",
        "cast": ["Javier Olmo", "Paula Rueda", "Berta Lasa"],
        "country": "España",
    },
    {
        "name": "La Orden del Dragón",
        "type": "series",
        "year": 2022,
        "maturity": "16+",
        "rating": 8.3,
        "runtime": 58,
        "genres": ["Fantasía", "Acción"],
        "synopsis": (
            "La última guardiana de un dragón dormido debe reunir a los herederos "
            "de cinco casas rivales antes de que un ejército sin bandera llegue "
            "al valle. Ninguno de ellos sabe que el dragón ya despertó."
        ),
        "director": "Gonzalo Arrieta",
        "cast": ["Alba Ferrán", "Ruy Monteagudo", "Sofía Laredo"],
        "country": "España",
        "seasons": [(1, 6), (2, 6)],
    },
    {
        "name": "Pequeños Gigantes",
        "type": "movie",
        "year": 2024,
        "maturity": "TP",
        "rating": 8.0,
        "runtime": 89,
        "genres": ["Animación", "Comedia"],
        "synopsis": (
            "Un grupo de insectos del jardín forma un equipo de fútbol para salvar "
            "su charca de una urbanización. Su única ventaja: nadie los ve venir."
        ),
        "director": "Nuria Bosch",
        "cast": ["Voces de Leo Prats", "Marta Solís", "Iván Rueda"],
        "country": "España",
    },
    {
        "name": "Archivo X-9",
        "type": "series",
        "year": 2025,
        "maturity": "18+",
        "rating": 8.6,
        "runtime": 50,
        "genres": ["Thriller", "Drama"],
        "synopsis": (
            "Una archivera de un periódico encuentra fotografías que documentan "
            "crímenes que aún no han ocurrido. Cada imagen la acerca a un caso "
            "que alguien lleva veinte años intentando borrar."
        ),
        "director": "Raquel Vidal",
        "cast": ["Emma Cano", "Gael Ribas", "Teresa Aldana"],
        "country": "Colombia",
        "seasons": [(1, 6)],
    },
]


# --------------------------------------------------------------------------- #
# Arte SVG
# --------------------------------------------------------------------------- #


def _wrap(text: str, max_chars: int = 14, max_lines: int = 3) -> list[str]:
    words = text.split()
    lines: list[str] = []
    current = ""
    for word in words:
        candidate = f"{current} {word}".strip()
        if current and len(candidate) > max_chars:
            lines.append(current)
            current = word
        else:
            current = candidate
    if current:
        lines.append(current)
    return lines[:max_lines]


def _poster_svg(name: str, year: int, kind: str, palette: tuple[str, str, str]) -> str:
    bg, mid, accent = palette
    lines = _wrap(name)
    font_size = 66 if len(lines) <= 2 else 54
    start_y = 470 - (len(lines) - 1) * (font_size // 2)
    tspans = "".join(
        f'<tspan x="56" dy="{0 if index == 0 else font_size + 10}">{escape(line)}</tspan>'
        for index, line in enumerate(lines)
    )
    kind_label = "PELÍCULA" if kind == "movie" else "SERIE"
    return f"""<svg xmlns="http://www.w3.org/2000/svg" width="600" height="900" viewBox="0 0 600 900">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="{bg}"/>
      <stop offset="0.55" stop-color="{mid}"/>
      <stop offset="1" stop-color="{bg}"/>
    </linearGradient>
    <radialGradient id="glow" cx="0.75" cy="0.2" r="0.75">
      <stop offset="0" stop-color="{accent}" stop-opacity="0.75"/>
      <stop offset="1" stop-color="{accent}" stop-opacity="0"/>
    </radialGradient>
    <filter id="blur"><feGaussianBlur stdDeviation="38"/></filter>
  </defs>
  <rect width="600" height="900" fill="url(#bg)"/>
  <rect width="600" height="900" fill="url(#glow)"/>
  <circle cx="470" cy="230" r="190" fill="{accent}" opacity="0.28" filter="url(#blur)"/>
  <circle cx="110" cy="760" r="170" fill="{accent}" opacity="0.22" filter="url(#blur)"/>
  <g stroke="#ffffff" stroke-opacity="0.10" fill="none">
    <circle cx="300" cy="430" r="250"/>
    <circle cx="300" cy="430" r="320"/>
    <path d="M-40 700 L640 380"/>
    <path d="M-40 790 L640 470"/>
  </g>
  <text x="56" y="88" fill="#ffffff" opacity="0.75" font-family="Arial, Helvetica, sans-serif"
        font-size="19" letter-spacing="8">NCLONE</text>
  <text x="56" y="{start_y}" fill="#ffffff" font-family="Arial, Helvetica, sans-serif"
        font-size="{font_size}" font-weight="800" letter-spacing="-1">{tspans}</text>
  <text x="56" y="812" fill="#ffffff" opacity="0.62" font-family="Arial, Helvetica, sans-serif"
        font-size="20" letter-spacing="4">{kind_label}</text>
  <text x="544" y="812" fill="#ffffff" opacity="0.62" text-anchor="end"
        font-family="Arial, Helvetica, sans-serif" font-size="20">{year}</text>
</svg>
"""


def _backdrop_svg(name: str, palette: tuple[str, str, str]) -> str:
    bg, mid, accent = palette
    return f"""<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="900" viewBox="0 0 1600 900">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="{bg}"/>
      <stop offset="0.6" stop-color="{mid}"/>
      <stop offset="1" stop-color="{bg}"/>
    </linearGradient>
    <radialGradient id="glow" cx="0.7" cy="0.3" r="0.8">
      <stop offset="0" stop-color="{accent}" stop-opacity="0.8"/>
      <stop offset="1" stop-color="{accent}" stop-opacity="0"/>
    </radialGradient>
    <filter id="blur"><feGaussianBlur stdDeviation="70"/></filter>
  </defs>
  <rect width="1600" height="900" fill="url(#bg)"/>
  <rect width="1600" height="900" fill="url(#glow)"/>
  <circle cx="1250" cy="260" r="300" fill="{accent}" opacity="0.25" filter="url(#blur)"/>
  <circle cx="280" cy="720" r="260" fill="{accent}" opacity="0.20" filter="url(#blur)"/>
  <g stroke="#ffffff" stroke-opacity="0.09" fill="none">
    <circle cx="1180" cy="360" r="330"/>
    <circle cx="1180" cy="360" r="430"/>
    <path d="M-100 640 L1700 240"/>
    <path d="M-100 800 L1700 400"/>
  </g>
  <text x="60" y="840" fill="#ffffff" opacity="0.18" font-family="Arial, Helvetica, sans-serif"
        font-size="110" font-weight="800">{escape(name)}</text>
</svg>
"""


def _write_media(title: dict, palette: tuple[str, str, str], slug: str) -> tuple[str, str]:
    posters = settings.MEDIA_DIR / "posters"
    backdrops = settings.MEDIA_DIR / "backdrops"
    posters.mkdir(parents=True, exist_ok=True)
    backdrops.mkdir(parents=True, exist_ok=True)

    poster_path = posters / f"{slug}.svg"
    backdrop_path = backdrops / f"{slug}.svg"
    poster_path.write_text(
        _poster_svg(title["name"], title["year"], title["type"], palette), encoding="utf-8"
    )
    backdrop_path.write_text(_backdrop_svg(title["name"], palette), encoding="utf-8")
    return (
        f"/media/posters/{slug}.svg",
        f"/media/backdrops/{slug}.svg",
    )


# --------------------------------------------------------------------------- #
# Seed
# --------------------------------------------------------------------------- #


def seed_database(db: Session) -> bool:
    """Crea datos de demostración si la base de datos aún no está sembrada."""
    if db.scalar(select(User.id).where(User.email == settings.SEED_ADMIN_EMAIL)):
        return False

    # Reinicia metadatos de medios para que los SVG existan.
    settings.MEDIA_DIR.mkdir(parents=True, exist_ok=True)

    genre_by_name: dict[str, Genre] = {}
    for name in GENRES:
        genre = Genre(name=name, slug=slugify(name))
        db.add(genre)
        genre_by_name[name] = genre
    db.flush()

    titles: list[Title] = []
    for index, data in enumerate(TITLES):
        slug = slugify(data["name"])
        palette = PALETTES[index % len(PALETTES)]
        poster_url, backdrop_url = _write_media(data, palette, slug)

        title = Title(
            slug=slug,
            name=data["name"],
            synopsis=data["synopsis"],
            type=data["type"],
            release_year=data["year"],
            maturity_rating=data["maturity"],
            runtime_minutes=data["runtime"],
            poster_url=poster_url,
            backdrop_url=backdrop_url,
            video_url=SAMPLE_HLS if index % 3 == 0 else SAMPLE_MP4[index % len(SAMPLE_MP4)],
            imdb_rating=data["rating"],
            director=data["director"],
            cast=data["cast"],
            country=data["country"],
            is_featured=data.get("featured", False),
            genres=[genre_by_name[g] for g in data["genres"]],
        )
        db.add(title)
        db.flush()
        titles.append(title)

        for season_number, episode_count in data.get("seasons", []):
            season = Season(
                title_id=title.id,
                number=season_number,
                name=f"Temporada {season_number}",
                synopsis=f"Temporada {season_number} de {title.name}.",
                poster_url=poster_url,
            )
            db.add(season)
            db.flush()
            for episode_number in range(1, episode_count + 1):
                db.add(
                    Episode(
                        season_id=season.id,
                        number=episode_number,
                        name=f"Episodio {episode_number}",
                        synopsis=(
                            f"Episodio {episode_number} de la temporada {season_number} "
                            f"de {title.name}."
                        ),
                        runtime_minutes=data["runtime"],
                        still_url=backdrop_url,
                        video_url=SAMPLE_HLS
                        if episode_number % 2 == 0
                        else SAMPLE_MP4[episode_number % len(SAMPLE_MP4)],
                    )
                )

    admin = User(
        email=settings.SEED_ADMIN_EMAIL,
        hashed_password=hash_password(settings.SEED_ADMIN_PASSWORD),
        full_name="Administrador NClone",
        is_superuser=True,
    )
    demo = User(
        email=settings.SEED_DEMO_EMAIL,
        hashed_password=hash_password(settings.SEED_DEMO_PASSWORD),
        full_name="Cuenta de demostración",
    )
    db.add_all([admin, demo])
    db.flush()

    admin_profile = Profile(
        user_id=admin.id, name="Admin", avatar_color="#e50914", language="es"
    )
    demo_profile = Profile(
        user_id=demo.id, name="Daniel", avatar_color="#2563eb", language="es"
    )
    kids_profile = Profile(
        user_id=demo.id, name="Pequeños", avatar_color="#f59e0b", is_kids=True
    )
    db.add_all([admin_profile, demo_profile, kids_profile])
    db.flush()

    # Mi lista de ejemplo
    for title in titles[:3]:
        db.add(WatchlistItem(profile_id=demo_profile.id, title_id=title.id))

    # Progreso de ejemplo: película al 40% y serie al 60%
    movie = next(t for t in titles if t.type == "movie")
    series = next(t for t in titles if t.type == "series")
    first_episode = db.scalar(
        select(Episode)
        .join(Season, Season.id == Episode.season_id)
        .where(Season.title_id == series.id)
        .order_by(Season.number, Episode.number)
        .limit(1)
    )
    db.add(
        WatchProgress(
            profile_id=demo_profile.id,
            title_id=movie.id,
            position_seconds=2880,
            duration_seconds=7200,
        )
    )
    if first_episode is not None:
        db.add(
            WatchProgress(
                profile_id=demo_profile.id,
                title_id=series.id,
                episode_id=first_episode.id,
                position_seconds=1500,
                duration_seconds=3120,
            )
        )

    db.commit()
    return True
