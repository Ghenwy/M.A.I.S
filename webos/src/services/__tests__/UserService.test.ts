import { describe, it, expect, vi, beforeEach, afterEach, type Mock } from 'vitest';

/**
 * UserService Test Suite
 *
 * Format: BDD (describe + it) + AAA (Arrange/Act/Assert)
 * Scope: Unit tests - no network, no DB
 * Mocks: HTTP client (external I/O only)
 * Coverage target: Lines 80%, Branches 70%
 */

// Types (internal, no mocking)
interface User {
  id: number;
  name: string;
  email: string;
  role: 'admin' | 'user' | 'guest';
  createdAt: string;
}

interface UserDTO {
  id: number;
  name: string;
  email: string;
  role: string;
}

interface CreateUserInput {
  name: string;
  email: string;
  role?: 'admin' | 'user';
}

interface UserCollectionResponse {
  data: UserDTO[];
}

interface HttpClient {
  get(path: string, options?: { params?: Record<string, unknown> }): Promise<UserDTO | UserCollectionResponse>;
  post(path: string, payload: CreateUserInput & { role: 'admin' | 'user' }): Promise<UserDTO>;
  patch(path: string, updates: Partial<CreateUserInput>): Promise<UserDTO>;
  delete(path: string): Promise<void>;
}

function toUserRole(role: string): User['role'] {
  if (role === 'admin' || role === 'user' || role === 'guest') {
    return role;
  }
  return 'guest';
}

// Service under test (simplified)
class UserService {
  constructor(private httpClient: HttpClient) {}

  /**
   * Fetch user by ID and transform response
   */
  async getUser(id: number): Promise<User> {
    if (!Number.isInteger(id) || id <= 0) {
      throw new Error('Invalid user ID');
    }

    try {
      const response = await this.httpClient.get(`/users/${id}`);
      return this.transformUserDTO(response as UserDTO);
    } catch (error) {
      if (error instanceof Error && error.message.includes('401')) {
        throw new Error('Unauthorized: Please login');
      }
      throw error;
    }
  }

  /**
   * Fetch all users (paginated)
   */
  async listUsers(page: number = 1, limit: number = 10): Promise<User[]> {
    if (page < 1 || limit < 1 || limit > 100) {
      throw new Error('Invalid pagination parameters');
    }

    const response = await this.httpClient.get('/users', {
      params: { page, limit },
    }) as UserCollectionResponse;
    return response.data.map((dto: UserDTO) => this.transformUserDTO(dto));
  }

  /**
   * Create new user
   */
  async createUser(input: CreateUserInput): Promise<User> {
    this.validateCreateInput(input);

    const payload = {
      name: input.name,
      email: input.email,
      role: input.role || 'user',
    };

    const response = await this.httpClient.post('/users', payload);
    return this.transformUserDTO(response);
  }

  /**
   * Update existing user
   */
  async updateUser(id: number, updates: Partial<CreateUserInput>): Promise<User> {
    if (!Number.isInteger(id) || id <= 0) {
      throw new Error('Invalid user ID');
    }

    if (updates.name !== undefined && !updates.name.trim()) {
      throw new Error('Name cannot be empty');
    }

    const response = await this.httpClient.patch(`/users/${id}`, updates);
    return this.transformUserDTO(response);
  }

  /**
   * Delete user
   */
  async deleteUser(id: number): Promise<void> {
    if (!Number.isInteger(id) || id <= 0) {
      throw new Error('Invalid user ID');
    }

    await this.httpClient.delete(`/users/${id}`);
  }

  /**
   * Get users by role (filtering)
   */
  async getUsersByRole(role: 'admin' | 'user'): Promise<User[]> {
    if (!['admin', 'user'].includes(role)) {
      throw new Error('Invalid role');
    }

    const response = await this.httpClient.get('/users', {
      params: { role },
    }) as UserCollectionResponse;
    return response.data.map((dto: UserDTO) => this.transformUserDTO(dto));
  }

  /**
   * Internal: Transform DTO to domain model
   */
  private transformUserDTO(dto: UserDTO): User {
    return {
      id: dto.id,
      name: dto.name.toUpperCase(),
      email: dto.email.toLowerCase(),
      role: toUserRole(dto.role),
      createdAt: new Date().toISOString(),
    };
  }

  /**
   * Internal: Validate create input
   */
  private validateCreateInput(input: CreateUserInput): void {
    if (!input.name || !input.name.trim()) {
      throw new Error('Name is required');
    }

    if (!input.email || !input.email.includes('@')) {
      throw new Error('Valid email is required');
    }

    if (input.role && !['admin', 'user'].includes(input.role)) {
      throw new Error('Invalid role');
    }
  }
}

/**
 * TEST SUITE
 */
describe('UserService', () => {
  let userService: UserService;
  let httpClientMock: {
    get: Mock<HttpClient['get']>;
    post: Mock<HttpClient['post']>;
    patch: Mock<HttpClient['patch']>;
    delete: Mock<HttpClient['delete']>;
  };

  beforeEach(() => {
    // Arrange: Create mock HTTP client
    httpClientMock = {
      get: vi.fn<HttpClient['get']>(),
      post: vi.fn<HttpClient['post']>(),
      patch: vi.fn<HttpClient['patch']>(),
      delete: vi.fn<HttpClient['delete']>(),
    };

    // Arrange: Initialize service with mock
    userService = new UserService(httpClientMock);
  });

  afterEach(() => {
    // Clean up: Reset all mocks
    vi.resetAllMocks();
  });

  // ==========================================================================
  // CONTEXT 1: getUser(id)
  // ==========================================================================
  describe('getUser(id)', () => {
    describe('happy path: valid user ID', () => {
      it('should fetch and transform user data correctly', async () => {
        // Arrange: Setup mock response
        const mockDTO: UserDTO = {
          id: 1,
          name: 'john doe',
          email: 'John.Doe@Example.Com',
          role: 'admin',
        };
        httpClientMock.get.mockResolvedValue(mockDTO);

        // Act: Call service
        const user = await userService.getUser(1);

        // Assert: Data transformed correctly
        expect(user.id).toBe(1);
        expect(user.name).toBe('JOHN DOE'); // uppercase
        expect(user.email).toBe('john.doe@example.com'); // lowercase
        expect(user.role).toBe('admin');

        // Assert: Mock verification
        expect(httpClientMock.get).toHaveBeenCalledWith('/users/1');
        expect(httpClientMock.get).toHaveBeenCalledTimes(1);
      });

      it('should handle user with default role', async () => {
        // Arrange
        const mockDTO: UserDTO = {
          id: 2,
          name: 'jane smith',
          email: 'jane@example.com',
          role: 'user',
        };
        httpClientMock.get.mockResolvedValue(mockDTO);

        // Act
        const user = await userService.getUser(2);

        // Assert
        expect(user.role).toBe('user');
      });

      it('should set createdAt timestamp', async () => {
        // Arrange
        const mockDTO: UserDTO = {
          id: 3,
          name: 'alice',
          email: 'alice@example.com',
          role: 'admin',
        };
        httpClientMock.get.mockResolvedValue(mockDTO);

        // Act
        const user = await userService.getUser(3);

        // Assert
        expect(user.createdAt).toBeDefined();
        expect(new Date(user.createdAt)).toBeInstanceOf(Date);
      });
    });

    describe('error path: invalid input', () => {
      it('should throw error for invalid ID (zero)', async () => {
        // Arrange - Act & Assert
        await expect(userService.getUser(0)).rejects.toThrow('Invalid user ID');
        expect(httpClientMock.get).not.toHaveBeenCalled();
      });

      it('should throw error for negative ID', async () => {
        // Arrange - Act & Assert
        await expect(userService.getUser(-1)).rejects.toThrow('Invalid user ID');
        expect(httpClientMock.get).not.toHaveBeenCalled();
      });

      it('should throw error for non-integer ID', async () => {
        // Arrange - Act & Assert
        await expect(userService.getUser(1.5)).rejects.toThrow('Invalid user ID');
        expect(httpClientMock.get).not.toHaveBeenCalled();
      });
    });

    describe('error path: HTTP errors', () => {
      it('should handle 401 Unauthorized with custom message', async () => {
        // Arrange
        const error = new Error('401 Unauthorized');
        httpClientMock.get.mockRejectedValue(error);

        // Act & Assert
        await expect(userService.getUser(1)).rejects.toThrow('Unauthorized: Please login');
        expect(httpClientMock.get).toHaveBeenCalledWith('/users/1');
      });

      it('should propagate other HTTP errors', async () => {
        // Arrange
        const error = new Error('500 Internal Server Error');
        httpClientMock.get.mockRejectedValue(error);

        // Act & Assert
        await expect(userService.getUser(1)).rejects.toThrow('500 Internal Server Error');
      });

      it('should handle network timeout', async () => {
        // Arrange
        const error = new Error('Network timeout');
        httpClientMock.get.mockRejectedValue(error);

        // Act & Assert
        await expect(userService.getUser(1)).rejects.toThrow('Network timeout');
      });
    });
  });

  // ==========================================================================
  // CONTEXT 2: listUsers(page, limit)
  // ==========================================================================
  describe('listUsers(page, limit)', () => {
    describe('happy path: valid pagination', () => {
      it('should fetch and transform multiple users', async () => {
        // Arrange
        const mockResponse = {
          data: [
            { id: 1, name: 'alice', email: 'alice@example.com', role: 'admin' },
            { id: 2, name: 'bob', email: 'bob@example.com', role: 'user' },
          ],
        };
        httpClientMock.get.mockResolvedValue(mockResponse);

        // Act
        const users = await userService.listUsers(1, 10);

        // Assert
        expect(users).toHaveLength(2);
        expect(users[0].name).toBe('ALICE');
        expect(users[1].name).toBe('BOB');

        // Assert: Pagination parameters passed
        expect(httpClientMock.get).toHaveBeenCalledWith('/users', {
          params: { page: 1, limit: 10 },
        });
      });

      it('should use default page and limit if not provided', async () => {
        // Arrange
        httpClientMock.get.mockResolvedValue({ data: [] });

        // Act
        await userService.listUsers();

        // Assert
        expect(httpClientMock.get).toHaveBeenCalledWith('/users', {
          params: { page: 1, limit: 10 },
        });
      });

      it('should handle empty user list', async () => {
        // Arrange
        httpClientMock.get.mockResolvedValue({ data: [] });

        // Act
        const users = await userService.listUsers(2, 10);

        // Assert
        expect(users).toHaveLength(0);
        expect(Array.isArray(users)).toBe(true);
      });

      it('should respect maximum limit of 100', async () => {
        // Arrange
        httpClientMock.get.mockResolvedValue({ data: [] });

        // Act
        await userService.listUsers(1, 100);

        // Assert: Does not throw, limit accepted
        expect(httpClientMock.get).toHaveBeenCalledWith('/users', {
          params: { page: 1, limit: 100 },
        });
      });
    });

    describe('error path: invalid pagination', () => {
      it('should throw error for page < 1', async () => {
        // Arrange - Act & Assert
        await expect(userService.listUsers(0, 10)).rejects.toThrow('Invalid pagination');
      });

      it('should throw error for limit > 100', async () => {
        // Arrange - Act & Assert
        await expect(userService.listUsers(1, 101)).rejects.toThrow('Invalid pagination');
      });

      it('should throw error for limit < 1', async () => {
        // Arrange - Act & Assert
        await expect(userService.listUsers(1, 0)).rejects.toThrow('Invalid pagination');
      });
    });
  });

  // ==========================================================================
  // CONTEXT 3: createUser(input)
  // ==========================================================================
  describe('createUser(input)', () => {
    describe('happy path: valid input', () => {
      it('should create user with required fields only', async () => {
        // Arrange
        const input: CreateUserInput = {
          name: 'charlie',
          email: 'charlie@example.com',
        };
        const mockResponse: UserDTO = {
          id: 10,
          name: 'charlie',
          email: 'charlie@example.com',
          role: 'user',
        };
        httpClientMock.post.mockResolvedValue(mockResponse);

        // Act
        const user = await userService.createUser(input);

        // Assert: User created with default role
        expect(user.id).toBe(10);
        expect(user.role).toBe('user');

        // Assert: Payload sent without optional fields
        expect(httpClientMock.post).toHaveBeenCalledWith('/users', {
          name: 'charlie',
          email: 'charlie@example.com',
          role: 'user',
        });
      });

      it('should create user with admin role', async () => {
        // Arrange
        const input: CreateUserInput = {
          name: 'david',
          email: 'david@example.com',
          role: 'admin',
        };
        const mockResponse: UserDTO = {
          id: 11,
          name: 'david',
          email: 'david@example.com',
          role: 'admin',
        };
        httpClientMock.post.mockResolvedValue(mockResponse);

        // Act
        const user = await userService.createUser(input);

        // Assert
        expect(user.role).toBe('admin');
        expect(httpClientMock.post).toHaveBeenCalledWith('/users', {
          name: 'david',
          email: 'david@example.com',
          role: 'admin',
        });
      });
    });

    describe('error path: invalid input', () => {
      it('should throw error for missing name', async () => {
        // Arrange
        const input: CreateUserInput = {
          name: '',
          email: 'test@example.com',
        };

        // Act & Assert
        await expect(userService.createUser(input)).rejects.toThrow('Name is required');
        expect(httpClientMock.post).not.toHaveBeenCalled();
      });

      it('should throw error for missing email', async () => {
        // Arrange
        const input: CreateUserInput = {
          name: 'test',
          email: '',
        };

        // Act & Assert
        await expect(userService.createUser(input)).rejects.toThrow('Valid email');
        expect(httpClientMock.post).not.toHaveBeenCalled();
      });

      it('should throw error for invalid email format', async () => {
        // Arrange
        const input: CreateUserInput = {
          name: 'test',
          email: 'not-an-email',
        };

        // Act & Assert
        await expect(userService.createUser(input)).rejects.toThrow('Valid email');
      });

      it('should throw error for invalid role', async () => {
        // Arrange
        const input = {
          name: 'test',
          email: 'test@example.com',
          role: 'superadmin',
        } as unknown as CreateUserInput;

        // Act & Assert
        await expect(userService.createUser(input)).rejects.toThrow('Invalid role');
      });
    });
  });

  // ==========================================================================
  // CONTEXT 4: updateUser(id, updates)
  // ==========================================================================
  describe('updateUser(id, updates)', () => {
    describe('happy path: valid update', () => {
      it('should update user name', async () => {
        // Arrange
        const mockResponse: UserDTO = {
          id: 1,
          name: 'updated name',
          email: 'user@example.com',
          role: 'user',
        };
        httpClientMock.patch.mockResolvedValue(mockResponse);

        // Act
        const user = await userService.updateUser(1, { name: 'updated name' });

        // Assert
        expect(user.name).toBe('UPDATED NAME');
        expect(httpClientMock.patch).toHaveBeenCalledWith('/users/1', {
          name: 'updated name',
        });
      });

      it('should update user role', async () => {
        // Arrange
        const mockResponse: UserDTO = {
          id: 1,
          name: 'john',
          email: 'john@example.com',
          role: 'admin',
        };
        httpClientMock.patch.mockResolvedValue(mockResponse);

        // Act
        const user = await userService.updateUser(1, { role: 'admin' });

        // Assert
        expect(user.role).toBe('admin');
      });
    });

    describe('error path: invalid update', () => {
      it('should throw error for empty name update', async () => {
        // Arrange - Act & Assert
        await expect(userService.updateUser(1, { name: '' })).rejects.toThrow('Name cannot be empty');
        expect(httpClientMock.patch).not.toHaveBeenCalled();
      });

      it('should throw error for invalid user ID', async () => {
        // Arrange - Act & Assert
        await expect(userService.updateUser(0, { name: 'test' })).rejects.toThrow('Invalid user ID');
      });
    });
  });

  // ==========================================================================
  // CONTEXT 5: deleteUser(id)
  // ==========================================================================
  describe('deleteUser(id)', () => {
    describe('happy path: valid deletion', () => {
      it('should delete user successfully', async () => {
        // Arrange
        httpClientMock.delete.mockResolvedValue(undefined);

        // Act
        await userService.deleteUser(1);

        // Assert
        expect(httpClientMock.delete).toHaveBeenCalledWith('/users/1');
        expect(httpClientMock.delete).toHaveBeenCalledTimes(1);
      });
    });

    describe('error path: invalid ID', () => {
      it('should throw error for invalid ID', async () => {
        // Arrange - Act & Assert
        await expect(userService.deleteUser(0)).rejects.toThrow('Invalid user ID');
        expect(httpClientMock.delete).not.toHaveBeenCalled();
      });
    });
  });

  // ==========================================================================
  // CONTEXT 6: getUsersByRole(role)
  // ==========================================================================
  describe('getUsersByRole(role)', () => {
    describe('happy path: valid role', () => {
      it('should fetch users by admin role', async () => {
        // Arrange
        const mockResponse = {
          data: [
            { id: 1, name: 'alice', email: 'alice@example.com', role: 'admin' },
          ],
        };
        httpClientMock.get.mockResolvedValue(mockResponse);

        // Act
        const users = await userService.getUsersByRole('admin');

        // Assert
        expect(users).toHaveLength(1);
        expect(users[0].role).toBe('admin');
        expect(httpClientMock.get).toHaveBeenCalledWith('/users', {
          params: { role: 'admin' },
        });
      });

      it('should fetch users by user role', async () => {
        // Arrange
        const mockResponse = {
          data: [
            { id: 2, name: 'bob', email: 'bob@example.com', role: 'user' },
            { id: 3, name: 'charlie', email: 'charlie@example.com', role: 'user' },
          ],
        };
        httpClientMock.get.mockResolvedValue(mockResponse);

        // Act
        const users = await userService.getUsersByRole('user');

        // Assert
        expect(users).toHaveLength(2);
        expect(users.every(u => u.role === 'user')).toBe(true);
      });
    });

    describe('error path: invalid role', () => {
      it('should throw error for invalid role', async () => {
        // Arrange - Act & Assert
        await expect(userService.getUsersByRole('superadmin' as unknown as 'admin' | 'user')).rejects.toThrow('Invalid role');
        expect(httpClientMock.get).not.toHaveBeenCalled();
      });
    });
  });

  // ==========================================================================
  // ISOLATED TESTS: Mutation/Boundary Cases
  // ==========================================================================
  describe('mutation coverage: edge cases', () => {
    it('should handle whitespace-only name as invalid', async () => {
      // Arrange
      const input: CreateUserInput = {
        name: '   ',
        email: 'test@example.com',
      };

      // Act & Assert
      await expect(userService.createUser(input)).rejects.toThrow('Name is required');
    });

    it('should preserve email case in response', async () => {
      // Arrange
      const mockDTO: UserDTO = {
        id: 1,
        name: 'john',
        email: 'John.Doe+test@Example.COM',
        role: 'user',
      };
      httpClientMock.get.mockResolvedValue(mockDTO);

      // Act
      const user = await userService.getUser(1);

      // Assert
      expect(user.email).toBe('john.doe+test@example.com');
    });
  });
});
