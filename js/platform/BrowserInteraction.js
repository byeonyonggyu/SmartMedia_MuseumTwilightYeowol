// Suppress browser gestures without swallowing game click/pointer events.
const TEXT_SELECTOR = 'input, textarea, select, [contenteditable]:not([contenteditable="false"]), [data-browser-text], [data-browser-text] *';
const DRAG_SELECTOR = '[data-native-drag], [data-native-drag] *';

function allowsBrowserText(target) {
  return !!target?.closest?.(TEXT_SELECTOR);
}

export function installBrowserInteractionGuards(root = document) {
  const stopSelection = event => {
    if (!allowsBrowserText(event.target)) event.preventDefault();
  };
  const stopDrag = event => {
    if (!allowsBrowserText(event.target) && !event.target?.closest?.(DRAG_SELECTOR)) event.preventDefault();
  };
  const stopMiddleClick = event => {
    if (event.button === 1 && !allowsBrowserText(event.target)) event.preventDefault();
  };
  const listeners = [
    ['selectstart', stopSelection],
    ['dragstart', stopDrag],
    ['contextmenu', stopSelection],
    ['auxclick', stopMiddleClick],
  ];
  for (const [type, handler] of listeners) root.addEventListener(type, handler);
  return () => {
    for (const [type, handler] of listeners) root.removeEventListener(type, handler);
  };
}
