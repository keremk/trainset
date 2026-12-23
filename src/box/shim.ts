// The box has no page. Pictures are painted on a canvas that needs none.
const scope = globalThis as unknown as { document?: unknown };
scope.document ??= {
  createElement: () => new OffscreenCanvas(1, 1),
  createElementNS: () => new OffscreenCanvas(1, 1),
};
