export interface CapabilityError {
  code: string;
  http_status: number;
  message: string;
  details?: unknown;
}

export function capabilityError(
  code: string,
  httpStatus: number,
  message: string,
  details?: unknown
): CapabilityError {
  return {
    code,
    http_status: httpStatus,
    message,
    details,
  };
}
