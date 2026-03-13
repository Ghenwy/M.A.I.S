/**
 * VULNERABLE CODE EXAMPLE — DO NOT USE IN PRODUCTION
 *
 * This file demonstrates SQL injection vulnerability (AP-BACK-001).
 * See users-fixed.js for the correct implementation.
 *
 * Violations:
 * - AP-BACK-001: String concatenation in SQL (CRITICAL)
 * - AP-BACK-002: No timeout on external calls (if db.query is async)
 * - AP-BACK-004: Missing error handling structure
 * - AP-BACK-006: No input validation
 */

import { Router } from 'express';

const router = Router();

// VULNERABLE: SQL injection vector
router.get('/users', async (req, res) => {
  const id = req.query.id;
  const query = 'SELECT * FROM users WHERE id = ' + id; // CRITICAL: String concat
  const result = await db.query(query); // No timeout set
  res.json(result); // No error handling
});

export { router as usersRouter };
