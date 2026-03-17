/**
 * MAIS Audit - WebSocket Adapter
 *
 * Adapter for real-time audit progress updates via WebSocket.
 * Implements WebSocketPort interface.
 */

import type { WebSocketPort } from '../domain/ports';
import type { AuditProgress, WSMessage } from '../domain/types';

type ProgressCallback = (progress: AuditProgress) => void;

/**
 * WebSocketAdapter
 *
 * Provides real-time progress updates during audit execution.
 * Falls back to polling when WebSocket is unavailable.
 */
export class WebSocketAdapter implements WebSocketPort {
  private baseUrl: string;
  private ws: WebSocket | null = null;
  private subscriptions: Map<string, Set<ProgressCallback>> = new Map();
  private reconnectAttempts: number = 0;
  private consecutiveFailures: number = 0;
  private maxReconnectAttempts: number = 10;
  private reconnectDelay: number = 1000;
  private pollingFallback: boolean = false;
  private pollingInterval: ReturnType<typeof setInterval> | null = null;
  private connectionTimeoutId: ReturnType<typeof setTimeout> | null = null;
  private reconnectTimeoutId: ReturnType<typeof setTimeout> | null = null;
  private healthCheckInterval: ReturnType<typeof setInterval> | null = null;
  private lastPongTime: number = 0;
  private lastSuccessfulConnection: number = 0;

  constructor(baseUrl: string = '') {
    // Determine WebSocket URL from HTTP base URL
    if (baseUrl.startsWith('https://')) {
      this.baseUrl = baseUrl.replace('https://', 'wss://');
    } else if (baseUrl.startsWith('http://')) {
      this.baseUrl = baseUrl.replace('http://', 'ws://');
    } else {
      // Relative URL - construct from current location
      const protocol = typeof window !== 'undefined' && window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const host = typeof window !== 'undefined' ? window.location.host : 'localhost:5173';
      this.baseUrl = `${protocol}//${host}`;
    }
  }

  /**
   * Connect to audit WebSocket
   */
  async connect(): Promise<void> {
    if (this.ws?.readyState === WebSocket.OPEN) {
      return; // Already connected
    }

    return new Promise((resolve, _reject) => {
      try {
        const wsUrl = `${this.baseUrl}/api/audit/progress`;
        this.ws = new WebSocket(wsUrl);

        this.ws.onopen = () => {
          console.log('[WebSocketAdapter] Connected');
          this.reconnectAttempts = 0;
          this.consecutiveFailures = 0;
          this.lastSuccessfulConnection = Date.now();
          this.pollingFallback = false;
          this.startHealthCheck();
          resolve();
        };

        this.ws.onmessage = (event) => {
          try {
            const message: WSMessage = JSON.parse(event.data);
            // Handle pong response for health check
            if (message.type === 'pong') {
              this.lastPongTime = Date.now();
              return;
            }
            this.handleMessage(message);
          } catch (error) {
            console.error('[WebSocketAdapter] Failed to parse message:', error);
          }
        };

        this.ws.onerror = (error) => {
          console.error('[WebSocketAdapter] Error:', error);
          this.consecutiveFailures++;
          if (this.reconnectAttempts === 0) {
            // First connection attempt failed, try fallback
            this.startPollingFallback();
            resolve(); // Resolve anyway to not block
          }
        };

        this.ws.onclose = (event) => {
          console.log(`[WebSocketAdapter] Disconnected: code=${event.code} reason=${event.reason || 'none'} wasClean=${event.wasClean}`);

          // Enhanced logging for error 1006 (abnormal closure)
          if (event.code === 1006) {
            console.error('[WebSocketAdapter] WebSocket error 1006: abnormal closure - connection lost without Close frame');
            const uptime = this.lastSuccessfulConnection > 0
              ? `${Math.round((Date.now() - this.lastSuccessfulConnection) / 1000)}s`
              : 'unknown';
            console.error(`[WebSocketAdapter] Last successful connection: ${uptime} ago`);
            this.consecutiveFailures++;
          }

          if (!event.wasClean && this.reconnectAttempts < this.maxReconnectAttempts) {
            this.scheduleReconnect();
          }
        };

        // Timeout for initial connection (increased to 10s for slow networks)
        this.connectionTimeoutId = setTimeout(() => {
          if (this.ws?.readyState !== WebSocket.OPEN) {
            console.warn('[WebSocketAdapter] Connection timeout after 10000ms');
            this.startPollingFallback();
            resolve(); // Resolve to not block
          }
        }, 10000);
      } catch (error) {
        console.error('[WebSocketAdapter] Connection failed:', error);
        this.startPollingFallback();
        resolve(); // Resolve to not block
      }
    });
  }

  /**
   * Disconnect from WebSocket
   */
  disconnect(): void {
    // Clear connection timeout
    if (this.connectionTimeoutId) {
      clearTimeout(this.connectionTimeoutId);
      this.connectionTimeoutId = null;
    }

    // Clear reconnect timeout
    if (this.reconnectTimeoutId) {
      clearTimeout(this.reconnectTimeoutId);
      this.reconnectTimeoutId = null;
    }

    // Clear health check interval
    if (this.healthCheckInterval) {
      clearInterval(this.healthCheckInterval);
      this.healthCheckInterval = null;
    }

    if (this.pollingInterval) {
      clearInterval(this.pollingInterval);
      this.pollingInterval = null;
    }

    if (this.ws) {
      this.ws.close(1000, 'Client disconnect');
      this.ws = null;
    }

    this.subscriptions.clear();
  }

  /**
   * Subscribe to audit progress
   */
  subscribe(runId: string, callback: ProgressCallback): () => void {
    if (!this.subscriptions.has(runId)) {
      this.subscriptions.set(runId, new Set());
    }
    this.subscriptions.get(runId)!.add(callback);

    // Send subscribe message
    this.send({
      type: 'subscribe',
      runId
    });

    // Return unsubscribe function
    return () => {
      const callbacks = this.subscriptions.get(runId);
      if (callbacks) {
        callbacks.delete(callback);
        if (callbacks.size === 0) {
          this.subscriptions.delete(runId);
          this.send({
            type: 'unsubscribe',
            runId
          });
        }
      }
    };
  }

  /**
   * Send message to WebSocket
   */
  send(message: WSMessage): void {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(message));
    }
  }

  /**
   * Check connection status
   */
  isConnected(): boolean {
    return this.ws?.readyState === WebSocket.OPEN || this.pollingFallback;
  }

  // ============================================================================
  // PRIVATE METHODS
  // ============================================================================

  private handleMessage(message: WSMessage): void {
    if (message.type === 'progress' && message.runId && message.data) {
      const progress = message.data as AuditProgress;
      const callbacks = this.subscriptions.get(message.runId);
      if (callbacks) {
        callbacks.forEach(callback => callback(progress));
      }
    } else if (message.type === 'complete' && message.runId && message.data) {
      // Final progress with 100%
      const result = message.data as AuditProgress;
      const callbacks = this.subscriptions.get(message.runId);
      if (callbacks) {
        callbacks.forEach(callback => callback(result));
      }
    }
  }

  private scheduleReconnect(): void {
    this.reconnectAttempts++;

    // Circuit breaker: after 5 consecutive failures, wait 60s
    if (this.consecutiveFailures >= 5) {
      console.warn('[WebSocketAdapter] Circuit breaker open: 5 consecutive failures detected');
      console.warn('[WebSocketAdapter] Waiting 60s before next reconnection attempt');
      this.reconnectTimeoutId = setTimeout(async () => {
        this.consecutiveFailures = 0; // Reset after circuit breaker cooldown
        this.scheduleReconnect();
      }, 60000);
      return;
    }

    // Exponential backoff with jitter
    const baseDelay = this.reconnectDelay * Math.pow(2, this.reconnectAttempts - 1);
    const jitter = Math.random() * 1000; // 0-1000ms randomization
    const delay = Math.min(baseDelay + jitter, 30000); // Cap at 30s max

    console.log(`[WebSocketAdapter] Reconnecting in ${Math.round(delay)}ms (attempt ${this.reconnectAttempts}/${this.maxReconnectAttempts})`);

    this.reconnectTimeoutId = setTimeout(async () => {
      try {
        await this.connect();
      } catch (error) {
        console.error('[WebSocketAdapter] Reconnect failed:', error);
        this.consecutiveFailures++;
        if (this.reconnectAttempts >= this.maxReconnectAttempts) {
          console.error('[WebSocketAdapter] Max reconnection attempts reached, switching to polling fallback');
          this.startPollingFallback();
        }
      }
    }, delay);
  }

  private startPollingFallback(): void {
    if (this.pollingFallback) return;

    console.log('[WebSocketAdapter] Starting polling fallback');
    this.pollingFallback = true;

    // Poll for progress updates every 2 seconds
    this.pollingInterval = setInterval(async () => {
      this.subscriptions.forEach(async (callbacks, runId) => {
        try {
          const response = await fetch(`${this.baseUrl}/api/audit/run/${runId}`);
          if (response.ok) {
            const data = await response.json();
            if (data.progress) {
              callbacks.forEach(callback => callback(data.progress));
            }
          }
        } catch (error) {
          // Silently fail polling
        }
      });
    }, 2000);
  }

  private startHealthCheck(): void {
    // Clear any existing health check
    if (this.healthCheckInterval) {
      clearInterval(this.healthCheckInterval);
    }

    this.lastPongTime = Date.now();
    console.log('[WebSocketAdapter] Starting health check ping/pong');

    // Send ping every 30s
    this.healthCheckInterval = setInterval(() => {
      if (this.ws?.readyState === WebSocket.OPEN) {
        this.send({ type: 'ping' });
        console.log('[WebSocketAdapter] Health check ping sent');

        // Check if pong received within 10s
        setTimeout(() => {
          const timeSinceLastPong = Date.now() - this.lastPongTime;
          if (timeSinceLastPong > 10000) {
            console.warn('[WebSocketAdapter] Health check failed: no pong received within 10s');
            console.warn('[WebSocketAdapter] Closing connection and reconnecting');
            this.ws?.close(1000, 'Health check timeout');
          }
        }, 10000);
      }
    }, 30000);
  }
}
