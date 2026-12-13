import type { Instrumentation } from "next";

export const onRequestError: Instrumentation.onRequestError = async (error, request, context) => {
  const { captureException } = await import("@/lib/monitoring");
  await captureException(error, {
    scope: "server",
    path: request.path,
    method: request.method,
    route: context.routePath,
    router: context.routerKind,
  });
};
