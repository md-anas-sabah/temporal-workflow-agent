import { StepResult } from "./executeStep";

export interface AggregationInput {
  taskId: string;
  description: string;
  stepResults: StepResult[];
}

export interface AggregatedResult {
  taskId: string;
  description: string;
  status: "success" | "partial" | "failed";
  summary: {
    totalSteps: number;
    completedSteps: number;
    failedSteps: number;
    totalExecutionTime: number;
  };
  stepDetails: StepResult[];
  finalOutput: Record<string, unknown>;
  completedAt: string;
}

export async function aggregateResults(
  input: AggregationInput,
): Promise<AggregatedResult> {
  await simulateProcessing(300);

  const completedSteps = input.stepResults.filter(
    (r) => r.status === "completed",
  ).length;
  const failedSteps = input.stepResults.filter(
    (r) => r.status === "failed",
  ).length;
  const totalExecutionTime = input.stepResults.reduce(
    (sum, r) => sum + r.executionTime,
    0,
  );

  const status = determineOverallStatus(
    completedSteps,
    failedSteps,
    input.stepResults.length,
  );
  const finalOutput = combineOutputs(input.stepResults);

  return {
    taskId: input.taskId,
    description: input.description,
    status,
    summary: {
      totalSteps: input.stepResults.length,
      completedSteps,
      failedSteps,
      totalExecutionTime,
    },
    stepDetails: input.stepResults,
    finalOutput,
    completedAt: new Date().toISOString(),
  };
}

function determineOverallStatus(
  completed: number,
  failed: number,
  total: number,
): "success" | "partial" | "failed" {
  if (failed === total) return "failed";
  if (completed === total) return "success";
  return "partial";
}

function combineOutputs(stepResults: StepResult[]): Record<string, unknown> {
  const combined: Record<string, unknown> = {};

  for (const result of stepResults) {
    if (result.status === "completed") {
      combined[`step_${result.stepIndex}`] = {
        name: result.stepName,
        output: result.output,
      };
    }
  }

  combined.metadata = {
    processedAt: new Date().toISOString(),
    version: "1.0.0",
  };

  return combined;
}

async function simulateProcessing(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
