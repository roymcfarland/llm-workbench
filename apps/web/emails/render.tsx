import { Suspense, type ReactNode } from "react";

const DOCTYPE =
  '<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Transitional//EN" "http://www.w3.org/TR/xhtml1/DTD/xhtml1-transitional.dtd">';

// Preserve @react-email/render's Suspense markers and XHTML doctype, replacing
// React's own doctype. Image preload links are not stripped; revisit this if
// an email gains an <img>.
export async function renderEmail(node: ReactNode): Promise<string> {
  const { renderToReadableStream } = await import("react-dom/server");
  let failure: { error: unknown } | undefined;
  const stream = await renderToReadableStream(<Suspense>{node}</Suspense>, {
    progressiveChunkSize: Number.POSITIVE_INFINITY,
    onError(error) {
      failure ??= { error };
    },
  });
  await stream.allReady;
  const html = await new Response(stream).text();
  if (failure) throw failure.error;
  return DOCTYPE + html.replace(/^<!DOCTYPE html>/, "");
}
