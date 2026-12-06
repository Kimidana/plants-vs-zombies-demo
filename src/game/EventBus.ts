/**
 * 极简类型安全的发布/订阅事件总线。
 *
 * 游戏逻辑层（systems/entities）只负责 emit 事件，
 * UI 层订阅事件来更新 DOM，二者因此解耦。
 */

export type EventMap = Record<string, unknown>;

type Handler<T> = (payload: T) => void;

export class EventBus<Events> {
  private handlers = new Map<keyof Events, Set<Handler<never>>>();

  /** 订阅事件，返回取消订阅函数 */
  on<K extends keyof Events>(event: K, handler: Handler<Events[K]>): () => void {
    let set = this.handlers.get(event);
    if (!set) {
      set = new Set();
      this.handlers.set(event, set);
    }
    set.add(handler as Handler<never>);
    return () => this.off(event, handler);
  }

  /** 取消订阅 */
  off<K extends keyof Events>(event: K, handler: Handler<Events[K]>): void {
    this.handlers.get(event)?.delete(handler as Handler<never>);
  }

  /** 触发事件；单个订阅者抛错不影响其他订阅者 */
  emit<K extends keyof Events>(event: K, payload: Events[K]): void {
    const set = this.handlers.get(event);
    if (!set) return;
    for (const handler of Array.from(set)) {
      try {
        (handler as Handler<Events[K]>)(payload);
      } catch (err) {
        console.error(`[EventBus] handler error for "${String(event)}"`, err);
      }
    }
  }

  /** 清空所有订阅（游戏销毁时调用，避免内存泄漏） */
  clear(): void {
    this.handlers.clear();
  }
}
