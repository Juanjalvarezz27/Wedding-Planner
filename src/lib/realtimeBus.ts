import { EventEmitter } from "node:events";

const globalForBus = globalThis as unknown as {
  weddingRealtimeBus: EventEmitter | undefined;
};

// Bus en memoria para notificar cambios en tiempo real vía SSE.
export const realtimeBus =
  globalForBus.weddingRealtimeBus ?? new EventEmitter();

realtimeBus.setMaxListeners(200);

if (process.env.NODE_ENV !== "production") {
  globalForBus.weddingRealtimeBus = realtimeBus;
}

export interface RealtimePayload {
  type: "sync";
  updatedAt: string;
}

export function broadcastGuestUpdate(): void {
  const payload: RealtimePayload = {
    type: "sync",
    updatedAt: new Date().toISOString(),
  };
  realtimeBus.emit("guests:updated", payload);
}
