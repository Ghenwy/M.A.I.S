/**
 * @param {string} code
 * @param {number} httpStatus
 * @param {string} message
 * @param {unknown} [details]
 */
export function capabilityError(code, httpStatus, message, details) {
  return {
    code,
    http_status: httpStatus,
    message,
    ...(details !== undefined ? { details } : {}),
  };
}
