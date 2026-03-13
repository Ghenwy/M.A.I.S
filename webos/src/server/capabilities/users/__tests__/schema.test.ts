import { describe, it, expect } from 'vitest';
import { CreateUserSchema } from '../schema';

describe('CreateUserSchema', () => {
  it('should validate correct input', () => {
    const valid = {
      name: 'John Doe',
      email: 'john@example.com',
      age: 30,
    };

    const result = CreateUserSchema.safeParse(valid);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.name).toBe('John Doe');
      expect(result.data.email).toBe('john@example.com');
      expect(result.data.age).toBe(30);
    }
  });

  it('should reject missing name', () => {
    const invalid = {
      email: 'john@example.com',
      age: 30,
    };

    const result = CreateUserSchema.safeParse(invalid);
    expect(result.success).toBe(false);
  });

  it('should reject missing email', () => {
    const invalid = {
      name: 'John Doe',
      age: 30,
    };

    const result = CreateUserSchema.safeParse(invalid);
    expect(result.success).toBe(false);
  });

  it('should reject missing age', () => {
    const invalid = {
      name: 'John Doe',
      email: 'john@example.com',
    };

    const result = CreateUserSchema.safeParse(invalid);
    expect(result.success).toBe(false);
  });

  it('should reject invalid email format', () => {
    const invalid = {
      name: 'John Doe',
      email: 'not-an-email',
      age: 30,
    };

    const result = CreateUserSchema.safeParse(invalid);
    expect(result.success).toBe(false);
  });

  it('should reject age below 18', () => {
    const invalid = {
      name: 'Young Person',
      email: 'young@example.com',
      age: 17,
    };

    const result = CreateUserSchema.safeParse(invalid);
    expect(result.success).toBe(false);
  });

  it('should reject non-integer age', () => {
    const invalid = {
      name: 'Float Person',
      email: 'float@example.com',
      age: 25.5,
    };

    const result = CreateUserSchema.safeParse(invalid);
    expect(result.success).toBe(false);
  });

  it('should accept exactly age 18', () => {
    const valid = {
      name: 'Eighteen Person',
      email: 'eighteen@example.com',
      age: 18,
    };

    const result = CreateUserSchema.safeParse(valid);
    expect(result.success).toBe(true);
  });

  it('should reject name exceeding 255 characters', () => {
    const invalid = {
      name: 'a'.repeat(256),
      email: 'test@example.com',
      age: 25,
    };

    const result = CreateUserSchema.safeParse(invalid);
    expect(result.success).toBe(false);
  });

  it('should reject email exceeding 255 characters', () => {
    const invalid = {
      name: 'Test User',
      email: 'a'.repeat(250) + '@example.com',
      age: 25,
    };

    const result = CreateUserSchema.safeParse(invalid);
    expect(result.success).toBe(false);
  });

  it('should accept exactly 255 character name', () => {
    const valid = {
      name: 'a'.repeat(255),
      email: 'test@example.com',
      age: 25,
    };

    const result = CreateUserSchema.safeParse(valid);
    expect(result.success).toBe(true);
  });

  it('should reject empty name string', () => {
    const invalid = {
      name: '',
      email: 'test@example.com',
      age: 25,
    };

    const result = CreateUserSchema.safeParse(invalid);
    expect(result.success).toBe(false);
  });

  it('should reject extra fields but strip them', () => {
    const input = {
      name: 'John Doe',
      email: 'john@example.com',
      age: 30,
      extra_field: 'should be stripped',
    };

    const result = CreateUserSchema.safeParse(input);
    expect(result.success).toBe(true);
    if (result.success) {
      expect('extra_field' in result.data).toBe(false);
    }
  });

  it('should handle email with subdomain', () => {
    const valid = {
      name: 'John Doe',
      email: 'john@mail.example.co.uk',
      age: 30,
    };

    const result = CreateUserSchema.safeParse(valid);
    expect(result.success).toBe(true);
  });
});
