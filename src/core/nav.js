/**
 * Section navigation — replaces showSection() in legacy script.js
 * (lines 804-896) plus the avatar/greeting/logout wiring that lived
 * beside it in the same $(document).ready block.
 *
 * Pages register an onShow hook that runs when their section becomes
 * visible; that is where each page lazily (re)loads its data. The
 * legacy code re-initialised the date-range pickers (and re-fetched
 * everything) on every nav click, wrapped in a blocking loading
 * modal; here the pages own their refresh and absorb their own errors.
 *
 * Also owns: navbar collapse on link click (mobile), user avatar
 * initials + tooltip, time-based greeting, and logout buttons.
 */

/* global bootstrap, location */

import { storage } from './storage.js';
import { currentUsername } from './auth.js';
import { authService } from '../services/authService.js';

const SECTIONS = {
  home: { sectionId: 'home', linkId: 'homeLink' },
  groups: { sectionId: 'group', linkId: 'groupsLink' },
  expenses: { sectionId: 'expense-section', linkId: 'expensesLink' },
};
const DEFAULT_SECTION = 'home';

const onShowHooks = new Map();
let initialized = false;
let currentSection = null;

/** Register a hook run whenever `section` becomes the visible section. */
export function onSectionShow(section, handler) {
  onShowHooks.set(section, handler);
}

export function getCurrentSection() {
  return currentSection;
}

/** Show one section, mark its nav link active, persist the choice. */
export function showSection(sectionName) {
  const section = SECTIONS[sectionName] ? sectionName : DEFAULT_SECTION;
  for (const [name, { sectionId, linkId }] of Object.entries(SECTIONS)) {
    const el = document.getElementById(sectionId);
    if (el) el.style.display = name === section ? 'block' : 'none';
    document.getElementById(linkId)?.classList.toggle('active', name === section);
  }
  currentSection = section;
  storage.setActiveSection(section);
  onShowHooks.get(section)?.(section);
}

function collapseNavbar() {
  const collapseEl = document.getElementById('navbarSupportedContent');
  bootstrap.Collapse.getInstance(collapseEl)?.hide();
  collapseEl?.classList.remove('show');
  document
    .querySelector('.navbar-toggler')
    ?.setAttribute('aria-expanded', 'false');
}

function initUserMenu() {
  const user = currentUsername();

  // Time-based greeting ("Good Evening, Abhay!") — replaces the legacy
  // setGreeting that overwrote the static "Welcome, <name>!" heading.
  const hour = new Date().getHours();
  const salutation =
    hour < 12 ? 'Good Morning' : hour < 17 ? 'Good Afternoon' : 'Good Evening';
  const greeting = document.getElementById('greeting');
  if (greeting) greeting.textContent = `${salutation}, ${user}!`;

  // Avatar initials + tooltip (legacy updateUserAvatar).
  const initialEl = document.getElementById('user-initial');
  if (initialEl) {
    initialEl.textContent = user
      .split(/\s+/)
      .filter(Boolean)
      .map((part) => part.charAt(0).toUpperCase())
      .join('');
    initialEl.setAttribute('title', user);
    const tooltip = bootstrap.Tooltip.getInstance(initialEl);
    if (tooltip) {
      tooltip.setContent({ '.tooltip-inner': user });
    } else {
      new bootstrap.Tooltip(initialEl);
    }
  }

  // Logout buttons (nav item + avatar dropdown): clear session, reload
  // so the auth page shows the login modal again.
  document.querySelectorAll('.logout-btn').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      authService.logout();
      location.reload();
    });
  });
}

/**
 * Wire nav links, avatar/greeting and logout. Idempotent — call once
 * from main.js, then showSection(savedSection).
 */
export function initNav() {
  if (initialized) return;
  initialized = true;

  for (const [name, { linkId }] of Object.entries(SECTIONS)) {
    document.getElementById(linkId)?.addEventListener('click', (e) => {
      e.preventDefault();
      collapseNavbar();
      showSection(name);
    });
  }

  initUserMenu();
}
