import { realtimeBus, type RealtimePayload } from "@/src/lib/realtimeBus";

export async function GET(request: Request) {
  const encoder = new TextEncoder();

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      const send = (event: string, data: unknown) => {
        controller.enqueue(
          encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`)
        );
      };

      send("connected", { ok: true, timestamp: new Date().toISOString() });

      const onUpdate = (payload: RealtimePayload) => {
        send("guests:updated", payload);
      };

      realtimeBus.on("guests:updated", onUpdate);

      // Mantiene viva la conexión SSE ante proxies o timeouts de red.
      const heartbeat = setInterval(() => {
        controller.enqueue(encoder.encode(": keepalive\n\n"));
      }, 20000);

      request.signal.addEventListener("abort", () => {
        clearInterval(heartbeat);
        realtimeBus.off("guests:updated", onUpdate);
        try {
          controller.close();
        } catch {
          // El stream ya estaba cerrado.
        }
      });
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
