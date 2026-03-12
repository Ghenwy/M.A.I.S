// user-registration-service.ts
// Scoped module demonstrating mocks for external I/O (emailService.send, db.save)

export class DatabaseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DatabaseError';
  }
}

export interface EmailService {
  send(to: string, subject: string, body: string): Promise<boolean>;
}

export interface Database {
  save(collection: string, data: Record<string, unknown>): Promise<string>;
}

export interface User {
  id?: string;
  email: string;
  name: string;
}

export class UserRegistrationService {
  constructor(
    private emailService: EmailService,
    private db: Database
  ) {}

  async registerUser(user: User): Promise<string> {
    // Arrange: validate input (internal logic)
    if (!user.email || !user.name) {
      throw new Error('Email and name are required');
    }

    // Act: save to database
    const userId = await this.db.save('users', {
      email: user.email,
      name: user.name,
      createdAt: new Date().toISOString(),
    });

    // Send welcome email
    const emailSent = await this.emailService.send(
      user.email,
      'Welcome!',
      `Hello ${user.name}, welcome to our service!`
    );

    if (!emailSent) {
      // Handle gracefully: log but don't fail
      console.warn(`Failed to send welcome email to ${user.email}`);
    }

    return userId;
  }
}
