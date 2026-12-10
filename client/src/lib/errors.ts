export class ApiError extends Error {
  status?: number;
  code?: string;
  details?: unknown;

  constructor(message: string, options?: { status?: number; code?: string; details?: unknown }) {
    super(message);
    this.name = "ApiError";
    this.status = options?.status;
    this.code = options?.code;
    this.details = options?.details;
  }
}

export function getErrorMessage(err: unknown, fallback = "Something went wrong"): string {
  if (err instanceof ApiError || err instanceof Error) {
    return err.message || fallback;
  }
  if (typeof err === "string" && err.trim()) return err;
  return fallback;
}

export function getValidationIssues(err: unknown): string[] {
  if (!(err instanceof ApiError) || !err.details || typeof err.details !== "object") {
    return [];
  }

  const details = err.details as {
    fieldErrors?: Record<string, string[] | undefined>;
    formErrors?: string[];
    issues?: string[];
  };

  const fromFields = Object.values(details.fieldErrors || {})
    .flat()
    .filter((v): v is string => Boolean(v));

  return [...(details.formErrors || []), ...fromFields, ...(details.issues || [])];
}
