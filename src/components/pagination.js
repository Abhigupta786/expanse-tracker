/**
 * Bootstrap pagination: prev/next plus up to 5 numbered buttons centred
 * on the active page. Renders nothing for a single page.
 *
 * Replaces the two near-identical pagers in legacy script.js (home
 * #expensesPager, expenses #expensePagination) and the un-wired pager
 * placeholder the modular home page shipped with in Phase 3.2.
 * Buttons are built as DOM nodes (no user data is interpolated).
 *
 * @param {HTMLElement} navEl - container element (a <nav>)
 * @param {number} totalPages
 * @param {number} activePage
 * @param {(page: number) => void} onJump - called with the target page
 */
export function renderPagination(navEl, totalPages, activePage, onJump) {
  if (!navEl) return;
  navEl.innerHTML = '';
  if (totalPages <= 1) return;

  const ul = document.createElement('ul');
  ul.className = 'pagination justify-content-center mb-0';

  const addButton = (page, label, { disabled = false, ariaLabel } = {}) => {
    const li = document.createElement('li');
    li.className =
      `page-item${disabled ? ' disabled' : ''}${page === activePage ? ' active' : ''}`;

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'page-link';
    btn.textContent = label;
    if (ariaLabel) btn.setAttribute('aria-label', ariaLabel);
    if (disabled) btn.disabled = true;
    btn.addEventListener('click', () => {
      if (!disabled) onJump(Math.min(Math.max(page, 1), totalPages));
    });

    li.appendChild(btn);
    ul.appendChild(li);
  };

  addButton(activePage - 1, '«', { disabled: activePage === 1, ariaLabel: 'Previous' });

  // Window of up to 5 numbered buttons around the active page (legacy logic).
  let start = Math.max(1, activePage - 2);
  const end = Math.min(totalPages, start + 4);
  if (end - start < 4) start = Math.max(1, end - 4);
  for (let p = start; p <= end; p++) addButton(p, String(p));

  addButton(activePage + 1, '»', {
    disabled: activePage === totalPages,
    ariaLabel: 'Next',
  });

  navEl.appendChild(ul);
}
