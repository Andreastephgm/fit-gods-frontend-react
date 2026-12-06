# Fit Gods — Frontend Web

Interfaz web desarrollada con **React** y **Vite** para la aplicación **Fit Gods** (registro, inicio de sesión, rutinas, ejercicios y seguimiento de progreso), conectada a la API REST del backend en Spring Boot.

---

## Stack tecnológico

- **Librería UI:** React
- **Bundler / Dev server:** Vite
- **Enrutamiento y estilos:** según configuración del proyecto (`package.json`)
- **Despliegue:** Vercel

---

## Estructura del proyecto

```text
.
├── public/
├── src/
│   ├── api/
│   │   └── apiClient.js
│   ├── pages/
│   ├── components/
│   └── main.jsx
├── index.html
├── package.json
├── vercel.json
└── README.md
```

---

## Instalación y ejecución en local

### 1. Requisitos previos

- **Node.js** (versión 18 o superior recomendada) y **npm** instalados (`node -v`, `npm -v`).
- Backend de **Fit Gods** corriendo en local (por defecto en `http://localhost:8080`) o apuntando a una API remota.

### 2. Clonar el repositorio e instalar dependencias

```bash
git clone <URL_DE_TU_REPOSITORIO_FRONTEND>
cd <CARPETA_DEL_FRONTEND>
npm install
```

### 3. Configurar variables de entorno en local

Crea un archivo `.env` en la raíz de la carpeta del frontend (no lo subas a Git; debe estar en `.gitignore`) con la URL base del backend:

```env
VITE_API_URL=http://localhost:8080
```

> Nota: en Vite, las variables de entorno visibles en el cliente deben empezar con `VITE_` y se inyectan durante el build.

### 4. Iniciar el servidor de desarrollo

```bash
npm run dev
```

Abre la URL local que muestre Vite en la terminal (por ejemplo, `http://localhost:5173`).

### 5. Generar build de producción en local

```bash
npm run build
```

Puedes previsualizar el build generado con:

```bash
npm run preview
```

---

## Despliegue en Vercel

### 1. Importar proyecto y configurar el Root Directory

1. Entra a **Vercel** e importa el repositorio desde GitHub.
2. En **Settings -> General**, verifica:
   - **Root Directory:** carpeta donde está el `package.json` del frontend (déjalo vacío si el frontend está en la raíz del repositorio).
   - **Build Command:** `npm run build` (o `vite build`).
   - **Output Directory:** `dist`.

### 2. Configurar `VITE_API_URL` en Vercel

1. Ve a **Settings -> Environment Variables**.
2. Crea o edita la variable `VITE_API_URL` con el valor en texto plano (sin corchetes, sin comillas y sin `/` al final):

```text
[https://fit-gods-auth-production.up.railway.app](https://fit-gods-auth-production.up.railway.app)
```

3. Activa la variable para **Production** (y **Preview** si pruebas enlaces de despliegue).

### 3. Rutas SPA (`vercel.json`)

Para que rutas directas o recargas en rutas de la app (como `/register` o `/login`) no devuelvan `404` en Vercel, incluye un archivo `vercel.json` en la raíz del frontend:

```json
{
  "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }]
}
```

### 4. Desplegar y verificar

1. Haz push a la rama principal (`main`) o ve a **Deployments -> Redeploy** (sin usar caché de build si lo necesitas) tras cambiar `VITE_API_URL`.
2. Espera a que el despliegue quede en estado **Ready**.
3. Abre la URL del despliegue en una ventana privada, revisa en las herramientas de desarrollo (**Red / Consola**) que las peticiones salgan hacia `https://fit-gods-auth-production.up.railway.app/api/...` y prueba el flujo de registro e inicio de sesión.
