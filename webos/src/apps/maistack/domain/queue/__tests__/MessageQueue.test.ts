import { describe, it, expect } from 'vitest';
import {
  MAX_QUEUE_SIZE,
  canEnqueue,
  enqueue,
  dequeue,
  peek,
  clearQueue,
} from '../MessageQueue';

describe('MessageQueue', () => {
  describe('canEnqueue', () => {
    it('should return true for non-empty text below MAX_SIZE', () => {
      // Arrange
      const queue: readonly string[] = [];
      const text = 'Hello World';

      // Act
      const result = canEnqueue(queue, text);

      // Assert
      expect(result).toBe(true);
    });

    it('should return false for empty string', () => {
      // Arrange
      const queue: readonly string[] = [];
      const text = '';

      // Act
      const result = canEnqueue(queue, text);

      // Assert
      expect(result).toBe(false);
    });

    it('should return false for whitespace-only text', () => {
      // Arrange
      const queue: readonly string[] = [];
      const text = '   \t\n  ';

      // Act
      const result = canEnqueue(queue, text);

      // Assert
      expect(result).toBe(false);
    });

    it('should return false when queue is at MAX_QUEUE_SIZE (10 items)', () => {
      // Arrange
      const queue = Array.from({ length: MAX_QUEUE_SIZE }, (_, i) => `msg${i}`);
      const text = 'one more';

      // Act
      const result = canEnqueue(queue, text);

      // Assert
      expect(result).toBe(false);
    });

    it('should return true when queue has 9 items (one below max)', () => {
      // Arrange
      const queue = Array.from({ length: 9 }, (_, i) => `msg${i}`);
      const text = 'can fit';

      // Act
      const result = canEnqueue(queue, text);

      // Assert
      expect(result).toBe(true);
    });
  });

  describe('enqueue', () => {
    it('should append trimmed text to queue', () => {
      // Arrange
      const queue = ['msg1', 'msg2'];
      const text = 'new message';

      // Act
      const result = enqueue(queue, text);

      // Assert
      expect(result).toHaveLength(3);
      expect(result[2]).toBe('new message');
    });

    it('should trim whitespace from text before appending', () => {
      // Arrange
      const queue = ['msg1'];
      const text = '  trimmed  ';

      // Act
      const result = enqueue(queue, text);

      // Assert
      expect(result[1]).toBe('trimmed');
      expect(result[1]).not.toContain(' ');
    });

    it('should return unchanged queue when queue is full (10 items)', () => {
      // Arrange
      const queue = Array.from({ length: MAX_QUEUE_SIZE }, (_, i) => `msg${i}`);
      const text = 'overflow';

      // Act
      const result = enqueue(queue, text);

      // Assert
      expect(result).toHaveLength(MAX_QUEUE_SIZE);
      expect(result).toEqual(queue);
    });

    it('should return unchanged queue for empty text', () => {
      // Arrange
      const queue = ['msg1', 'msg2'];
      const text = '';

      // Act
      const result = enqueue(queue, text);

      // Assert
      expect(result).toEqual(queue);
    });

    it('should return unchanged queue for whitespace-only text', () => {
      // Arrange
      const queue = ['msg1'];
      const text = '    \n\t  ';

      // Act
      const result = enqueue(queue, text);

      // Assert
      expect(result).toEqual(queue);
    });

    it('should not mutate the input array', () => {
      // Arrange
      const queue = ['msg1', 'msg2'];
      const originalLength = queue.length;
      const text = 'new';

      // Act
      const result = enqueue(queue, text);

      // Assert
      expect(queue).toHaveLength(originalLength);
      expect(result).not.toBe(queue);
    });
  });

  describe('dequeue', () => {
    it('should return first item and remaining array (FIFO)', () => {
      // Arrange
      const queue = ['first', 'second', 'third'];

      // Act
      const result = dequeue(queue);

      // Assert
      expect(result.next).toBe('first');
      expect(result.rest).toEqual(['second', 'third']);
    });

    it('should return { next: undefined, rest: [] } for empty queue', () => {
      // Arrange
      const queue: readonly string[] = [];

      // Act
      const result = dequeue(queue);

      // Assert
      expect(result.next).toBeUndefined();
      expect(result.rest).toEqual([]);
    });

    it('should not mutate the input array', () => {
      // Arrange
      const queue = ['item1', 'item2'];
      const originalLength = queue.length;

      // Act
      const result = dequeue(queue);

      // Assert
      expect(queue).toHaveLength(originalLength);
      expect(result.rest).not.toBe(queue);
    });

    it('should return rest with N-1 items when queue has N items', () => {
      // Arrange
      const queue = ['a', 'b', 'c', 'd', 'e'];

      // Act
      const result = dequeue(queue);

      // Assert
      expect(result.rest).toHaveLength(queue.length - 1);
    });

    it('should return single-item rest when queue has 2 items', () => {
      // Arrange
      const queue = ['one', 'two'];

      // Act
      const result = dequeue(queue);

      // Assert
      expect(result.next).toBe('one');
      expect(result.rest).toEqual(['two']);
      expect(result.rest).toHaveLength(1);
    });
  });

  describe('peek', () => {
    it('should return first item without removing it from the conceptual queue', () => {
      // Arrange
      const queue = ['first', 'second', 'third'];

      // Act
      const result = peek(queue);

      // Assert
      expect(result).toBe('first');
      // Verify queue is unchanged
      expect(queue).toHaveLength(3);
      expect(queue[0]).toBe('first');
    });

    it('should return undefined for empty queue', () => {
      // Arrange
      const queue: readonly string[] = [];

      // Act
      const result = peek(queue);

      // Assert
      expect(result).toBeUndefined();
    });

    it('should return the same value as dequeue.next', () => {
      // Arrange
      const queue = ['item1', 'item2', 'item3'];

      // Act
      const peekResult = peek(queue);
      const dequeueResult = dequeue(queue);

      // Assert
      expect(peekResult).toBe(dequeueResult.next);
    });
  });

  describe('clearQueue', () => {
    it('should return an empty array', () => {
      // Act
      const result = clearQueue();

      // Assert
      expect(result).toEqual([]);
      expect(result).toHaveLength(0);
    });

    it('should return a new array instance each call', () => {
      // Act
      const result1 = clearQueue();
      const result2 = clearQueue();

      // Assert
      expect(result1).not.toBe(result2);
    });
  });

  describe('FIFO ordering', () => {
    it('should dequeue in enqueue order after multiple enqueues', () => {
      // Arrange
      let queue: string[] = [];
      const messages = ['first', 'second', 'third'];

      // Act: enqueue all
      for (const msg of messages) {
        queue = enqueue(queue, msg);
      }

      // Act: dequeue all and verify FIFO order
      const dequeued: (string | undefined)[] = [];
      for (let i = 0; i < messages.length; i++) {
        const result = dequeue(queue);
        dequeued.push(result.next);
        queue = result.rest;
      }

      // Assert
      expect(dequeued).toEqual(['first', 'second', 'third']);
    });

    it('should handle interleaved enqueue/dequeue correctly', () => {
      // Arrange
      let queue: string[] = [];

      // Act: enqueue 2, dequeue 1, enqueue 2, dequeue 3
      queue = enqueue(queue, 'a');
      queue = enqueue(queue, 'b');
      let result1 = dequeue(queue);
      queue = result1.rest;

      queue = enqueue(queue, 'c');
      queue = enqueue(queue, 'd');

      let result2 = dequeue(queue);
      queue = result2.rest;
      let result3 = dequeue(queue);
      queue = result3.rest;
      let result4 = dequeue(queue);
      queue = result4.rest;

      // Assert: should have dequeued in order b, c, d, and last should be undefined
      expect(result1.next).toBe('a');
      expect(result2.next).toBe('b');
      expect(result3.next).toBe('c');
      expect(result4.next).toBe('d');
      expect(dequeue(queue).next).toBeUndefined();
    });

    it('should maintain FIFO order with peek interspersed', () => {
      // Arrange
      let queue: string[] = [];
      queue = enqueue(queue, 'x');
      queue = enqueue(queue, 'y');
      queue = enqueue(queue, 'z');

      // Act & Assert: peek should not affect order
      expect(peek(queue)).toBe('x');
      expect(peek(queue)).toBe('x');
      const { next: first, rest: afterFirst } = dequeue(queue);
      expect(first).toBe('x');
      expect(peek(afterFirst)).toBe('y');
    });
  });

  describe('MAX_QUEUE_SIZE', () => {
    it('should be 10', () => {
      // Assert
      expect(MAX_QUEUE_SIZE).toBe(10);
    });

    it('should enforce boundary: 10 items prevent enqueue, 9 items allow', () => {
      // Arrange
      const fullQueue = Array.from({ length: 10 }, (_, i) => `msg${i}`);
      const almostFullQueue = Array.from({ length: 9 }, (_, i) => `msg${i}`);

      // Act & Assert
      expect(canEnqueue(fullQueue, 'new')).toBe(false);
      expect(canEnqueue(almostFullQueue, 'new')).toBe(true);
    });

    it('should allow enqueuing exactly MAX_QUEUE_SIZE messages', () => {
      // Arrange
      let queue: string[] = [];
      const messages = Array.from({ length: MAX_QUEUE_SIZE }, (_, i) => `msg${i}`);

      // Act
      for (const msg of messages) {
        queue = enqueue(queue, msg);
      }

      // Assert
      expect(queue).toHaveLength(MAX_QUEUE_SIZE);
      expect(canEnqueue(queue, 'overflow')).toBe(false);
    });
  });

  describe('immutability contract', () => {
    it('enqueue should preserve original queue reference independence', () => {
      // Arrange
      const queue1 = ['a', 'b'];
      const queue2 = enqueue(queue1, 'c');

      // Act: mutate queue2 should not affect queue1
      const queue3 = [...queue2, 'd'];

      // Assert
      expect(queue1).toEqual(['a', 'b']);
      expect(queue2).toEqual(['a', 'b', 'c']);
      expect(queue3).toEqual(['a', 'b', 'c', 'd']);
    });

    it('dequeue should return rest as new array', () => {
      // Arrange
      const original = ['x', 'y', 'z'];

      // Act
      const { rest } = dequeue(original);
      rest.push('mutated');

      // Assert
      expect(original).toEqual(['x', 'y', 'z']);
      expect(rest).toEqual(['y', 'z', 'mutated']);
    });
  });

  describe('edge cases', () => {
    it('should handle queue with single message correctly', () => {
      // Arrange
      let queue = enqueue([], 'only');

      // Act & Assert
      expect(peek(queue)).toBe('only');
      expect(canEnqueue(queue, 'more')).toBe(true);
      const { next, rest } = dequeue(queue);
      expect(next).toBe('only');
      expect(rest).toHaveLength(0);
    });

    it('should handle text with leading/trailing whitespace mixed with content', () => {
      // Arrange
      const queue = enqueue([], '  message with spaces  ');

      // Act & Assert
      expect(queue[0]).toBe('message with spaces');
    });

    it('should handle rapid enqueue/dequeue cycle', () => {
      // Arrange
      let queue: string[] = [];
      const payload = 'rapid';

      // Act: 5 enqueues + 5 dequeues
      for (let i = 0; i < 5; i++) {
        queue = enqueue(queue, `${payload}${i}`);
      }
      const dequeued: (string | undefined)[] = [];
      for (let i = 0; i < 5; i++) {
        const { next, rest } = dequeue(queue);
        dequeued.push(next);
        queue = rest;
      }

      // Assert
      expect(dequeued).toEqual(['rapid0', 'rapid1', 'rapid2', 'rapid3', 'rapid4']);
      expect(queue).toHaveLength(0);
    });

    it('should reject enqueue attempt at boundary without modification', () => {
      // Arrange
      const fullQueue = Array.from({ length: MAX_QUEUE_SIZE }, (_, i) => `item${i}`);
      const beforeLength = fullQueue.length;

      // Act
      const result = enqueue(fullQueue, 'over');

      // Assert
      expect(result).toHaveLength(beforeLength);
      expect(result).toEqual(fullQueue);
    });
  });
});
