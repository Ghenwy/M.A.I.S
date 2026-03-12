import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { UserRegistrationService, DatabaseError, type EmailService, type Database } from '../user-registration-service';

// Mock external I/O dependencies only (emailService, db)
// No mocks for internal logic
describe('UserRegistrationService', () => {
  // Mocks for external I/O
  let mockEmailService: EmailService;
  let mockDb: Database;
  let service: UserRegistrationService;

  beforeEach(() => {
    // Arrange: Create fresh mocks before each test
    mockEmailService = {
      send: vi.fn().mockResolvedValue(true),
    };

    mockDb = {
      save: vi.fn().mockResolvedValue('user-123'),
    };

    service = new UserRegistrationService(mockEmailService, mockDb);
  });

  afterEach(() => {
    // Reset all mock call history
    vi.resetAllMocks();
  });

  describe('registerUser - happy path', () => {
    it('should verify emailService.send is called with correct arguments', async () => {
      // Arrange
      const user = { email: 'john@example.com', name: 'John Doe' };

      // Act
      await service.registerUser(user);

      // Assert: verify emailService was called with exact args
      expect(mockEmailService.send).toHaveBeenCalledTimes(1);
      expect(mockEmailService.send).toHaveBeenCalledWith(
        'john@example.com',
        'Welcome!',
        'Hello John Doe, welcome to our service!'
      );
    });

    it('should verify db.save is called exactly once', async () => {
      // Arrange
      const user = { email: 'jane@example.com', name: 'Jane Smith' };

      // Act
      await service.registerUser(user);

      // Assert: verify database save was called exactly once
      expect(mockDb.save).toHaveBeenCalledTimes(1);
    });

    it('should call db.save with correct user data structure', async () => {
      // Arrange
      const user = { email: 'alice@example.com', name: 'Alice Brown' };

      // Act
      await service.registerUser(user);

      // Assert: verify db.save received correct data
      expect(mockDb.save).toHaveBeenCalledWith(
        'users',
        expect.objectContaining({
          email: 'alice@example.com',
          name: 'Alice Brown',
          createdAt: expect.any(String),
        })
      );
    });

    it('should return the user ID from database save', async () => {
      // Arrange
      const user = { email: 'bob@example.com', name: 'Bob Jones' };
      const expectedUserId = 'user-456';
      mockDb.save = vi.fn().mockResolvedValue(expectedUserId);

      // Act
      const result = await service.registerUser(user);

      // Assert
      expect(result).toBe(expectedUserId);
    });

    it('should send email after successful database save', async () => {
      // Arrange
      const user = { email: 'charlie@example.com', name: 'Charlie Davis' };
      const callOrder: string[] = [];

      mockDb.save = vi.fn().mockImplementation(() => {
        callOrder.push('db.save');
        return Promise.resolve('user-789');
      });

      mockEmailService.send = vi.fn().mockImplementation(() => {
        callOrder.push('emailService.send');
        return Promise.resolve(true);
      });

      // Act
      await service.registerUser(user);

      // Assert: verify db.save was called before emailService.send
      expect(callOrder).toEqual(['db.save', 'emailService.send']);
    });
  });

  describe('registerUser - error path: db.save throws DatabaseError', () => {
    it('should propagate DatabaseError when db.save fails', async () => {
      // Arrange
      const user = { email: 'error@example.com', name: 'Error User' };
      const dbError = new DatabaseError('Connection timeout');
      mockDb.save = vi.fn().mockRejectedValue(dbError);

      // Act + Assert: verify error is propagated
      await expect(service.registerUser(user)).rejects.toThrow(DatabaseError);
      await expect(service.registerUser(user)).rejects.toThrow('Connection timeout');
    });

    it('should NOT send email if db.save fails', async () => {
      // Arrange
      const user = { email: 'nomail@example.com', name: 'No Mail User' };
      mockDb.save = vi.fn().mockRejectedValue(new DatabaseError('Database error'));

      // Act + Assert
      await expect(service.registerUser(user)).rejects.toThrow();

      // Verify emailService was never called
      expect(mockEmailService.send).not.toHaveBeenCalled();
    });

    it('should not execute subsequent operations after db.save throws', async () => {
      // Arrange
      const user = { email: 'test@example.com', name: 'Test User' };
      mockDb.save = vi.fn().mockRejectedValue(new Error('DB connection failed'));

      // Act + Assert
      try {
        await service.registerUser(user);
      } catch {
        // Expected
      }

      // Verify no operations after db.save were executed
      expect(mockDb.save).toHaveBeenCalledTimes(1);
      expect(mockEmailService.send).toHaveBeenCalledTimes(0);
    });
  });

  describe('registerUser - error path: email send fails gracefully', () => {
    it('should return user ID even if emailService.send returns false', async () => {
      // Arrange
      const user = { email: 'noemail@example.com', name: 'No Email User' };
      const expectedUserId = 'user-graceful';
      mockDb.save = vi.fn().mockResolvedValue(expectedUserId);
      mockEmailService.send = vi.fn().mockResolvedValue(false);

      // Act
      const result = await service.registerUser(user);

      // Assert: operation succeeds despite email failure
      expect(result).toBe(expectedUserId);
      expect(mockDb.save).toHaveBeenCalledTimes(1);
      expect(mockEmailService.send).toHaveBeenCalledTimes(1);
    });

    it('should still attempt to send email even if it fails', async () => {
      // Arrange
      const user = { email: 'fail@example.com', name: 'Fail User' };
      mockEmailService.send = vi.fn().mockResolvedValue(false);

      // Act
      await service.registerUser(user);

      // Assert: email was still attempted
      expect(mockEmailService.send).toHaveBeenCalledTimes(1);
    });
  });

  describe('registerUser - input validation (internal logic)', () => {
    it('should throw error when email is missing', async () => {
      // Arrange
      const user = { email: '', name: 'No Email' };

      // Act + Assert
      await expect(service.registerUser(user)).rejects.toThrow('Email and name are required');
    });

    it('should throw error when name is missing', async () => {
      // Arrange
      const user = { email: 'test@example.com', name: '' };

      // Act + Assert
      await expect(service.registerUser(user)).rejects.toThrow('Email and name are required');
    });

    it('should NOT call database when input validation fails', async () => {
      // Arrange
      const user = { email: 'test@example.com', name: '' };

      // Act + Assert
      await expect(service.registerUser(user)).rejects.toThrow();

      // Verify mocks were never called
      expect(mockDb.save).not.toHaveBeenCalled();
      expect(mockEmailService.send).not.toHaveBeenCalled();
    });
  });

  describe('registerUser - mock isolation and reset', () => {
    it('should reset mock state between tests', async () => {
      // Arrange
      const user = { email: 'reset@example.com', name: 'Reset Test' };

      // Act - First call
      await service.registerUser(user);
      expect(mockDb.save).toHaveBeenCalledTimes(1);

      // afterEach resets mocks here
    });

    it('should have fresh mock state in new test', async () => {
      // Arrange
      const user = { email: 'fresh@example.com', name: 'Fresh Test' };

      // Act - Second call
      await service.registerUser(user);

      // Assert: call count is 1 in this test (not cumulative from previous test)
      expect(mockDb.save).toHaveBeenCalledTimes(1);
      expect(mockEmailService.send).toHaveBeenCalledTimes(1);
    });
  });

  describe('registerUser - advanced mock scenarios', () => {
    it('should handle multiple consecutive registrations with separate mock calls', async () => {
      // Arrange
      const user1 = { email: 'user1@example.com', name: 'User One' };
      const user2 = { email: 'user2@example.com', name: 'User Two' };
      mockDb.save = vi.fn()
        .mockResolvedValueOnce('user-1')
        .mockResolvedValueOnce('user-2');

      // Act
      const result1 = await service.registerUser(user1);
      const result2 = await service.registerUser(user2);

      // Assert
      expect(result1).toBe('user-1');
      expect(result2).toBe('user-2');
      expect(mockDb.save).toHaveBeenCalledTimes(2);
      expect(mockEmailService.send).toHaveBeenCalledTimes(2);
    });

    it('should verify correct arguments for multiple calls', async () => {
      // Arrange
      const user1 = { email: 'multi1@example.com', name: 'Multi One' };
      const user2 = { email: 'multi2@example.com', name: 'Multi Two' };

      // Act
      await service.registerUser(user1);
      await service.registerUser(user2);

      // Assert: verify each call had correct arguments
      expect(mockEmailService.send).toHaveBeenNthCalledWith(1, 'multi1@example.com', 'Welcome!', expect.stringContaining('Multi One'));
      expect(mockEmailService.send).toHaveBeenNthCalledWith(2, 'multi2@example.com', 'Welcome!', expect.stringContaining('Multi Two'));
    });

    it('should verify mock interactions with call order and argument inspection', async () => {
      // Arrange
      const user = { email: 'order@example.com', name: 'Order Test' };

      // Act
      await service.registerUser(user);

      // Assert: comprehensive mock verification
      const dbSaveCall = vi.mocked(mockDb.save).mock.calls[0];
      const emailSendCall = vi.mocked(mockEmailService.send).mock.calls[0];

      expect(dbSaveCall).toBeDefined();
      expect(emailSendCall).toBeDefined();
      expect(dbSaveCall[0]).toBe('users');
      expect(emailSendCall[0]).toBe('order@example.com');
    });
  });
});
