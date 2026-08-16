# MiraiMind

## Installation

### DB

```bash
# Start the database
docker-compose up -d
```

### Backend

Create a `backend/.env` file before starting the backend. The project uses the following variable:

```env
GROQ_API_KEY=your_groq_api_key
```

```bash
# Install dependencies
pip install -r backend/requirements.txt
# Run migrations
python backend/manage.py migrate
# Create a superuser
python backend/manage.py createsuperuser
# Start the backend server
python backend/manage.py runserver
```

### Frontend

Create a `frontend/.env.local` file for local development, and set `frontend/.env.production` in your deployment environment for production builds.

```env
NEXT_PUBLIC_API_URL=http://127.0.0.1:8000
```

```bash
cd frontend
# Install dependencies
npm install
# Start the frontend server
npm run dev
```

### VS Code extensions for formatting

If you use VS Code, install the following extensions for formatting and linting support:

- [Prettier](https://marketplace.visualstudio.com/items?itemName=esbenp.prettier-vscode)
- [Ruff](https://marketplace.visualstudio.com/items?itemName=charliermarsh.ruff)

These recommendations are also listed in [.vscode/extensions.json](.vscode/extensions.json).

### Formatting in CI

Formatting is also applied automatically in GitHub Actions for both Python and frontend files.

- Workflow: [.github/workflows/format.yml](.github/workflows/format.yml)
- Python: `python -m ruff format .`
- Frontend: `npm run format`

## OpenAPI

### What is OpenAPI?

OpenAPI is a standard format for describing REST APIs in a machine-readable way.

- It defines API endpoints, request/response formats, authentication, and other contract details in a single schema file.
- In this project, we generate `schema.yml` from the backend and use it as the source of truth for frontend API integration.
- This helps keep backend and frontend in sync and reduces implementation mismatches.

### How to generate API schema

Run the following commands to generate the API schema and update the frontend API client:

Note:
- The frontend API client is not implemented yet.
- When implementing it, we recommend using `openapi-fetch`.

```bash
# Generate the API schema
python backend/manage.py spectacular --file schema.yml
# Generate the frontend API types
cd frontend
npm run generate:api
```
