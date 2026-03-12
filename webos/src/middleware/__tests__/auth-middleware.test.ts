import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import jwt from 'jsonwebtoken';
import express from 'express';
import type { Express, Request, Response } from 'express';
import request from 'supertest';
import { authMiddleware, requireRoles } from '../auth-middleware';
import type { AuthPayload } from '../auth-middleware';

describe('authMiddleware', () => {
  let app: Express;
  const testSecret = 'test-secret-key-must-be-long-enough';

  beforeEach(() => {
    // Set test secret in env
    process.env.JWT_SECRET = testSecret;

    // Create express app for testing
    app = express();
    app.use(express.json());

    // Mount auth middleware on test route
    app.get('/protected', authMiddleware, (req: Request, res: Response) => {
      res.json({ ok: true, user: req.user });
    });

    // Role-based route
    app.delete('/admin/users', authMiddleware, requireRoles('admin'), (_req: Request, res: Response) => {
      res.json({ ok: true, deleted: true });
    });
  });

  afterEach(() => {
    delete process.env.JWT_SECRET;
  });

  describe('valid token', () => {
    it('should decode payload and attach to req.user', async () => {
      const payload: AuthPayload = {
        userId: 'user-123',
        email: 'test@example.com',
        roles: ['user'],
      };

      const token = jwt.sign(payload, testSecret, { expiresIn: '1h' });

      const res = await request(app)
        .get('/protected')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.user).toMatchObject({
        userId: 'user-123',
        email: 'test@example.com',
        roles: ['user'],
      });
    });

    it('should handle Authorization header with mixed case', async () => {
      const payload: AuthPayload = { userId: 'user-456' };
      const token = jwt.sign(payload, testSecret, { expiresIn: '1h' });

      // Test "bearer" (lowercase)
      let res = await request(app)
        .get('/protected')
        .set('Authorization', `bearer ${token}`);
      expect(res.status).toBe(200);

      // Test "BEARER" (uppercase)
      res = await request(app)
        .get('/protected')
        .set('Authorization', `BEARER ${token}`);
      expect(res.status).toBe(200);
    });
  });

  describe('missing token', () => {
    it('should return 401 MISSING_TOKEN when Authorization header absent', async () => {
      const res = await request(app).get('/protected');

      expect(res.status).toBe(401);
      expect(res.body).toEqual({
        ok: false,
        code: 'MISSING_TOKEN',
        timestamp: expect.any(String),
      });
    });

    it('should return 401 INVALID_TOKEN when Bearer scheme missing', async () => {
      const payload: AuthPayload = { userId: 'user-789' };
      const token = jwt.sign(payload, testSecret);

      const res = await request(app)
        .get('/protected')
        .set('Authorization', token); // No "Bearer " prefix

      expect(res.status).toBe(401);
      expect(res.body.code).toBe('INVALID_TOKEN');
    });

    it('should return 401 INVALID_TOKEN when Bearer has extra parts', async () => {
      const payload: AuthPayload = { userId: 'user-999' };
      const token = jwt.sign(payload, testSecret);

      const res = await request(app)
        .get('/protected')
        .set('Authorization', `Bearer ${token} extra`);

      expect(res.status).toBe(401);
      expect(res.body.code).toBe('INVALID_TOKEN');
    });
  });

  describe('invalid/expired token', () => {
    it('should return 401 INVALID_TOKEN for expired token', async () => {
      const payload: AuthPayload = { userId: 'user-exp' };
      const token = jwt.sign(payload, testSecret, { expiresIn: '-1s' });

      const res = await request(app)
        .get('/protected')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(401);
      expect(res.body).toEqual({
        ok: false,
        code: 'INVALID_TOKEN',
        timestamp: expect.any(String),
      });
    });

    it('should return 401 INVALID_TOKEN for invalid signature', async () => {
      const payload: AuthPayload = { userId: 'user-sig' };
      const token = jwt.sign(payload, 'wrong-secret', { expiresIn: '1h' });

      const res = await request(app)
        .get('/protected')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(401);
      expect(res.body.code).toBe('INVALID_TOKEN');
    });

    it('should return 401 INVALID_TOKEN for malformed token', async () => {
      const res = await request(app)
        .get('/protected')
        .set('Authorization', 'Bearer malformed.token');

      expect(res.status).toBe(401);
      expect(res.body.code).toBe('INVALID_TOKEN');
    });

    it('should return 401 INVALID_TOKEN for missing userId in payload', async () => {
      // Token without required userId field
      const payload = { email: 'test@example.com' };
      const token = jwt.sign(payload, testSecret, { expiresIn: '1h' });

      const res = await request(app)
        .get('/protected')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(401);
      expect(res.body.code).toBe('INVALID_TOKEN');
    });
  });

  describe('requireRoles middleware', () => {
    it('should allow user with required role', async () => {
      const payload: AuthPayload = {
        userId: 'admin-1',
        roles: ['admin'],
      };
      const token = jwt.sign(payload, testSecret, { expiresIn: '1h' });

      const res = await request(app)
        .delete('/admin/users')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.deleted).toBe(true);
    });

    it('should deny user without required role', async () => {
      const payload: AuthPayload = {
        userId: 'user-1',
        roles: ['user'],
      };
      const token = jwt.sign(payload, testSecret, { expiresIn: '1h' });

      const res = await request(app)
        .delete('/admin/users')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(403);
      expect(res.body).toEqual({
        ok: false,
        code: 'FORBIDDEN',
        timestamp: expect.any(String),
      });
    });

    it('should deny user without roles array', async () => {
      const payload: AuthPayload = {
        userId: 'user-2',
        // no roles
      };
      const token = jwt.sign(payload, testSecret, { expiresIn: '1h' });

      const res = await request(app)
        .delete('/admin/users')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(403);
    });
  });
});
