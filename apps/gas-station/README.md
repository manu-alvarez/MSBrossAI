# React + TypeScript + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend updating the configuration to enable type-aware lint rules:

```js
export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...

      // Remove tseslint.configs.recommended and replace with this
      tseslint.configs.recommendedTypeChecked,
      // Alternatively, use this for stricter rules
      tseslint.configs.strictTypeChecked,
      // Optionally, add this for stylistic rules
      tseslint.configs.stylisticTypeChecked,

      // Other configs...
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])
```

You can also install [eslint-plugin-react-x](https://github.com/Rel1cx/eslint-react/tree/main/packages/plugins/eslint-plugin-react-x) and [eslint-plugin-react-dom](https://github.com/Rel1cx/eslint-react/tree/main/packages/plugins/eslint-plugin-react-dom) for React-specific lint rules:

```js
// eslint.config.js
import reactX from 'eslint-plugin-react-x'
import reactDom from 'eslint-plugin-react-dom'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...
      // Enable lint rules for React
      reactX.configs['recommended-typescript'],
      // Enable lint rules for React DOM
      reactDom.configs.recommended,
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])
```

## Una fuente, dos entornos de ejecución

- `npm run build`: cliente original React/MUI, mismo contrato FastAPI y autenticación PIN/usuario, datos existentes sin migración ni cambios de servidor. No expone el servicio de práctica. No publicar este build privado en la web pública.
- `npm run build:practice`: mismos `App.tsx`, seis vistas, identidad visual y estilos originales; Vite activa únicamente el adaptador de práctica mediante `.env.practice`. Exporta `dist-practice/` bajo `/app/gas-station/`, con assets en `assets-base/assets/` para el origen Caddy existente. Conserva el namespace local y sesión anónima D1 ya existentes (`msbross:gas-station-public:v1` y `:sync:v1`), validación, backup de importación, CRUD, cálculos de checklist/caducidad/turnos nocturnos, sincronización voluntaria y asistencia IA pública con consentimiento. No contiene rutas de autenticación ni token del backend privado; no hay nóminas, usuarios reales, datos operativos o cuentas de la estación real en modo práctica.
- `npm run test:practice`: pruebas de almacenamiento ficticio, CRUD/horarios, fail-closed e importación; no llama a red. `npx tsc --noEmit -p tsconfig.app.json` comprueba el cliente original.

El Worker D1 y el Worker IA existentes no se modifican. No se toca el backend FastAPI ni archivos de base de datos. El modo privado no se habilita mediante un parámetro de la URL pública. Publicar sólo `dist-practice/` tras aprobación.

### Espacio web abierto sin cuenta
La ruta canónica web reutiliza los componentes originales. Los registros introducidos se guardan en el navegador; no se comparten con la base privada ni controlan equipos físicos. Un navegador nuevo empieza vacío (sin datos de ejemplo); se conserva el almacenamiento previo. La versión de gestión original y sus endpoints autenticados siguen disponibles en el código y despliegue privado preexistente. Su conexión desde esta misma web requeriría una asociación verificada y permisos definidos; no se crea ni modifica ningún usuario con esta publicación.

Ajuste de interfaz: sin avisos técnicos repetitivos al entrar; detalle de almacenamiento y alcance en el apartado discreto «Acerca de los registros». No cambia la persistencia, permisos, backend, cuentas ni ruta. Los estados de maquinaria en IndustrialPro se identifican como registros manuales.
