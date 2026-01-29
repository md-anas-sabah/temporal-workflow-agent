export interface TaskInput {
  taskId: string;
  description: string;
  parameters?: Record<string, unknown>;
}

export interface ParsedTask {
  taskId: string;
  description: string;
  steps: string[];
  priority: "low" | "medium" | "high";
  estimatedDuration: number;
}

export async function parseTask(input: TaskInput): Promise<ParsedTask> {
  await simulateProcessing(500);

  const description = input.description.toLowerCase();
  const steps = extractSteps(description);
  const priority = determinePriority(description);
  const estimatedDuration = steps.length * 1000;

  return {
    taskId: input.taskId,
    description: input.description,
    steps,
    priority,
    estimatedDuration,
  };
}

function extractSteps(description: string): string[] {
  const keywords = [
    "analyze",
    "process",
    "validate",
    "transform",
    "generate",
    "compile",
    "fetch",
    "compute",
  ];
  const foundSteps: string[] = [];

  for (const keyword of keywords) {
    if (description.includes(keyword)) {
      foundSteps.push(
        `${keyword.charAt(0).toUpperCase() + keyword.slice(1)} data`,
      );
    }
  }

  if (foundSteps.length === 0) {
    foundSteps.push("Initialize task", "Process input", "Generate output");
  }

  return foundSteps;
}

function determinePriority(description: string): "low" | "medium" | "high" {
  if (description.includes("urgent") || description.includes("critical")) {
    return "high";
  }
  if (description.includes("important") || description.includes("priority")) {
    return "medium";
  }
  return "low";
}

async function simulateProcessing(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
