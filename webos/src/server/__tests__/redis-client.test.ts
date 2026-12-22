/**
 * RedisClientImpl: connection options and shutdown.
 *
 * The redis package is mocked: these tests check what the wrapper asks of it,
 * not the server. Host, port and database were once passed in the wrong place
 * and silently ignored, so every client went to localhost:6379 database 0.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';

const createClient = vi.fn();

vi.mock('redis', () => ({ createClient }));

interface FakeRawClient {
  on: ReturnType<typeof vi.fn>;
  connect: ReturnType<typeof vi.fn>;
  close: ReturnType<typeof vi.fn>;
}

function buildFakeRawClient(): FakeRawClient {
  const fake: FakeRawClient = {
    on: vi.fn(),
    connect: vi.fn().mockResolvedValue(undefined),
    close: vi.fn().mockResolvedValue(undefined)
  };
  fake.on.mockReturnValue(fake);
  return fake;
}

describe('RedisClientImpl', () => {
  beforeEach(() => {
    createClient.mockReset();
  });

  it('should pass host and port inside socket and the database as database', async () => {
    const fake = buildFakeRawClient();
    createClient.mockReturnValue(fake);
    const { RedisClientImpl } = await import('../redis-client.ts');
    const client = new RedisClientImpl({ host: 'cache.internal', port: 6390, db: 2 });

    await client.connect();

    expect(createClient).toHaveBeenCalledTimes(1);
    const options = createClient.mock.calls[0][0];
    expect(options.socket.host).toBe('cache.internal');
    expect(options.socket.port).toBe(6390);
    expect(options.database).toBe(2);
    expect(options.host).toBeUndefined();
    expect(options.port).toBeUndefined();
    expect(options.db).toBeUndefined();
    expect(client.isConnected()).toBe(true);
  });

  it('should send the password only when one is configured', async () => {
    createClient.mockReturnValue(buildFakeRawClient());
    const { RedisClientImpl } = await import('../redis-client.ts');

    await new RedisClientImpl({ password: undefined }).connect();
    await new RedisClientImpl({ password: 'example-password' }).connect();

    expect(createClient.mock.calls[0][0].password).toBeUndefined();
    expect(createClient.mock.calls[1][0].password).toBe('example-password');
  });

  it('should close the connection on disconnect', async () => {
    const fake = buildFakeRawClient();
    createClient.mockReturnValue(fake);
    const { RedisClientImpl } = await import('../redis-client.ts');
    const client = new RedisClientImpl();
    await client.connect();

    await client.disconnect();

    expect(fake.close).toHaveBeenCalledTimes(1);
    expect(client.isConnected()).toBe(false);
  });

  it('should report a failed connection with the cause', async () => {
    const fake = buildFakeRawClient();
    fake.connect.mockRejectedValue(new Error('ECONNREFUSED'));
    createClient.mockReturnValue(fake);
    const { RedisClientImpl } = await import('../redis-client.ts');
    const client = new RedisClientImpl();

    await expect(client.connect()).rejects.toThrow('Failed to connect to Redis: ECONNREFUSED');
    expect(client.isConnected()).toBe(false);
  });
});
