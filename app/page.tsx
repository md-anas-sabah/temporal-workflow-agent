"use client";

import { useState, useCallback } from "react";

interface WorkflowResult {
  success: boolean;
  result?: {
    taskId: string;
    description: string;
    status: "success" | "partial" | "failed";
    summary: {
      totalSteps: number;
      completedSteps: number;
      failedSteps: number;
      totalExecutionTime: number;
    };
    stepDetails: Array<{
      taskId: string;
      stepIndex: number;
      stepName: string;
      status: "completed" | "failed";
      output: Record<string, unknown>;
      executionTime: number;
      timestamp: string;
    }>;
    finalOutput: Record<string, unknown>;
    completedAt: string;
  };
  error?: string;
}

interface WorkflowState {
  workflowId: string | null;
  isRunning: boolean;
  status: string;
  result: WorkflowResult | null;
}

function Spinner() {
  return (
    <svg className="w-4 h-4 spinner" viewBox="0 0 24 24" fill="none">
      <circle
        cx="12"
        cy="12"
        r="10"
        stroke="currentColor"
        strokeWidth="3"
        strokeOpacity="0.2"
      />
      <path
        d="M12 2a10 10 0 0 1 10 10"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  );
}

export default function Home() {
  const [task, setTask] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [workflow, setWorkflow] = useState<WorkflowState>({
    workflowId: null,
    isRunning: false,
    status: "",
    result: null,
  });

  const poll = useCallback(async (id: string) => {
    try {
      const res = await fetch(`/api/workflow?workflowId=${id}`);
      const data = await res.json();

      if (data.error) {
        setError(data.error);
        setWorkflow((prev) => ({ ...prev, isRunning: false }));
        return;
      }

      setWorkflow({
        workflowId: data.workflowId,
        isRunning: data.isRunning,
        status: data.status,
        result: data.result,
      });

      if (data.isRunning) {
        setTimeout(() => poll(id), 800);
      }
    } catch {
      setError("Connection failed");
      setWorkflow((prev) => ({ ...prev, isRunning: false }));
    }
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!task.trim()) return;

    setLoading(true);
    setError(null);
    setWorkflow({
      workflowId: null,
      isRunning: false,
      status: "",
      result: null,
    });

    try {
      const res = await fetch("/api/workflow", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description: task }),
      });

      const data = await res.json();

      if (data.error) {
        setError(data.error);
        return;
      }

      setWorkflow({
        workflowId: data.workflowId,
        isRunning: true,
        status: "RUNNING",
        result: null,
      });

      poll(data.workflowId);
    } catch {
      setError("Failed to start");
    } finally {
      setLoading(false);
    }
  };

  const clear = () => {
    setTask("");
    setWorkflow({
      workflowId: null,
      isRunning: false,
      status: "",
      result: null,
    });
    setError(null);
  };

  const isDisabled = loading || workflow.isRunning || !task.trim();
  const showResults = workflow.result?.success && workflow.result.result;

  return (
    <main className="min-h-screen flex flex-col items-center justify-center py-20 px-5">
      <div className="wrapper">
        <div className="text-center mb-10">
          <div className="inline-block mb-4">
            <span className="text-[11px] font-medium tracking-widest uppercase text-(--text-muted)">
              Temporal Engine
            </span>
          </div>
          <h1 className="text-[28px] font-semibold tracking-[-0.02em] mb-2">
            Workflow Agent
          </h1>
          <p className="text-[15px] text-(--text-secondary)">
            Orchestrate tasks with intelligent workflows
          </p>
        </div>

        <div className="card p-5 mb-5">
          <form onSubmit={submit}>
            <textarea
              value={task}
              onChange={(e) => setTask(e.target.value)}
              placeholder="Describe your task..."
              className="textarea h-[110px] mb-4"
              disabled={loading || workflow.isRunning}
            />
            <div className="flex gap-2.5 justify-center">
              <button type="submit" disabled={isDisabled} className="btn">
                {(loading || workflow.isRunning) && <Spinner />}
                {workflow.isRunning ? "Executing..." : "Run Workflow"}
              </button>
              {workflow.workflowId && !workflow.isRunning && (
                <button type="button" onClick={clear} className="btn btn-ghost">
                  Reset
                </button>
              )}
            </div>
          </form>
        </div>

        {error && (
          <div className="card p-4 mb-5 border-(--error) fade-in">
            <p className="text-(--error) text-[13px] text-center">{error}</p>
          </div>
        )}

        {workflow.workflowId && (
          <div className="card fade-in">
            <div className="flex items-center justify-between p-5 border-b border-(--border)">
              <span className="text-[15px] font-medium">Execution</span>
              <span
                className={`badge ${
                  workflow.isRunning
                    ? "badge-active"
                    : workflow.status === "COMPLETED"
                      ? "badge-success"
                      : "badge-error"
                }`}
              >
                {workflow.isRunning && (
                  <span className="w-1.5 h-1.5 rounded-full bg-current blink" />
                )}
                {workflow.status}
              </span>
            </div>

            <div className="p-5">
              <div className="text-center mb-5">
                <span className="text-[10px] font-medium tracking-[0.08em] uppercase text-(--text-muted) block mb-1.5">
                  Workflow ID
                </span>
                <code className="mono text-[12px] text-(--text-secondary)">
                  {workflow.workflowId}
                </code>
              </div>

              {workflow.isRunning && (
                <div className="flex items-center justify-center gap-2.5 py-10 text-(--text-secondary)">
                  <Spinner />
                  <span className="text-[13px]">Processing workflow...</span>
                </div>
              )}

              {showResults && (
                <div className="fade-in">
                  <div className="grid grid-cols-3 gap-3 mb-5">
                    <div className="stat-box">
                      <div className="text-[22px] font-semibold mb-0.5">
                        {workflow.result!.result!.summary.completedSteps}
                      </div>
                      <div className="text-[11px] text-(--text-muted) uppercase tracking-wide">
                        Steps
                      </div>
                    </div>
                    <div className="stat-box">
                      <div className="text-[22px] font-semibold mb-0.5">
                        {workflow.result!.result!.summary.totalExecutionTime}
                        <span className="text-[13px] font-normal text-(--text-muted)">
                          ms
                        </span>
                      </div>
                      <div className="text-[11px] text-(--text-muted) uppercase tracking-wide">
                        Duration
                      </div>
                    </div>
                    <div className="stat-box">
                      <div className="text-[22px] font-semibold mb-0.5 capitalize text-(--success)">
                        {workflow.result!.result!.status}
                      </div>
                      <div className="text-[11px] text-(--text-muted) uppercase tracking-wide">
                        Result
                      </div>
                    </div>
                  </div>

                  <div className="mb-5">
                    <div className="text-[12px] font-medium text-(--text-secondary) mb-3">
                      Executed Steps
                    </div>
                    <div className="space-y-2">
                      {workflow.result!.result!.stepDetails.map((step) => (
                        <div key={step.stepIndex} className="step-card">
                          <div className="flex items-center justify-between mb-2">
                            <div className="flex items-center gap-2.5">
                              <span className="w-5 h-5 rounded-md bg-(--bg-elevated border border-(--border) text-[10px] font-medium flex items-center justify-center text-(--text-muted)">
                                {step.stepIndex + 1}
                              </span>
                              <span className="text-[13px] font-medium">
                                {step.stepName}
                              </span>
                            </div>
                            <span className="text-[11px] text-(--text-muted) mono">
                              {step.executionTime}ms
                            </span>
                          </div>
                          <pre className="code-block mono">
                            {JSON.stringify(step.output, null, 2)}
                          </pre>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="text-[12px] font-medium text-(--text-secondary) mb-3">
                      Final Output
                    </div>
                    <pre className="code-block mono">
                      {JSON.stringify(
                        workflow.result!.result!.finalOutput,
                        null,
                        2,
                      )}
                    </pre>
                  </div>
                </div>
              )}

              {workflow.result && !workflow.result.success && (
                <div className="p-4 rounded-lg bg-[rgba(239,68,68,0.06)] border border-[rgba(239,68,68,0.15)]">
                  <p className="text-(--error) text-[13px] text-center">
                    {workflow.result.error}
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        <footer className="text-center mt-12">
          <p className="text-[11px] text-(--text-muted)">
            Temporal · Next.js · TypeScript
          </p>
        </footer>
      </div>
    </main>
  );
}
