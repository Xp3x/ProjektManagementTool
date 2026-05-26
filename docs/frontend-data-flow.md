# Datenfluss im Frontend

Dieses Dokument beschreibt, wie Daten im Frontend verarbeitet werden: von der Eingabe in der UI ueber lokalen React-State und Service-Layer bis zur Backend-API und wieder zurueck.

## Ueberblick

```mermaid
flowchart LR
  User[Benutzer] --> UI[React Pages und MUI-Komponenten]
  UI --> Route[React Router]
  Route --> Guard[ProtectedRoute / RoleBasedRoute]
  Guard --> Auth[AuthContext]
  Auth <--> Storage[(localStorage: pmt_current_user)]

  UI --> State[Lokaler Page-State]
  State --> Validation[Formularvalidierung]
  Validation --> Services[Service-Layer]
  Services --> Mapping[Request DTO Mapping]
  Mapping --> ApiClient[Axios apiClient]
  ApiClient --> Backend[(Backend API)]

  Backend --> ApiClient
  ApiClient --> ErrorMapping[Fehlernormalisierung]
  ApiClient --> Services
  Services --> State
  ErrorMapping --> State
  State --> UI
```

## Authentifizierung und Routing

```mermaid
sequenceDiagram
  actor User as Benutzer
  participant Login as LoginPage
  participant Auth as AuthContext
  participant AuthService as authService
  participant Api as apiClient
  participant Backend as Backend API
  participant Storage as localStorage
  participant Router as ProtectedRoute / RoleBasedRoute

  User->>Login: Benutzername und Passwort eingeben
  Login->>Auth: login(credentials)
  Auth->>AuthService: login(credentials)
  AuthService->>Api: POST /auth/login
  Api->>Backend: Login-Anfrage
  Backend-->>Api: User-Daten inkl. Rolle
  Api-->>AuthService: data
  AuthService-->>Auth: loggedInUser
  Auth->>Storage: User als JSON speichern
  Auth->>Auth: user-State setzen
  Router->>Auth: isAuthenticated und user.role lesen
  Router-->>User: Route anzeigen oder umleiten / Zugriff verweigern
```

Der zentrale Auth-State liegt in `AuthContext`. Beim Start wird der User aus `localStorage` gelesen. `ProtectedRoute` prueft nur, ob ein User vorhanden ist. `RoleBasedRoute` prueft zusaetzlich die Rolle gegen die erlaubten Rollen der Route.

## CRUD-Datenfluss

```mermaid
sequenceDiagram
  actor User as Benutzer
  participant Page as Page / ResourceCrudPage
  participant State as React useState
  participant Service as Domain Service
  participant Crud as createCrudService
  participant Api as apiClient
  participant Backend as Backend API

  Page->>Service: getAll()
  Service->>Crud: getAll()
  Crud->>Api: GET endpoint
  Api->>Backend: HTTP Request
  Backend-->>Api: JSON Response
  Api-->>Crud: data
  Crud-->>Service: data
  Service-->>Page: rows
  Page->>State: setRows(rows)
  State-->>Page: Tabelle rendern

  User->>Page: Formular oeffnen und Daten eingeben
  Page->>State: form-State aktualisieren
  User->>Page: Speichern
  Page->>Page: Pflichtfelder validieren
  Page->>Service: create(form) oder update(id, form)
  Service->>Service: toRequestDto(form)
  Service->>Api: POST / PUT mit Request DTO
  Api->>Backend: HTTP Request
  Backend-->>Api: gespeicherter Datensatz
  Api-->>Service: data
  Service-->>Page: saved
  Page->>State: rows aktualisieren
  State-->>Page: UI zeigt neuen Stand
```

Die meisten Verwaltungsseiten folgen diesem Muster:

| Bereich | UI-State | Service | Endpoint | DTO-Umwandlung |
| --- | --- | --- | --- | --- |
| Kunden | `ResourceCrudPage` | `customersService` | `/customers` | `name.trim()` |
| Projektleiter | `ResourceCrudPage` | `projectLeadsService` | `/projectleads` | `name.trim()` |
| Mitarbeitende | `ResourceCrudPage` | `employeesService` | `/employees` | `name.trim()`, `projectId` als Zahl oder `null` |
| Projekte | `ProjectsPage` | `projectsService` | `/projects` | `name.trim()`, `customerId`, `projectleadId` als Zahlen |
| Aufgaben | `TasksPage` | `tasksService` | `/tasks` | `name`, `description`, `employeeId`, `projectId`, `status` |
| User Accounts | `UserAccountsPage` | `userAccountsService` | `/user-accounts` | `username.trim()`, `role`, `enabled`, bei Create auch `password` |

## Projekt- und Aufgabenfluss

```mermaid
flowchart TD
  ProjectsPage[ProjectsPage] --> LoadProjects[loadData]
  LoadProjects --> GetProjects[getProjects]
  LoadProjects --> GetCustomers[customersService.getAll]
  LoadProjects --> GetLeads[projectLeadsService.getAll]
  LoadProjects --> GetEmployees[employeesService.getAll]

  GetProjects --> ProjectState[projects-State]
  GetCustomers --> CustomerState[customers-State]
  GetLeads --> LeadState[projectleads-State]
  GetEmployees --> EmployeeState[employees-State]

  ProjectState --> Filters[active / archived / all Filter]
  Filters --> ProjectTable[Projekt-Tabelle]
  ProjectTable --> ProjectActions[Create / Update / Delete / Archive / Restore / Assign Employees]
  ProjectActions --> ProjectsService[projectsService]
  ProjectsService --> ApiClient[apiClient]

  TasksPage[TasksPage] --> LoadTasks[loadData]
  LoadTasks --> TasksService[tasksService.getAll]
  LoadTasks --> Employees[employeesService.getAll]
  LoadTasks --> Projects[getProjects]

  TasksService --> TaskState[tasks-State]
  Employees --> TaskOptions[Mitarbeiter-Auswahl]
  Projects --> ActiveProjectOptions[Nur aktive Projekte fuer neue Aufgaben]
  TaskState --> TaskTable[Aufgaben-Tabelle]
  TaskTable --> TaskActions[Create / Update / Delete / Quick Status]
  TaskActions --> TaskServiceCalls[tasksService / updateTaskStatus]
  TaskServiceCalls --> ApiClient
```

Projekte laden mehrere Datenquellen parallel, weil Kunden, Projektleiter und Mitarbeitende als Auswahl- oder Anzeigedaten gebraucht werden. Aufgaben laden ebenfalls Aufgaben, Mitarbeitende und Projekte parallel. Fuer neue Aufgaben werden archivierte Projekte ausgefiltert; beim Bearbeiten bleibt ein bereits archiviertes Projekt sichtbar, falls die Aufgabe schon daran haengt.

## Fehlerfluss

```mermaid
flowchart LR
  BackendError[Backend Fehlerantwort] --> ApiClient[apiClient Response Interceptor]
  ApiClient --> ValidationErrors{Validierungsstruktur vorhanden?}
  ValidationErrors -->|Ja| Collect[collectValidationMessages]
  ValidationErrors -->|Nein| Fallback[data.message / data.error / error.message]
  Collect --> ErrorObject[Error mit message, status, details]
  Fallback --> ErrorObject
  ErrorObject --> PageCatch[catch err in Page]
  PageCatch --> ErrorState[setError err.message]
  ErrorState --> Alert[MUI Alert in der UI]
```

Der `apiClient` macht aus Backend-Fehlern ein einheitliches `Error`-Objekt. Die Pages muessen dadurch nur `err.message` anzeigen und koennen Validierungsfehler mehrzeilig in einem Alert ausgeben.

## Wichtige Prinzipien

- Serverdaten werden nicht global gespeichert, sondern pro Page lokal mit `useState`.
- Authentifizierungsdaten sind global im `AuthContext` und persistent in `localStorage`.
- API-Zugriffe liegen im `services`-Ordner, nicht direkt in den Komponenten.
- Request-Daten werden vor dem Senden bereinigt: Strings werden getrimmt, IDs werden in Zahlen umgewandelt, leere IDs werden zu `null`.
- Nach manchen Mutationen wird der lokale State direkt aktualisiert, bei komplexeren Abhaengigkeiten wird `loadData()` erneut ausgefuehrt.
- Rollenbasierte Sichtbarkeit wird im Frontend ueber Router-Guards geregelt; die Backend-Autorisierung muss diese Regeln trotzdem serverseitig erzwingen.
