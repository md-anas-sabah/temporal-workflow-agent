import {
  proxyActivities,
  ActivityFailure,
  ApplicationFailure,
} from "@temporalio/workflow";
import type {
  TaskInput,
  ParsedTask,
  StepResult,
  AggregatedResult,
} from "../activities";

const activities = proxyActivities<{
  parseTask: (input: TaskInput) => Promise<ParsedTask>;
  executeStep: (input: {
    taskId: string;
    stepIndex: number;
    stepName: string;
    context?: Record<string, unknown>;
  }) => Promise<StepResult>;
  aggregateResults: (input: {
    taskId: string;
    description: string;
    stepResults: StepResult[];
  }) => Promise<AggregatedResult>;
}>({
  startToCloseTimeout: "30 seconds",
  retry: {
    initialInterval: "1 second",
    backoffCoefficient: 2,
    maximumAttempts: 3,
    maximumInterval: "30 seconds",
    nonRetryableErrorTypes: ["InvalidTaskError", "AuthenticationError"],
  },
});

export interface WorkflowInput {
  taskId: string;
  description: string;
  parameters?: Record<string, unknown>;
}

export interface WorkflowOutput {
  success: boolean;
  result?: AggregatedResult;
  error?: string;
}

export async function taskWorkflow(
  input: WorkflowInput,
): Promise<WorkflowOutput> {
  try {
    const parsedTask = await activities.parseTask({
      taskId: input.taskId,
      description: input.description,
      parameters: input.parameters,
    });

    const stepResults: StepResult[] = [];
    let previousOutput: Record<string, unknown> = {};

    for (let i = 0; i < parsedTask.steps.length; i++) {
      const stepResult = await activities.executeStep({
        taskId: input.taskId,
        stepIndex: i,
        stepName: parsedTask.steps[i],
        context: previousOutput,
      });

      stepResults.push(stepResult);
      previousOutput = stepResult.output;
    }

    const aggregatedResult = await activities.aggregateResults({
      taskId: input.taskId,
      description: input.description,
      stepResults,
    });

    return {
      success: true,
      result: aggregatedResult,
    };
  } catch (error) {
    if (error instanceof ActivityFailure) {
      return {
        success: false,
        error: `Activity failed: ${error.cause?.message || error.message}`,
      };
    }

    if (error instanceof ApplicationFailure) {
      return {
        success: false,
        error: `Application error: ${error.message}`,
      };
    }

    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error occurred",
    };
  }
}
