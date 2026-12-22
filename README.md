<p align="center">
  <a href="https://soul23.mx">
    <picture>
      <source
        media="(prefers-color-scheme: dark)"
        srcset="https://raw.githubusercontent.com/marcogll/mg_data_storage/refs/heads/main/soul23/logo/soul23_logo_wh.png">
      <source
        media="(prefers-color-scheme: light)"
        srcset="https://raw.githubusercontent.com/marcogll/mg_data_storage/refs/heads/main/soul23/logo/soul23_logo_blk.png">
      <img
        src="https://raw.githubusercontent.com/marcogll/mg_data_storage/refs/heads/main/soul23/logo/soul23_logo_blk.png"
        width="110"
        alt="Soul:23">
    </picture>
  </a>
</p>

<h1 align="center">Beauty & Spa — Business Dashboard</h1>


[![License: MITNC-1.0](https://img.shields.io/badge/License-MITNC--1.0-red.svg)](https://github.com/the-shop/mitnc/blob/main/LICENSE)

<p align="center">
  Dashboard de gestión para clínicas de estética, spas y centros de belleza con análisis de ventas, staff y chatbot IA.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Python-3a3a3a?style=flat-square&logo=python&logoColor=white">
  <img src="https://img.shields.io/badge/Flask-3a3a3a?style=flat-square&logo=flask&logoColor=white">
  <img src="https://img.shields.io/badge/Chart.js-3a3a3a?style=flat-square&logo=chartdotjs&logoColor=white">
  <img src="https://img.shields.io/badge/Docker-3a3a3a?style=flat-square&logo=docker&logoColor=white">
</p>

---

## Description

Dashboard de gestión para clínicas de estética, spas y centros de belleza: KPIs en tiempo real (ventas, citas, ticket promedio, ocupación, rebooking), staff management con rendimiento y comisiones, comparativa multi-sucursal con ROI por ubicación, gráficos interactivos con Chart.js (tema claro/oscuro) y chatbot IA con OpenRouter (modelos free) + fallback narrativo local con protección contra prompt injection y rate limiting.

PWA ready y listo para deploy con Docker Compose.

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
