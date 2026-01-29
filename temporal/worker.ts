import { Worker, NativeConnection } from "@temporalio/worker";
import * as activities from "./activities";

const TASK_QUEUE = "workflow-agent-queue";

async function run() {
  const connection = await NativeConnection.connect({
    address: process.env.TEMPORAL_ADDRESS || "localhost:7233",
  });

  const worker = await Worker.create({
    connection,
    namespace: process.env.TEMPORAL_NAMESPACE || "default",
    taskQueue: TASK_QUEUE,
    workflowsPath: require.resolve("./workflows"),
    activities,
  });

  console.log("Worker started successfully");
  console.log(`Task Queue: ${TASK_QUEUE}`);
  console.log(`Namespace: ${process.env.TEMPORAL_NAMESPACE || "default"}`);

  await worker.run();
}

run().catch((err) => {
  console.error("Worker failed to start:", err);
  process.exit(1);
});
