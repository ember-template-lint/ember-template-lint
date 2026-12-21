/**
 * Combine many rule visitors into one, so a template is traversed once
 * instead of once per rule.
 *
 * Only safe when no handler replaces or removes nodes (lint mode, not fix
 * mode): return values from rule handlers are ignored.
 *
 * Each rule keeps its own state. If a rule's handler throws, that rule is
 * dropped from the rest of the traversal and `onError(entry, error)` is called
 * once, so one broken rule cannot stop the others (matching the previous
 * per-rule try/catch behaviour).
 *
 * @param {Array<{ visitor: object }>} entries
 * @param {(entry: object, error: unknown) => void} onError
 */
export function mergeVisitors(entries, onError) {
  const failed = new Set();

  function call(handlers, args) {
    for (const [entry, fn] of handlers) {
      if (failed.has(entry)) {
        continue;
      }
      try {
        fn(...args);
      } catch (error) {
        failed.add(entry);
        onError(entry, error);
      }
    }
  }

  function makeHandler(handlers) {
    if (handlers.length === 0) {
      return undefined;
    }
    return function (...args) {
      call(handlers, args);
    };
  }

  // nodeType -> { enter: [], exit: [], keys: { key -> { enter: [], exit: [] } } }
  const byType = new Map();

  for (const entry of entries) {
    for (const [nodeType, raw] of Object.entries(entry.visitor)) {
      const handler = typeof raw === 'function' ? { enter: raw } : raw;
      if (!handler) {
        continue;
      }

      let slot = byType.get(nodeType);
      if (!slot) {
        slot = { enter: [], exit: [], keys: new Map() };
        byType.set(nodeType, slot);
      }

      if (handler.enter) {
        slot.enter.push([entry, handler.enter]);
      }
      if (handler.exit) {
        slot.exit.push([entry, handler.exit]);
      }

      for (const [key, rawKeyHandler] of Object.entries(handler.keys || {})) {
        const keyHandler =
          typeof rawKeyHandler === 'function' ? { enter: rawKeyHandler } : rawKeyHandler;
        if (!keyHandler) {
          continue;
        }
        let keySlot = slot.keys.get(key);
        if (!keySlot) {
          keySlot = { enter: [], exit: [] };
          slot.keys.set(key, keySlot);
        }
        if (keyHandler.enter) {
          keySlot.enter.push([entry, keyHandler.enter]);
        }
        if (keyHandler.exit) {
          keySlot.exit.push([entry, keyHandler.exit]);
        }
      }
    }
  }

  const merged = {};

  for (const [nodeType, slot] of byType) {
    const visitor = {};
    const enter = makeHandler(slot.enter);
    const exit = makeHandler(slot.exit);
    if (enter) {
      visitor.enter = enter;
    }
    if (exit) {
      visitor.exit = exit;
    }
    if (slot.keys.size > 0) {
      visitor.keys = {};
      for (const [key, keySlot] of slot.keys) {
        visitor.keys[key] = {};
        const keyEnter = makeHandler(keySlot.enter);
        const keyExit = makeHandler(keySlot.exit);
        if (keyEnter) {
          visitor.keys[key].enter = keyEnter;
        }
        if (keyExit) {
          visitor.keys[key].exit = keyExit;
        }
      }
    }
    merged[nodeType] = visitor;
  }

  return merged;
}
