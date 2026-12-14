export class RequestBodyError extends Error {
  readonly status: number;
  constructor(status: number) {
    super("Invalid request body");
    this.status = status;
  }
}

// Bound the actual stream, not just the optional Content-Length header.
export async function readLimitedBody(request: Request, maxBytes: number): Promise<string> {
  const length = request.headers.get("content-length");
  if (length !== null && (!/^\d+$/.test(length) || Number(length) > maxBytes)) {
    throw new RequestBodyError(413);
  }
  if (!request.body) throw new RequestBodyError(400);
  const reader = request.body.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });
  let text = "";
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxBytes) {
        await reader.cancel().catch(() => {});
        throw new RequestBodyError(413);
      }
      text += decoder.decode(value, { stream: true });
    }
    return text + decoder.decode();
  } catch (err) {
    if (err instanceof RequestBodyError) throw err;
    await reader.cancel().catch(() => {});
    throw new RequestBodyError(400);
  } finally {
    reader.releaseLock();
  }
}

export async function readLimitedJson(request: Request, maxBytes = 8192): Promise<unknown> {
  if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") {
    throw new RequestBodyError(415);
  }
  const text = await readLimitedBody(request, maxBytes);
  try { return JSON.parse(text); }
  catch { throw new RequestBodyError(400); }
}
