# Evidencia de Ejercicio — starter Fase 1

Web de estudios recientes sobre entrenamiento (hipertrofia, fuerza,
cargas, volumen, frecuencia, ejercicios específicos) con resumen y
fuente verificable. Proyecto de aprendizaje DevSecOps.

Stack: **Astro + React** (frontend), **FastAPI** (backend Python),
**PostgreSQL** (desde la fase 2; en esta fase los datos viven en un JSON).

## Estructura

```
starter-fase1/
├── worker/          # ingesta desde PubMed (Python, sin dependencias)
│   ├── ingesta.py
│   ├── consultas.json
│   └── test_ingesta.py
├── backend/         # API FastAPI de solo lectura
│   └── app/main.py
├── frontend/        # Astro + isla de React para el buscador
│   └── src/
├── docker-compose.yml   # PostgreSQL para la fase 2
└── .github/workflows/ci.yml
```

## Paso 1 — Traer estudios reales (worker)

Requisitos: Python 3.11+ (nada más; usa solo la biblioteca estándar).

```powershell
cd worker
python -m unittest test_ingesta -v
python ingesta.py --max 12 --desde 2025
```

Eso genera `worker/data/estudios.json` con estudios deduplicados por
DOI/PMID, clasificados por tema y con puntaje de respaldo. El estudio
de Pelland et al. (2026) viene como semilla en `consultas.json`.

Para que el frontend use datos frescos, copia el JSON generado:

```powershell
Copy-Item worker\data\estudios.json frontend\src\data\estudios.json
```

## Paso 2 — Levantar el frontend (Astro + React)

Requisitos: Node.js 20+.

```powershell
cd frontend
npm install
npm run dev
```

Abre http://localhost:4321 — verás el estudio destacado, el buscador
con filtros por tema y una página por estudio en `/estudios/<slug>/`.

Para verificar la compilación de producción:

```powershell
npm run build
```

## Paso 3 — Levantar la API (FastAPI)

La forma recomendada en Windows es el script incluido, que crea el
entorno virtual, instala las dependencias y arranca la API:

```powershell
cd backend
.\iniciar.ps1
```

Si prefieres hacerlo a mano, usa siempre `python -m uvicorn` (así no
dependes de que el comando `uvicorn` esté en el PATH de Windows):

```powershell
cd backend
py -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
```

Prueba http://localhost:8000/health y
http://localhost:8000/api/studies?tema=hipertrofia

### Si PowerShell dice que `uvicorn` no se reconoce

Ese error (`CommandNotFoundException`) significa que uvicorn no está
instalado en el Python que PowerShell está usando, o que su carpeta de
scripts no está en el PATH. No es un error de tu código. La solución es
instalar las dependencias en un entorno virtual y lanzar uvicorn como
módulo de Python (`python -m uvicorn`), como en los comandos de arriba
o con `.\iniciar.ps1`.

## Paso 4 — Fase 2: guardar los estudios en una base de datos

Hay tres rutas. La recomendada para tu camino DevSecOps es la A,
porque Docker es la misma herramienta que ya usas en servidoraud y
te servirá para todo lo demás (Redis, CI local, Kubernetes después).
La B te deja avanzar hoy sin instalar nada. La C es PostgreSQL real
en la nube, gratis y sin instalar.

### Ruta A — Docker Desktop + PostgreSQL local (recomendada)

1. Instala Docker Desktop para Windows desde la guía oficial:
   https://docs.docker.com/desktop/setup/install/windows-install/
   - Descarga "Docker Desktop for Windows - x86_64" y ejecuta el instalador.
   - Deja la instalación por usuario (recomendada) y el backend WSL 2.
   - Requisitos: Windows 10/11 64-bit actualizado, WSL 2.1.5+ y 8 GB de RAM.
   - Si pide activar WSL 2, corre en PowerShell como administrador:
     `wsl --install` y reinicia la PC.
2. Abre Docker Desktop y espera a que diga que el motor está corriendo.
3. Verifica en PowerShell: `docker --version` y `docker compose version`.
4. Levanta la base y sigue con Alembic:

```powershell
# 1) Levanta PostgreSQL (desde la raíz del proyecto)
Copy-Item .env.example .env   # solo la primera vez; edita la clave si quieres
docker compose up -d db

# 2) Crea las tablas con Alembic (desde backend)
cd backend
.\.venv\Scripts\python.exe -m alembic upgrade head

# 3) Guarda los estudios del JSON en la base (desde worker)
cd ..\worker
..\backend\.venv\Scripts\python.exe guardar_db.py

# 4) Reinicia la API: iniciar.ps1 detecta PostgreSQL y lo usa solo
cd ..\backend
.\iniciar.ps1
```

#### Si `docker compose` dice "failed to connect to the docker API"

Ese error (`npipe:////./pipe/docker_engine ... El sistema no puede
encontrar el archivo especificado`) significa que el comando `docker`
existe pero el motor de Docker Desktop no está corriendo. No es un
error del proyecto. Haz esto:

1. Abre **Docker Desktop** desde el menú Inicio.
2. Espera a que el motor termine de arrancar (icono de la ballena
   estable; la primera vez puede tardar 1-2 minutos).
3. En PowerShell verifica con `docker ps`: debe responder una tabla
   vacía, sin error.
4. Vuelve a correr `docker compose up -d db`.

Si Docker Desktop no abre o el motor nunca arranca:

- Corre `.\verificar-docker.ps1` (en la raíz del proyecto) y revisa
  qué paso marca FALTA.
- Cierra Docker Desktop, corre `wsl --shutdown` y vuelve a abrirlo.
- Revisa `wsl --status`; si WSL no está instalado, corre
  `wsl --install` como administrador y reinicia la PC.
- En Docker Desktop > Settings > General, confirma que
  "Use the WSL 2 based engine" está activado.

#### Si Docker Desktop dice "There was a problem with WSL" (ERROR_NO_SYSTEM_RESOURCES)

Ese error al abrir Docker Desktop significa que WSL2 no pudo crear
su máquina virtual (`CreateVm/HCS/ERROR_NO_SYSTEM_RESOURCES`). Casi
siempre es una de estas tres cosas: virtualización desactivada en la
BIOS/UEFI, la característica "Plataforma de máquina virtual" sin
activar, o WSL desactualizado. Arreglo en orden:

1. Pulsa **Quit** en el diálogo de Docker.
2. Comprueba la virtualización: Administrador de tareas >
   Rendimiento > CPU. Debe decir **Virtualización: Habilitado**.
   Si dice Deshabilitado, reinicia la PC, entra a la BIOS/UEFI
   (suele ser Supr, F2 o F10 al encender) y activa
   **Intel VT-x / Intel Virtualization Technology** o
   **AMD SVM Mode** (según tu procesador). Guarda y sal.
3. En PowerShell **como administrador**, actualiza y activa WSL:

```powershell
wsl --update
wsl --install --no-distribution
```

4. **Reinicia la PC** (necesario tras activar la plataforma).
5. Verifica con `wsl --status` y abre Docker Desktop.

Si tras eso sigue fallando, corre `.\verificar-docker.ps1`: su
sección 5 reporta si la virtualización está activa en el firmware.
Mientras tanto, la ruta B (SQLite) te deja avanzar sin Docker.

### Ruta B — SQLite hoy, PostgreSQL después (sin instalar nada)

SQLite viene con Python. El mismo código de la fase 2 funciona;
solo cambia la URL de conexión. No tendrás la búsqueda `tsvector`
de PostgreSQL, pero sí modelos, migraciones, guardado y sinónimos.

```powershell
cd backend
.\iniciar-sqlite.ps1
```

Ese script crea `backend/evidencia.db`, corre Alembic, guarda los
35 estudios y levanta la API. `/health` responderá
`{"ok":true,"fuente":"sqlite","estudios":35}`. Cuando instales
Docker, cambias a la ruta A sin tocar el código.

### Ruta C — Neon: PostgreSQL gratis en la nube (sin instalar)

1. Crea una cuenta gratuita en https://neon.com (plan Free: sin
   tarjeta, 1 GB por proyecto y 100 horas de cómputo al mes).
2. Crea un proyecto y copia su cadena de conexión.
3. En PowerShell, conviértela al formato de SQLAlchemy (añade
   `+psycopg` y `?sslmode=require`):

```powershell
$env:DATABASE_URL = "postgresql+psycopg://USUARIO:CLAVE@HOST/BASE?sslmode=require"
cd backend
.\.venv\Scripts\python.exe -m alembic upgrade head
cd ..\worker
..\backend\.venv\Scripts\python.exe guardar_db.py
cd ..\backend
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
```

Nunca pegues esa cadena de conexión en el chat ni la subas a GitHub:
va solo en tu terminal o en tu `.env` local.

Verifica en http://localhost:8000/health que responda
`{"ok":true,"fuente":"postgresql","estudios":35}` (o `"sqlite"` en
la ruta B) y prueba la búsqueda
con sinónimos: http://localhost:8000/api/studies?q=sentadilla debe
devolver estudios con "squat" aunque buscaste en español.

En el frontend, el buscador ahora consulta la API (con respaldo local
si la API está apagada): escribe "sentadilla" y verás resultados en
inglés encontrados gracias a los sinónimos del servidor.

Pruebas de la API (sin Docker, con SQLite temporal):

```powershell
cd backend
.\.venv\Scripts\python.exe -m pip install pytest httpx2
.\.venv\Scripts\python.exe -m pytest test_api.py -v
```

## Actualización automática: estudios nuevos cada semana

La colección no es fija: el worker busca estudios nuevos en PubMed,
los fusiona con los ya guardados (sin perder los estudios clave) y la
web los muestra al reconstruirse. El buscador consulta la API en vivo,
así que una palabra clave encuentra también los estudios recientes;
la fecha de la última actualización se ve en la portada y en el
buscador.

En tu PC, un solo comando actualiza todo (últimos 7 días por defecto):

```powershell
.\actualizar.ps1
.\actualizar.ps1 -Dias 30   # ventana más amplia
```

Eso corre `ingesta.py --dias N` (solo estudios nuevos, fusionados por
PMID), guarda en PostgreSQL con `guardar_db.py` y copia los datos al
frontend. El filtro de calidad excluye reportes de caso y series
quirúrgicas para que la búsqueda no se llene de ruido.

En producción, `.github/workflows/actualizar.yml` hace lo mismo a
diario (11:00 UTC = 06:00 en Lima): ingesta → base de datos (Neon) →
commit de datos → reconstrucción del sitio. Solo necesitas crear los
secretos `DATABASE_URL`, `NCBI_EMAIL` y, opcionalmente,
`VERCEL_DEPLOY_HOOK` en GitHub.

Además, al compilar, el frontend lee los estudios desde la API
(`frontend/src/lib/estudios.js`) y solo usa el JSON local si la API
no responde: cada reconstrucción incluye lo último guardado.

## Fase 3 — Temas, RSS, sitemap y tarjetas para compartir

Novedades:

- `/temas/`: índice de temas con conteo y descripción.
- `/temas/<tema>/`: página por tema con sus estudios ordenados por
  respaldo. Las etiquetas de cada tarjeta ahora enlazan a su tema.
- `/rss.xml`: feed RSS 2.0 con los 30 estudios más recientes, para
  lectores de feeds y futuras alertas.
- `/sitemap.xml`: lista todas las páginas para que Google las indexe.
- Metadatos Open Graph + URL canónica en cada página: al compartir
  un estudio por WhatsApp/X/Telegram saldrá título y descripción.

Para probarla solo necesitas reconstruir el frontend:

```powershell
cd frontend
npm run dev
```

y visitar http://localhost:4321/temas/ , http://localhost:4321/rss.xml
y http://localhost:4321/sitemap.xml . Al desplegar, cambia `site`
en `frontend/astro.config.mjs` por tu dominio real para que el
sitemap, el RSS y las tarjetas salgan con la URL correcta.

## Fase 4 — Resúmenes estructurados en español

Cada ficha puede mostrar un resumen en español simple con objetivo,
entrenamiento aplicado, población, resultados, conclusión, aplicación
práctica, limitaciones y datos clave (participantes, semanas, %1RM).
Reglas: solo se usa el abstract, cada número del resumen se valida
contra la fuente (si un número no está en el abstract, se rechaza),
lo que no consta se escribe "No reportado en el resumen", y los
estudios con respaldo >= 35 quedan "pendiente_revision" hasta que los
apruebes tras compararlos con el abstract original.

Pasos en tu PC:

```powershell
cd backend
.\.venv\Scripts\python.exe -m alembic upgrade head   # crea las columnas del resumen

cd ..\worker
# 1) Base inmediata sin IA (estructura + datos clave):
..\backend\.venv\Scripts\python.exe resumir.py --modo extraccion

# 2) Resúmenes en español con Gemini (gratis). Pon tu clave de Google
#    AI Studio SOLO en tu terminal, nunca en el chat ni en GitHub:
$env:GEMINI_API_KEY = "tu-clave"
..\backend\.venv\Scripts\python.exe resumir.py --modo gemini --limite 5
```

Revisa esas 5 fichas en la web contra su abstract. Si están bien,
corre sin `--limite` para el resto. Para aprobar un estudio clave
tras revisarlo:

```powershell
..\backend\.venv\Scripts\python.exe resumir.py --aprobar 41343037
```

`actualizar.ps1` ya genera resúmenes por extracción para los estudios
nuevos; el modo Gemini se corre cuando quieras subirlos a español
simple. En GitHub Actions, si creas el secreto `GEMINI_API_KEY`, la
actualización diaria usará Gemini automáticamente.

## Fase 5: despliegue gratuito (Vercel + Render + Neon)

Arquitectura: el frontend estático va en Vercel, la API (Docker) en
Render y PostgreSQL en Neon. Todo en planes gratuitos; la API de
Render duerme tras 15 minutos sin tráfico y despierta en ~1 minuto
(el frontend sigue funcionando con el JSON de respaldo mientras tanto).

### 1. Base de datos en Neon
1. Crea cuenta en neon.com (sin tarjeta) y un proyecto PostgreSQL.
2. Copia la cadena de conexión y adáptala a SQLAlchemy:
   `postgresql+psycopg://usuario:clave@host/base?sslmode=require`
3. Desde tu PC, crea las tablas y carga los estudios:

```powershell
cd backend
$env:DATABASE_URL = "postgresql+psycopg://...?sslmode=require"
.\.venv\Scripts\python.exe -m alembic upgrade head
cd ..\worker
..\backend\.venv\Scripts\python.exe guardar_db.py --podar
..\backend\.venv\Scripts\python.exe resumir.py --modo extraccion
```

### 2. API en Render
1. Sube el proyecto a GitHub (repo nuevo, p. ej. `evidencia-ejercicio`).
2. En Render: New > Blueprint, elige el repo (usa `render.yaml`).
3. Carga las variables: `DATABASE_URL` (la de Neon) y
   `CORS_ORIGINS` (la URL de Vercel, cuando la tengas).
4. Verifica `https://tu-api.onrender.com/health`.

### 3. Frontend en Vercel
1. En Vercel: Add New > Project, importa el repo.
2. Root Directory: `frontend`. Framework: Astro (autodetectado).
3. Variable de entorno: `PUBLIC_API_URL=https://tu-api.onrender.com`.
4. Deploy. La URL pública (sitemap, RSS, Open Graph) se detecta sola
   en Vercel; con dominio propio define `PUBLIC_SITE_URL` en las
   variables del proyecto y actualiza `CORS_ORIGINS` en Render con
   ese dominio (la API se redespliega sola al guardar la variable).

### 4. Actualización diaria automática
En GitHub > Settings > Secrets and variables > Actions, crea:
- `DATABASE_URL` (Neon), `NCBI_EMAIL`, `GEMINI_API_KEY` (opcional).
- `VERCEL_DEPLOY_HOOK` (opcional): en Vercel > Settings > Git >
  Deploy Hooks crea uno para `main`; la ingesta diaria lo llama tras
  guardar estudios nuevos y la web se reconstruye sola.

### Seguridad incluida
- API: CORS por lista blanca, límite 120 peticiones/min por IP,
  cabeceras de seguridad, `/docs` apagado en producción.
- Contenedor sin root, con healthcheck en el puerto de Render.
- CI: pruebas del worker y la API, Bandit (sin contar las pruebas),
  pip-audit y gitleaks. El XML de PubMed se parsea con defusedxml.
- Frontend: cabeceras de seguridad vía `vercel.json`.
- Respaldo con resúmenes: `resumir.py` exporta la base al JSON que
  viaja en el repo, así una compilación con la API dormida conserva
  los resúmenes en español; además la compilación despierta la API
  y reintenta antes de caer al respaldo.

## Fase 6: rediseño completo del frontend

- Diseño nuevo: hero con estadísticas, tarjetas con medidor de
  respaldo por color, fichas con barra lateral (respaldo, fuente,
  aviso), temas con iconos y modo oscuro automático.
- Sin emojis: todos los iconos son SVG de Lucide (licencia ISC)
  descargados en `frontend/src/icons/` y servidos en línea desde
  `frontend/src/lib/iconos.js` (sin peticiones externas).
- Tipografía Inter, tipos de estudio traducidos al español
  (Metaanálisis, Revisión sistemática, etc.) y nombres de tema
  legibles (Proximidad al fallo, Rango de movimiento).

## Fase 7: calculadora, filtros avanzados y comparador

- **Calculadora de volumen semanal** (`/calculadora/`): catálogo de
  135 ejercicios en 13 grupos musculares, con series directas (1) e
  indirectas (0.5), el método fraccional de Pelland et al. 2026;
  zonas de dosis-respuesta por músculo y guardado en el navegador.
  La sección **Detalles** muestra las series reales por grupo
  (directas, indirectas ×0.5 y total fraccionado) y **Consejos según
  la evidencia** detecta redundancia, exceso de volumen y fatiga
  indirecta oculta.
- **Splits de rutina**: 10 estructuras (rutina libre, Full Body,
  Torso/Pierna UL, PPL, PPL ×2, PPL + UL, Full Body + UL,
  Empuje/Tirón, Arnold y Bro split). Al elegir una, los ejercicios
  se agregan por día y las sesiones por músculo se derivan de los
  días; incluye reparto automático de la rutina libre, duración
  estimada por día y consejos de solapamiento entre días seguidos.
- **Calculadora de 1RM** (`/calculadora-1rm/`): cinco fórmulas
  publicadas (Epley, Brzycki, Lombardi, O'Conner y Wathan) con RIR,
  promedio, tabla de cargas por porcentaje y gráfico %1RM según
  repeticiones.
- **Gráficos de dosis-respuesta** en la ficha de Pelland: curvas de
  hipertrofia y fuerza contra series semanales y efecto de la
  frecuencia, etiquetados como ilustrativos (reproducen la forma
  descrita por el estudio, no sus coeficientes exactos) con enlace
  al artículo original.
- **Filtros avanzados**: tipo de estudio, población, respaldo
  mínimo, año y orden (recientes / mayor respaldo / título), en la
  API (`tipo`, `poblacion`, `respaldo_min`, `anio_desde`, `orden`)
  y en el buscador, con respaldo local idéntico.
- **Exportar cita**: botones en cada ficha para copiar la cita en
  APA o BibTeX.
- **Comparador** (`/comparar/`): hasta 3 estudios lado a lado con
  URL compartible (`?a=slug&b=slug`); cada tarjeta enlaza a comparar.
- El feed RSS sigue en `/rss.xml` con vista legible y
  autodescubrimiento para lectores, sin enlace visible en la
  navegación. La web es responsive y está reforzada para móvil
  (rejillas sin desborde en 320 px, tablas con desplazamiento
  horizontal, botones táctiles e inputs a 16 px).
- Los resúmenes quedan en inglés por decisión del usuario
  (prefiere el traductor del navegador); la ruta Gemini sigue
  disponible en `resumir.py` si algún día se quiere activar.

## Qué sigue
- Fase 8: búsqueda semántica con pgvector, páginas por ejercicio,
  alertas por tema, citas OpenAlex y glosario.
