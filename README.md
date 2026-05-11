# Project Management Tool Frontend

React + Vite frontend for the Spring Boot REST API at `http://localhost:8080/api`.

## Setup

Use `npm.cmd` on Windows PowerShell if `npm` is blocked by the local execution policy.

```powershell
npm.cmd install
npm.cmd run dev
```

The Vite dev server starts at:

```text
http://localhost:5173
```

## Useful Commands

```powershell
npm.cmd run dev
npm.cmd run build
npm.cmd run lint
npm.cmd run preview
```

## API Configuration

The default API base URL is:

```text
http://localhost:8080/api
```

Override it with an environment file if needed:

```text
VITE_API_BASE_URL=http://localhost:8080/api
```
