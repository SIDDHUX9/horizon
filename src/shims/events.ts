type Listener = (...args: any[]) => void;

export class EventEmitter {
  private readonly eventsMap = new Map<string | symbol, Listener[]>();
  private maxListeners = 10;

  static defaultMaxListeners = 10;

  setMaxListeners(n: number): this {
    this.maxListeners = n;
    return this;
  }

  getMaxListeners(): number {
    return this.maxListeners;
  }

  on(eventName: string | symbol, listener: Listener): this {
    const list = this.eventsMap.get(eventName) ?? [];
    list.push(listener);
    this.eventsMap.set(eventName, list);
    return this;
  }

  addListener(eventName: string | symbol, listener: Listener): this {
    return this.on(eventName, listener);
  }

  prependListener(eventName: string | symbol, listener: Listener): this {
    const list = this.eventsMap.get(eventName) ?? [];
    list.unshift(listener);
    this.eventsMap.set(eventName, list);
    return this;
  }

  once(eventName: string | symbol, listener: Listener): this {
    const wrapper: Listener = (...args: any[]) => {
      this.off(eventName, wrapper);
      listener.apply(this, args);
    };
    (wrapper as any).listener = listener;
    return this.on(eventName, wrapper);
  }

  prependOnceListener(eventName: string | symbol, listener: Listener): this {
    const wrapper: Listener = (...args: any[]) => {
      this.off(eventName, wrapper);
      listener.apply(this, args);
    };
    (wrapper as any).listener = listener;
    return this.prependListener(eventName, wrapper);
  }

  off(eventName: string | symbol, listener: Listener): this {
    const list = this.eventsMap.get(eventName);
    if (!list) return this;
    const filtered = list.filter((fn) => fn !== listener && (fn as any).listener !== listener);
    if (filtered.length > 0) this.eventsMap.set(eventName, filtered);
    else this.eventsMap.delete(eventName);
    return this;
  }

  removeListener(eventName: string | symbol, listener: Listener): this {
    return this.off(eventName, listener);
  }

  removeAllListeners(eventName?: string | symbol): this {
    if (eventName === undefined) {
      this.eventsMap.clear();
    } else {
      this.eventsMap.delete(eventName);
    }
    return this;
  }

  emit(eventName: string | symbol, ...args: any[]): boolean {
    const list = this.eventsMap.get(eventName);
    if (!list || list.length === 0) return false;
    for (const listener of [...list]) {
      listener.apply(this, args);
    }
    return true;
  }

  listeners(eventName: string | symbol): Listener[] {
    return [...(this.eventsMap.get(eventName) ?? [])];
  }

  rawListeners(eventName: string | symbol): Listener[] {
    return this.listeners(eventName);
  }

  listenerCount(eventName: string | symbol): number {
    return (this.eventsMap.get(eventName) ?? []).length;
  }

  eventNames(): Array<string | symbol> {
    return Array.from(this.eventsMap.keys());
  }
}

export const once = (emitter: EventEmitter, name: string | symbol): Promise<any[]> =>
  new Promise((resolve) => {
    emitter.once(name, (...args) => resolve(args));
  });

export default EventEmitter;
