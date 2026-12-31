# IndustrialPro - Task Manager + Pomodoro

## Descripción
Gestor de tareas con temporizador Pomodoro, estadísticas y checklists anidadas.

## Arquitectura
- **Backend**: FastAPI + SQLite (aiosqlite)
- **Frontend**: React 18 + Vite + Tailwind + Zustand
- **Estado**: Zustand con persistencia
- **UI**: Tailwind CSS con Feather icons

## Estructura
```
industrialpro/
├── backend/
│   ├── app.py            # FastAPI con CRUD + stats
│   ├── database.py       # Async SQLite
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── components/   # TaskList, TaskItem, Timer
│   │   ├── store/        # Zustand store
│   │   └── App.jsx       # Task manager completo
│   ├── package.json
│   └── index.html
└── README.md
```

## Despliegue Local
```bash
cd apps/industrialpro
# Backend
cd backend && python3 -m venv venv && source venv/bin/activate && pip install -r requirements.txt && uvicorn app:app --host 0.0.0.0 --port 8000
# Frontend
cd ../frontend && npm install && npm run dev
```

## Endpoints del Backend
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/tasks/` | Lista todas las tareas |
| POST | `/api/tasks/` | Crea nueva tarea |
| PUT | `/api/tasks/{id}` | Actualiza tarea |
| DELETE | `/api/tasks/{id}` | Elimina tarea |
| GET | `/api/stats/` | Estadísticas de productividad |

## Características
- ✅ CRUD completo de tareas
- ✅ Temporizador Pomodoro con asignación de tareas
- ✅ Estadísticas de productividad
- ✅ Checklists anidadas
- ✅ Feather icons
- ✅ Tailwind CSS
- ✅ Zustand para estado global

## Mejoras Fusionadas
- ✅ Backend FastAPI funcional con aiosqlite
- ✅ Frontend React con componentes TaskList/TaskItem/Timer
- ✅ API URL corregida a endpoints FastAPI
- ✅ Zustand store implementado
- ✅ Nested checklist support
- ✅ Recurring tasks UI

### Espacio web abierto sin cuenta
La ruta canónica web reutiliza los componentes originales. Los registros introducidos se guardan en el navegador; no se comparten con la base privada ni controlan equipos físicos. Un navegador nuevo empieza vacío (sin datos de ejemplo); se conserva el almacenamiento previo. La versión de gestión original y sus endpoints autenticados siguen disponibles en el código y despliegue privado preexistente. Su conexión desde esta misma web requeriría una asociación verificada y permisos definidos; no se crea ni modifica ningún usuario con esta publicación.

Copia local: exportación JSON versionada, importación validada (máximo 2 MB, identificadores únicos y referencias correctas), confirmación explícita, recuperación voluntaria de registros guardados por la edición anterior y posibilidad de deshacer la última importación. Los datos se mantienen en el navegador; no se transmiten al servidor. El comportamiento de los temporizadores se conserva, los estados de maquinaria son registros manuales sin telemetría y no se importan valores de RPM como medición real. La ayuda IA se mantiene pendiente hasta que el servicio de IA gratuito autorice explícitamente el alcance IndustrialPro.

Ajuste de interfaz: sin avisos técnicos repetitivos al entrar; detalle de almacenamiento y alcance en el apartado discreto «Acerca de los registros». No cambia la persistencia, permisos, backend, cuentas ni ruta. Los estados de maquinaria en IndustrialPro se identifican como registros manuales.
