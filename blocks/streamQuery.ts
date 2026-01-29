import { AppBlock, events } from "@slflows/sdk/v1";
import { getPool } from "../utils/pool.ts";

export const streamQuery: AppBlock = {
  name: "Stream Query",
  description:
    "Executes a query and streams results in batches as separate events for large datasets",
  category: "Bulk Operations",

  inputs: {
    default: {
      config: {
        query: {
          name: "SQL Query",
          description:
            "SQL query to execute and stream results, with optional $1, $2, etc. placeholders",
          type: "string",
          required: true,
        },
        parameters: {
          name: "Parameters",
          description: "Array of parameter values for the query",
          type: {
            type: "array",
            items: {},
          },
          required: false,
        },
        batchSize: {
          name: "Batch Size",
          description: "Number of rows per batch event",
          type: "number",
          required: false,
          default: 100,
        },
      },
      async onEvent(input) {
        const {
          query,
          parameters,
          batchSize: configBatchSize,
        } = input.event.inputConfig;
        const batchSize = configBatchSize as number;

        const pool = await getPool(input.app.config);
        const client = await pool.connect();

        try {
          const cursorName = `cursor_${Date.now()}`;

          // Start a transaction and create cursor
          await client.query("BEGIN");
          await client.query(
            `DECLARE ${cursorName} CURSOR FOR ${query}`,
            (parameters as any[]) || [],
          );

          let batchNumber = 0;
          let hasMore = true;

          while (hasMore) {
            const fetchResult = await client.query(
              `FETCH ${batchSize} FROM ${cursorName}`,
            );

            if (fetchResult.rows.length > 0) {
              // Handle BigInt serialization
              const rows = fetchResult.rows.map((row) => {
                const serializedRow: any = {};
                for (const [key, value] of Object.entries(row)) {
                  if (typeof value === "bigint") {
                    serializedRow[key] = value.toString();
                  } else {
                    serializedRow[key] = value;
                  }
                }
                return serializedRow;
              });

              hasMore = fetchResult.rows.length === batchSize;

              await events.emit({
                batchNumber,
                rows,
                rowCount: rows.length,
                hasMore,
              });

              batchNumber++;
            } else {
              hasMore = false;
            }
          }

          // Close cursor and commit transaction
          await client.query(`CLOSE ${cursorName}`);
          await client.query("COMMIT");
        } catch (error) {
          // Rollback transaction on error
          await client.query("ROLLBACK").catch(() => {});
          throw error;
        } finally {
          client.release();
        }
      },
    },
  },

  outputs: {
    default: {
      name: "Batch",
      description: "Emitted for each batch of rows",
      default: true,
      possiblePrimaryParents: ["default"],
      type: {
        type: "object",
        properties: {
          batchNumber: {
            type: "number",
            description: "Sequential batch number starting from 0",
          },
          rows: {
            type: "array",
            description: "Array of rows in this batch",
            items: {
              type: "object",
            },
          },
          rowCount: {
            type: "number",
            description: "Number of rows in this batch",
          },
          hasMore: {
            type: "boolean",
            description: "Whether more batches are expected",
          },
        },
        required: ["batchNumber", "rows", "rowCount", "hasMore"],
      },
    },
  },
};
