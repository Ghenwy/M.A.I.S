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
  private maxReconnectAttempts: number = 3;
  private reconnectDelay: number = 1000;
  private pollingFallback: boolean = false;
  private pollingInterval: ReturnType<typeof setInterval> | null = null;
  private connectionTimeoutId: ReturnType<typeof setTimeout> | null = null;
  private reconnectTimeoutId: ReturnType<typeof setTimeout> | null = null;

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

    return new Promise((resolve, reject) => {
      try {
        const wsUrl = `${this.baseUrl}/api/audit/progress`;
        this.ws = new WebSocket(wsUrl);

        this.ws.onopen = () => {
          console.log('[WebSocketAdapter] Connected');
          this.reconnectAttempts = 0;
          this.pollingFallback = false;
          resolve();
        };

        this.ws.onmessage = (event) => {
          try {
            const message: WSMessage = JSON.parse(event.data);
            this.handleMessage(message);
          } catch (error) {
            console.error('[WebSocketAdapter] Failed to parse message:', error);
          }
        };

        this.ws.onerror = (error) => {
          console.error('[WebSocketAdapter] Error:', error);
          if (this.reconnectAttempts === 0) {
            // First connection attempt failed, try fallback
            this.startPollingFallback();
            resolve(); // Resolve anyway to not block
          }
        };

        this.ws.onclose = (event) => {
          console.log('[WebSocketAdapter] Disconnected:', event.code);
          if (!event.wasClean && this.reconnectAttempts < this.maxReconnectAttempts) {
            this.scheduleReconnect();
          }
        };

        // Timeout for initial connection
        this.connectionTimeoutId = setTimeout(() => {
          if (this.ws?.readyState !== WebSocket.OPEN) {
            this.startPollingFallback();
            resolve(); // Resolve to not block
          }
        }, 5000);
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
        for (const callback of callbacks) {
          callback(progress);
        }
      }
    } else if (message.type === 'complete' && message.runId && message.data) {
      // Final progress with 100%
      const result = message.data as AuditProgress;
      const callbacks = this.subscriptions.get(message.runId);
      if (callbacks) {
        for (const callback of callbacks) {
          callback(result);
        }
      }
    }
  }

  private scheduleReconnect(): void {
    this.reconnectAttempts++;
    const delay = this.reconnectDelay * Math.pow(2, this.reconnectAttempts - 1);

    console.log(`[WebSocketAdapter] Reconnecting in ${delay}ms (attempt ${this.reconnectAttempts})`);

    this.reconnectTimeoutId = setTimeout(async () => {
      try {
        await this.connect();
      } catch (error) {
        console.error('[WebSocketAdapter] Reconnect failed:', error);
        if (this.reconnectAttempts >= this.maxReconnectAttempts) {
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
      for (const [runId, callbacks] of this.subscriptions) {
        try {
          const response = await fetch(`${this.baseUrl}/api/audit/run/${runId}`);
          if (response.ok) {
            const data = await response.json();
            if (data.progress) {
              for (const callback of callbacks) {
                callback(data.progress);
              }
            }
          }
        } catch (error) {
          // Silently fail polling
        }
      }
    }, 2000);
  }
}
