/**
 * @param {import('express').Response} res
 * @param {unknown} data
 * @param {number} [status]
 */
export function sendJson(res, data, status = 200) {
  res.status(status).json(data);
}

/**
 * @param {import('express').Response} res
 * @param {{ code: string, http_status: number, message: string, details?: unknown }} error
 */
export function sendCapabilityError(res, error) {
  res.status(error.http_status).json({
    ok: false,
    error: {
      code: error.code,
      message: error.message,
      ...(error.details !== undefined ? { details: error.details } : {}),
    },
  });
}
