// Open modals, innermost last. Only the top one reacts to Esc, outside
// clicks and Tab, so a confirm opened over an editor doesn't close both.
const stack: symbol[] = [];

export function pushModal(id: symbol) {
  stack.push(id);
  return () => {
    const index = stack.lastIndexOf(id);
    if (index >= 0) stack.splice(index, 1);
  };
}

export function isTopModal(id: symbol) {
  return stack[stack.length - 1] === id;
}
