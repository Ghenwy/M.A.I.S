type DataCallback = (data: string) => void;

export class WsTerminal {
  private ws: WebSocket | null = null;
  private callbacks: DataCallback[] = [];

  connect(url: string): void {
    this.ws = new WebSocket(url);
    this.ws.onmessage = (ev) => {
      const data = typeof ev.data === 'string' ? ev.data : '';
      for (const cb of this.callbacks) {
        cb(data);
      }
    };
  }

  send(data: string): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'input', data }));
    }
  }

  onData(cb: DataCallback): void {
    this.callbacks.push(cb);
  }

  dispose(): void {
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    this.callbacks = [];
  }
}
