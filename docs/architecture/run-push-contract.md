# Normalized Run-Push Contract

`POST /v1/runs` accepts normalized agent runs from sources that cannot emit OTLP traces. It is the second ingestion path defined in Decision 0002; OTLP remains the standard path.

## Authentication and source binding

- Requires `Authorization: Bearer <AO_INGEST_TOKEN>`, the same token as `POST /v1/traces`.
- Workspace, project, and data source are bound server-side from configuration (`AO_WORKSPACE_ID`, `AO_PROJECT_ID`, `AO_DATA_SOURCE_ID`). Tenant IDs in the payload are ignored.
- Body limit is `AO_MAX_BODY_BYTES` (default 5 MiB).

## Request

```json
{
  "runs": [
    {
      "runId": "run-123",
      "agentName": "planner",
      "provider": "openai",
      "model": "model-name",
      "inputTokens": 120,
      "outputTokens": 32,
      "statusCode": "0",
      "statusMessage": "ok",
      "traceId": "optional-correlation-id",
      "startTimeUnixNano": "1700000000000000000",
      "endTimeUnixNano": "1700000000040000000"
    }
  ]
}
```

| Field | Required | Notes |
| --- | --- | --- |
| `runId` | yes | Non-empty, up to 256 characters. Unique per data source; re-sending updates the run. |
| `startTimeUnixNano`, `endTimeUnixNano` | yes | Decimal string or safe integer, Unix nanoseconds. |
| `agentName`, `provider`, `model`, `statusMessage` | no | Up to 512 characters; stored as null when absent. Provider is reported as-is (no model-name inference). |
| `inputTokens`, `outputTokens` | no | Non-negative safe integer or decimal string; otherwise null. |
| `statusCode` | no | Number or string, stored as text. |
| `traceId` | no | Non-empty, up to 256 characters, for correlation with OTLP traces. |

Missing or invalid optional fields are stored as `null`. Missing or invalid `runId` or timestamps reject that run; they are never inferred.

## Response

- `200 {"acceptedRuns": N}` when every run is stored.
- `200 {"partialSuccess": {"rejectedRuns": N, "errorMessage": "..."}}` when some runs were invalid. Valid runs in the same request are stored.
- `400 {"error": "invalid_payload", "message": "..."}` when the body is not an object or `runs` is not an array.
- `401 {"error": "unauthorized"}` for a missing or wrong token.

## Idempotency and conflicts

Pushed runs are stored in the `runs` table with `source = "push"` and `run_id = runId`. A partial unique index on `(workspace_id, project_id, data_source_id, run_id) WHERE source = 'push'` makes repeats update the run instead of duplicating it. OTLP-derived runs (`source = "span"`, `run_id = span_id`) are not affected.

Pushed runs have `span_id`, `parent_span_id`, and `operation_name` set to null. Prompts, responses, tool inputs, and tool outputs are not accepted. Pushed runs are subject to the same `AO_RETENTION_DAYS` and `AO_MAX_SPANS` limits as other run rows.
