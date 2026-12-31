// Importing the worker module registers the queue processor.
import "./queue/documentProcessing.worker.ts";
import "./queue/chatGeneration.worker.ts";
import http from "node:http";

console.log("Worker started, listening for jobs...");

// Render only calls this a "Web Service" if something is listening on a port.
// This tiny server does no real work — it exists purely so Render sees that port.
const PORT = process.env.PORT || 10000;
http
  .createServer((_req, res) => {
    res.writeHead(200);
    res.end("worker is running");
  })
  .listen(PORT, () => {
    console.log(
      `Listening on port ${PORT} (this keeps Render happy, nothing else)`,
    );
  });
