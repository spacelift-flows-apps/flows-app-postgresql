# PostgreSQL

## Description

App for interacting with PostgreSQL databases. Supports queries, commands, bulk operations, streaming, schema introspection, and NOTIFY.

## Configuration

The app requires PostgreSQL connection details:

- `host` - PostgreSQL server hostname or IP address (required)
- `port` - Server port (default: 5432)
- `database` - Database name (default: postgres)
- `username` - PostgreSQL username (default: postgres)
- `password` - PostgreSQL password (optional for trust auth)
- `sslMode` - SSL connection mode: `disable`, `allow`, `prefer`, `require`, `verify-ca`, `verify-full` (default: prefer)
- `caCertificate` - PEM-encoded CA certificate for verifying the server certificate, e.g. AWS RDS CA bundle (optional)
- `connectionTimeout` - Connection timeout in seconds (default: 10)
- `statementTimeout` - Statement timeout in seconds (default: 30, optional)

## Blocks

- `executeQuery`
  - Executes SELECT queries and returns results as an array of row objects. Supports `$1`, `$2`, etc. placeholders.

- `executeCommand`
  - Executes INSERT, UPDATE, DELETE, or DDL commands. Returns number of rows affected. For RETURNING clauses, use executeQuery instead.

- `bulkInsert`
  - Inserts multiple rows in a single parameterized INSERT statement.

- `streamQuery`
  - Executes a query and emits result batches in separate events. Useful for larger datasets.

- `sendNotification`
  - Sends a NOTIFY event to a PostgreSQL channel with optional payload (max 8000 bytes).

- `getTableInfo`
  - Retrieves schema information including columns, constraints, and indexes.
