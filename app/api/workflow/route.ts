import { NextRequest, NextResponse } from "next/server";
import { v4 as uuidv4 } from "uuid";
import {
  startWorkflow,
  getWorkflowStatus,
  getWorkflowResult,
} from "@/temporal";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { description, parameters } = body;

    if (!description || typeof description !== "string") {
      return NextResponse.json(
        { error: "Description is required" },
        { status: 400 },
      );
    }

    const taskId = uuidv4();

    const workflowId = await startWorkflow({
      taskId,
      description,
      parameters: parameters || {},
    });

    return NextResponse.json({
      success: true,
      taskId,
      workflowId,
      message: "Workflow started successfully",
    });
  } catch (error) {
    console.error("Failed to start workflow:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Failed to start workflow",
      },
      { status: 500 },
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const workflowId = searchParams.get("workflowId");

    if (!workflowId) {
      return NextResponse.json(
        { error: "workflowId is required" },
        { status: 400 },
      );
    }

    const statusInfo = await getWorkflowStatus(workflowId);

    if (!statusInfo.isRunning) {
      try {
        const result = await getWorkflowResult(workflowId);
        return NextResponse.json({
          workflowId,
          status: statusInfo.status,
          isRunning: false,
          result,
        });
      } catch {
        return NextResponse.json({
          workflowId,
          status: statusInfo.status,
          isRunning: false,
          result: null,
        });
      }
    }

    return NextResponse.json({
      workflowId,
      status: statusInfo.status,
      isRunning: true,
      result: null,
    });
  } catch (error) {
    console.error("Failed to get workflow status:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Failed to get workflow status",
      },
      { status: 500 },
    );
  }
}
