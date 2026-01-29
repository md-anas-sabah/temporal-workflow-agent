export interface StepInput {
  taskId: string;
  stepIndex: number;
  stepName: string;
  context?: Record<string, unknown>;
}

export interface StepResult {
  taskId: string;
  stepIndex: number;
  stepName: string;
  status: "completed" | "failed";
  output: Record<string, unknown>;
  executionTime: number;
  timestamp: string;
}

export async function executeStep(input: StepInput): Promise<StepResult> {
  const startTime = Date.now();

  await simulateStepExecution(input.stepName);

  const executionTime = Date.now() - startTime;

  const output = generateStepOutput(input.stepName, input.context);

  return {
    taskId: input.taskId,
    stepIndex: input.stepIndex,
    stepName: input.stepName,
    status: "completed",
    output,
    executionTime,
    timestamp: new Date().toISOString(),
  };
}

async function simulateStepExecution(stepName: string): Promise<void> {
  const baseTime = 300;
  const variableTime = Math.random() * 700;
  const totalTime = baseTime + variableTime;

  return new Promise((resolve) => setTimeout(resolve, totalTime));
}

function generateStepOutput(
  stepName: string,
  context?: Record<string, unknown>,
): Record<string, unknown> {
  const stepLower = stepName.toLowerCase();

  if (stepLower.includes("analyze")) {
    return {
      analysisComplete: true,
      findings: ["Pattern A detected", "Optimization available"],
      confidence: 0.87,
    };
  }

  if (stepLower.includes("process")) {
    return {
      processed: true,
      recordsHandled: Math.floor(Math.random() * 1000) + 100,
      transformations: ["normalize", "validate", "enrich"],
    };
  }

  if (stepLower.includes("validate")) {
    return {
      valid: true,
      checksRun: 5,
      warnings: [],
    };
  }

  if (stepLower.includes("transform")) {
    return {
      transformed: true,
      format: "structured",
      schema: "v2",
    };
  }

  if (stepLower.includes("generate")) {
    return {
      generated: true,
      outputType: "document",
      size: Math.floor(Math.random() * 5000) + 500,
    };
  }

  if (stepLower.includes("fetch")) {
    return {
      fetched: true,
      source: "external-api",
      latency: Math.floor(Math.random() * 200) + 50,
    };
  }

  if (stepLower.includes("compute")) {
    return {
      computed: true,
      result: Math.random() * 1000,
      precision: "high",
    };
  }

  return {
    completed: true,
    message: `Step "${stepName}" executed successfully`,
    context: context || {},
  };
}
