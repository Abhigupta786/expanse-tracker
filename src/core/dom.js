// Shared DOM helpers. escapeHtml is required wherever user-controlled
// strings (names, titles, group names) are injected via innerHTML —
// the legacy code interpolated them raw (XSS risk).

export function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function qs(selector, root = document) {
  return root.querySelector(selector);
}

export function qsAll(selector, root = document) {
  return [...root.querySelectorAll(selector)];
}

/**
 * Deduplicated autocomplete suggestion input (was copy-pasted into
 * api.js and group.js with two different inits). Binds once per element.
 *
 * @param {object} opts
 * @param {HTMLElement} opts.input
 * @param {HTMLElement} opts.box
 * @param {Array<{name: string}>} opts.getItems - called on each input event
 * @param {(item: object) => void} opts.onSelect
 */
export function setupSuggestionInput({ input, box, getItems, onSelect }) {
  if (!input || !box || input.dataset.suggestionBound) return;
  input.dataset.suggestionBound = 'true';

  const hide = () => {
    box.innerHTML = '';
    box.style.display = 'none';
  };

  input.addEventListener('input', () => {
    const query = input.value.trim().toLowerCase();
    const items = (typeof getItems === 'function' ? getItems() : getItems) || [];
    const filtered = items.filter((item) => item.name.toLowerCase().includes(query));

    if (filtered.length === 0) {
      box.innerHTML = '<div class="text-danger p-2">No matches found</div>';
      box.style.display = 'block';
      return;
    }

    box.innerHTML = '';
    filtered.forEach((item) => {
      const option = document.createElement('div');
      option.className = 'p-2 border-bottom suggestion-option';
      option.style.cursor = 'pointer';
      option.textContent = item.name;
      option.addEventListener('click', () => {
        input.value = item.name;
        hide();
        onSelect?.(item);
      });
      box.appendChild(option);
    });
    box.style.display = 'block';
  });

  document.addEventListener('click', (e) => {
    if (!input.contains(e.target) && !box.contains(e.target)) hide();
  });
}
