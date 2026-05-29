# Beauty & Spa — Business Dashboard

Dashboard de gestión para clínicas de estética, spas y centros de belleza. Incluye análisis de ventas, rendimiento de staff, cancelaciones, sucursales y un chatbot de IA con storytelling.

![Dashboard Preview](static/logo.svg)

## ✨ Features

- 📊 **KPIs en tiempo real** — Ventas, citas, ticket promedio, ocupación, rebooking
- 👥 **Staff Management** — Perfiles, rendimiento, cancelaciones, comisiones
- 🏢 **Multi-sucursal** — Comparativa de centros, recursos, ROI por ubicación
- 📈 **Gráficos interactivos** — Chart.js con tema claro/oscuro
- 🤖 **Chatbot IA** — OpenRouter (modelos free) + fallback narrativo local
  - Storytelling con datos: explica métricas como historias de negocio
  - Protección contra prompt injection
  - Rate limiting: 2 requests / 5 minutos
- 🌓 **Tema claro/oscuro** — Persistente en localStorage
- 📱 **PWA ready** — Manifest, iconos, responsive
- 🐳 **Docker** — Listo para deploy con Docker Compose

## 🚀 Quick Start

### Local

```bash
# Crear entorno virtual
python3 -m venv venv
source venv/bin/activate

# Instalar dependencias
pip install -r requirements.txt

# Opcional: configurar OpenRouter para el chatbot IA
export OPENROUTER_API_KEY="sk-or-v1-..."
export OPENROUTER_MODEL="meta-llama/llama-3.1-8b-instruct:free"

# Ejecutar
python app.py
```

Abre [http://localhost:5001](http://localhost:5001)

### Docker

```bash
docker-compose up --build
```

## 🤖 Chatbot IA

El chatbot puede operar en dos modos:

1. **OpenRouter** (recomendado): Requiere `OPENROUTER_API_KEY`. Usa modelos gratuitos de OpenRouter como Llama, Gemma o DeepSeek.
2. **Fallback local**: Si no hay API key, usa análisis de datos en Pandas + templates de storytelling narrativo.

### Prompts soportados

- "¿Cómo van las ventas?"
- "¿Quién es el mejor colaborador?"
- "¿Cuántas cancelaciones tenemos?"
- "¿Qué categoría vende más?"
- "¿Cómo se comparan las sucursales?"
- "¿Cuál es la tendencia?"
- "¿Qué recomiendas hacer?"

## 🏗️ Arquitectura

```
├── app.py                  # Backend Flask + API + Chatbot
├── all-data.csv            # Datos crudos (citas, ventas, staff)
├── ventas_optimizado.csv   # Datos procesados con features
├── staff_config.json       # Perfiles del staff activo
├── config.json             # Configuración financiera
├── templates/
│   └── index.html          # SPA con navegación por páginas
└── static/
    ├── css/style.css       # Estilo al estilo Tabler
    ├── js/app.js           # Frontend + lógica de charts
    └── logo.svg            # Logo del negocio
```

## 🎨 Design System

Inspirado en [Tabler](https://github.com/tabler/tabler):
- Primary: `#0054a6`
- Background light: `#f1f5f9`
- Cards planas con bordes sutiles
- Tipografía Inter
- Modo oscuro completo

## ⚙️ Configuración

Ajusta desde la UI en **Configuración**:
- Comisión por empleada (%)
- Costos operativos (%)
- Nómina (%)

O edita directamente `config.json`.

## 📦 Requirements

- Python 3.10+
- Flask
- Flask-CORS
- Pandas

Ver `requirements.txt` para versiones exactas.

## 🔒 Seguridad

- Sanitización de input en el chatbot contra prompt injection
- Rate limiting por IP (2 req / 5 min)
- Sin exposición de system prompts
- Variables sensibles en `.env`

## 📝 Notas

- Los CSVs de datos (`all-data.csv`, `ventas_optimizado.csv`) contienen ~69k registros de ejemplo.
- El dashboard está pensado como **demo/sample** para negocios de belleza/spa.
- Para producción, considera usar PostgreSQL en lugar de CSVs.

## 📄 License

MIT
