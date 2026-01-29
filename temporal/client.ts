import { Client, Connection } from "@temporalio/client";
import { taskWorkflow } from "./workflows";
import type { WorkflowInput, WorkflowOutput } from "./workflows";

export const TASK_QUEUE = "workflow-agent-queue";

let clientInstance: Client | null = null;

export async function getTemporalClient(): Promise<Client> {
  if (clientInstance) {
    return clientInstance;
  }

  const connection = await Connection.connect({
    address: process.env.TEMPORAL_ADDRESS || "localhost:7233",
  });

  clientInstance = new Client({
    connection,
    namespace: process.env.TEMPORAL_NAMESPACE || "default",
  });

  return clientInstance;
}

export async function startWorkflow(input: WorkflowInput): Promise<string> {
  const client = await getTemporalClient();

  const handle = await client.workflow.start(taskWorkflow, {
    taskQueue: TASK_QUEUE,
    workflowId: `task-${input.taskId}`,
    args: [input],
  });

  return handle.workflowId;
}

export async function getWorkflowResult(
  workflowId: string,
): Promise<WorkflowOutput> {
  const client = await getTemporalClient();
  const handle = client.workflow.getHandle(workflowId);
  return await handle.result();
}

export async function getWorkflowStatus(workflowId: string): Promise<{
  status: string;
  isRunning: boolean;
}> {
  const client = await getTemporalClient();
  const handle = client.workflow.getHandle(workflowId);

  try {
    const description = await handle.describe();
    const status = description.status.name;
    const isRunning = status === "RUNNING";

    return { status, isRunning };
  } catch (error) {
    return { status: "UNKNOWN", isRunning: false };
  }
}
