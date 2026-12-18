# REST API with Express, Prisma & Clean Architecture

Assignment project: a REST API with **at least 3 resources**, implementing **GET, POST, and PUT** endpoints using **Prisma ORM** and a clean layered architecture.

> Repository link: https://github.com/iscode34/RESTAPI-with-Prisma

## Planned resources

| Resource | Endpoints |
| --- | --- |
| Books | `GET /api/books`, `GET /api/books/:id`, `POST /api/books`, `PUT /api/books/:id` |
| Authors | `GET /api/authors`, `GET /api/authors/:id`, `POST /api/authors`, `PUT /api/authors/:id` |
| Categories | `GET /api/categories`, `GET /api/categories/:id`, `POST /api/categories`, `PUT /api/categories/:id` |

## Architecture

```
routes -> controllers -> services -> repositories -> Prisma -> SQLite
```

- **Routes** define REST endpoints.
- **Controllers** handle HTTP request/response only.
- **Services** hold business rules and validation.
- **Repositories** isolate Prisma/database access.
- **Prisma** manages the SQLite database schema and queries.

Full implementation, database setup, and API examples will be added below.
