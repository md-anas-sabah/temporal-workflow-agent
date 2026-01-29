# Workflow Agent (Temporal-Backed)

A minimal but production-minded workflow agent system using Temporal for orchestration and Next.js for the frontend.

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                         Frontend (Next.js)                       │
│  ┌──────────────┐    ┌──────────────┐    ┌──────────────┐       │
│  │  Task Form   │───▶│  API Route   │───▶│ Status View  │       │
│  └──────────────┘    └──────────────┘    └──────────────┘       │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                      Temporal Client                             │
│         (Starts workflows, queries status & results)             │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                      Temporal Server                             │
│              (Workflow history, task queues)                     │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                        Worker Process                            │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │                    taskWorkflow                           │   │
│  │  ┌───────────┐   ┌─────────────┐   ┌──────────────────┐  │   │
│  │  │ parseTask │──▶│ executeStep │──▶│ aggregateResults │  │   │
│  │  │ (Activity)│   │  (Activity) │   │   (Activity)     │  │   │
│  │  └───────────┘   └─────────────┘   └──────────────────┘  │   │
│  └──────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────┘
```

## Project Structure

```
workflow-agent/
├── app/                          # Next.js App Router
│   ├── api/workflow/route.ts     # API endpoints for workflow operations
│   ├── globals.css               # Global styles
│   ├── layout.tsx                # Root layout
│   └── page.tsx                  # Main UI component
├── temporal/
│   ├── activities/               # Temporal Activities (Tools)
│   │   ├── parseTask.ts          # Parses and analyzes task input
│   │   ├── executeStep.ts        # Executes individual workflow steps
│   │   ├── aggregateResults.ts   # Combines results from all steps
│   │   └── index.ts              # Activity exports
│   ├── workflows/
│   │   ├── taskWorkflow.ts       # Main workflow orchestration
│   │   └── index.ts              # Workflow exports
│   ├── client.ts                 # Temporal client utilities
│   ├── worker.ts                 # Worker process setup
│   └── index.ts                  # Package exports
├── tsconfig.json                 # TypeScript config for Next.js
├── tsconfig.worker.json          # TypeScript config for worker
├── package.json
└── README.md
```

## Workflow vs Activities Design

### Why This Structure?

**Workflow (`taskWorkflow`):**

- Acts as the coordinator/orchestrator
- Contains only deterministic code
- Maintains execution state across failures
- Handles the high-level logic of task processing

**Activities (Individual Tools):**

1. **`parseTask`** - Parses the incoming task description
   - Extracts steps from natural language
   - Determines task priority
   - Estimates execution duration
   - Isolated because: parsing logic may change, could call external NLP services

2. **`executeStep`** - Executes individual steps
   - Runs one step at a time
   - Generates step-specific outputs
   - Independently retryable: if step 3 fails, we don't re-run steps 1 and 2
   - Isolated because: each step is a distinct unit of work

3. **`aggregateResults`** - Combines all results
   - Merges outputs from all completed steps
   - Determines overall task status
   - Isolated because: aggregation logic is separate from execution

### Determinism Considerations

Workflow code is deterministic:

- No random values in workflow (only in activities)
- No direct time access in workflow
- No I/O operations in workflow
- All external calls go through activities

Activities are side-effectful:

- Use `Date.now()` and `Math.random()`
- Could call external APIs
- Handle all I/O operations

## Failure and Retry Handling

### Retry Configuration

```typescript
{
  startToCloseTimeout: "30 seconds",
  retry: {
    initialInterval: "1 second",
    backoffCoefficient: 2,
    maximumAttempts: 3,
    maximumInterval: "30 seconds",
    nonRetryableErrorTypes: ["InvalidTaskError", "AuthenticationError"],
  },
}
```

### Failure Scenarios

1. **Transient Failures**: Automatically retried with exponential backoff
2. **Activity Timeouts**: Retried up to 3 times before workflow fails
3. **Non-Retryable Errors**: Immediately fail without retry (auth errors, invalid input)
4. **Worker Crashes**: Temporal replays workflow from history when worker recovers

### Error Propagation

- Activities catch and wrap errors with context
- Workflow catches activity failures and returns structured error responses
- Frontend displays user-friendly error messages

## Setup Instructions

### Prerequisites

- Node.js 18+
- Docker (for Temporal server)
- npm or yarn

### 1. Start Temporal Server

```bash
# Option A: Using Temporal CLI (recommended for development)
brew install temporal
temporal server start-dev

# Option B: Using Docker
docker run -d --name temporal \
  -p 7233:7233 \
  -p 8233:8233 \
  temporalio/auto-setup:latest
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Start the Worker

```bash
npm run dev:worker
```

### 4. Start the Frontend

```bash
npm run dev
```

### 5. Open the Application

Visit `http://localhost:3000`

### Run Both Together

```bash
npm run dev:all
```

## Usage

1. Enter a task description in the text area
2. Click "Execute Task" to start the workflow
3. Watch the real-time status updates
4. View step-by-step execution details when complete

### Example Tasks

- "Analyze and process the incoming data, validate results"
- "Fetch data from external source, transform and generate report"
- "Validate user input, compute statistics, and compile output"

## Production Considerations

### What Would Change for Production

1. **Persistent Storage**
   - Use Temporal Cloud or self-hosted Temporal cluster
   - Configure persistent storage for workflow histories

2. **Authentication**
   - Add mTLS for Temporal connections
   - Implement API authentication for frontend routes

3. **Observability**
   - Add structured logging with correlation IDs
   - Integrate with tracing (OpenTelemetry)
   - Set up Temporal metrics export to Prometheus/Grafana

4. **Error Handling**
   - Implement dead letter queues for failed workflows
   - Add alerting for repeated failures
   - Build admin UI for manual intervention

5. **Scaling**
   - Run multiple worker replicas
   - Configure worker concurrency limits
   - Implement task queue routing for different workload types

6. **Real Tool Integration**
   - Replace mock activities with actual API calls
   - Add circuit breakers for external dependencies
   - Implement rate limiting

7. **Testing**
   - Add workflow unit tests using Temporal testing framework
   - Integration tests with test server
   - Load testing for worker capacity planning

## MCP Tool Integration

This architecture could integrate with Model Context Protocol (MCP) tools by:

1. **Tool Registry**: Store MCP tool definitions and map them to activities
2. **Dynamic Activity Creation**: Generate activity wrappers for MCP tools at runtime
3. **Tool Selection**: Use an LLM to select appropriate MCP tools based on task
4. **Result Mapping**: Transform MCP tool outputs to match workflow expectations

## Extension Points

1. **Add New Activities**: Create new files in `temporal/activities/` and register in worker
2. **Complex Workflows**: Compose workflows using child workflows for nested execution
3. **Signals & Queries**: Add real-time input and status queries to running workflows
4. **Saga Pattern**: Implement compensating activities for rollback scenarios
5. **Cron Workflows**: Schedule recurring task executions

## License

MIT
