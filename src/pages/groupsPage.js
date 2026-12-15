/**
 * Groups page — replaces legacy group.js + group-enhancement.js.
 *
 * Handles: group cards grid, create group, join group, my invitations,
 * group details (member pills, add/remove members, owner invitations).
 * Section navigation lives in core/nav.js (Phase 3.5); this page
 * registers an on-show hook there and refreshes its cards then.
 *
 * Legacy behaviors preserved: debounced user-search autocomplete,
 * SweetAlert confirmations, invitation badge counts.
 * Deliberate upgrades: user strings are escaped (no innerHTML injection),
 * lists refresh in place instead of location.reload(), and invitation
 * responses no longer depend on the group-enhancement.js override
 * (which targeted a different endpoint shape and never ran, since
 * group.js's respondToInvitation was not attached to window).
 */

/* global bootstrap, Swal */

import { currentUsername } from '../core/auth.js';
import { escapeHtml, qsAll } from '../core/dom.js';
import { onSectionShow } from '../core/nav.js';
import { notify } from '../core/notify.js';
import {
  fetchMyGroups,
  fetchAvailableGroups,
  createGroup,
  requestToJoinGroup,
  updateGroup,
  removeGroupMember,
  fetchMyInvitations,
  fetchPendingInvitations,
  respondToInvitation,
  searchUsers,
} from '../services/groupService.js';

const el = (id) => document.getElementById(id);
const showModal = (id) => bootstrap.Modal.getOrCreateInstance(el(id)).show();
const hideModal = (id) => bootstrap.Modal.getInstance(el(id))?.hide();
const user = () => currentUsername();

let groups = [];
let currentGroup = null;
let selectedJoinGroup = null;
let createMembers = [];
let pendingNewMembers = [];
let initialized = false;

/* ------------------------------------------------------------------ */
/* Small render helpers                                                */
/* ------------------------------------------------------------------ */

function hideSuggestion(box) {
  if (!box) return;
  box.innerHTML = '';
  box.style.display = 'none';
}

/** Debounced remote user search (replaces the two legacy copies). */
function attachUserSearch({ input, box, exclude }) {
  if (!input || !box || input.dataset.groupSearchBound) return;
  input.dataset.groupSearchBound = 'true';
  let timer;

  input.addEventListener('input', () => {
    clearTimeout(timer);
    const query = input.value.trim();
    if (!query) {
      hideSuggestion(box);
      return;
    }

    timer = setTimeout(async () => {
      try {
        const names = await searchUsers(query);
        const taken = typeof exclude === 'function' ? exclude() : exclude || [];
        const matches = names.filter((name) => !taken.includes(name));

        if (matches.length === 0) {
          box.innerHTML = '<div class="text-danger p-2">No users found</div>';
          box.style.display = 'block';
          return;
        }

        box.innerHTML = '';
        matches.forEach((name) => {
          const item = document.createElement('button');
          item.type = 'button';
          item.className = 'list-group-item list-group-item-action';
          item.textContent = name;
          item.addEventListener('click', () => {
            input.value = name;
            hideSuggestion(box);
          });
          box.appendChild(item);
        });
        box.style.display = 'block';
      } catch (err) {
        box.innerHTML = '';
        const msg = document.createElement('div');
        msg.className = 'text-danger p-2';
        msg.textContent = err.message || 'Failed to search users';
        box.appendChild(msg);
        box.style.display = 'block';
      }
    }, 500);
  });

  document.addEventListener('click', (e) => {
    if (!input.contains(e.target) && !box.contains(e.target)) hideSuggestion(box);
  });
}

/** Local (already-fetched list) group autocomplete for the join modal. */
function attachGroupSearch({ input, box, getGroups }) {
  if (!input || !box || input.dataset.groupSearchBound) return;
  input.dataset.groupSearchBound = 'true';

  input.addEventListener('input', () => {
    const query = input.value.trim().toLowerCase();
    const matches = getGroups().filter((g) => g.name.toLowerCase().includes(query));

    if (matches.length === 0) {
      box.innerHTML = '<div class="text-danger p-2">No matches found</div>';
      box.style.display = 'block';
      return;
    }

    box.innerHTML = '';
    matches.forEach((group) => {
      const option = document.createElement('div');
      option.className = 'p-2 border-bottom suggestion-option';
      option.style.cursor = 'pointer';
      option.textContent = group.name;
      option.addEventListener('click', () => {
        input.value = group.name;
        selectedJoinGroup = group;
        hideSuggestion(box);
      });
      box.appendChild(option);
    });
    box.style.display = 'block';
  });

  document.addEventListener('click', (e) => {
    if (!input.contains(e.target) && !box.contains(e.target)) hideSuggestion(box);
  });
}

/* ------------------------------------------------------------------ */
/* Group cards                                                         */
/* ------------------------------------------------------------------ */

function renderGroupCards() {
  const container = el('group-cards-container');
  if (!container) return;
  container.innerHTML = '';

  if (groups.length === 0) {
    container.innerHTML =
      '<div class="col-12 text-center text-muted">You are not in any group yet. Create one or request to join.</div>';
    return;
  }

  const me = user();
  groups.forEach((group) => {
    const card = document.createElement('div');
    card.className = 'col-md-4 col-sm-6';

    const membersStr = group.members.join(', ');
    const displayed = membersStr.length > 30 ? `${membersStr.slice(0, 30)}...` : membersStr;

    const showPending = group.owner === me && group.pendingInvitations > 0;
    const badge = showPending
      ? `<span class="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger" style="font-size: 0.7rem; transform: translate(-50%, 50%);">${group.pendingInvitations}</span>`
      : '';
    const envelope = showPending
      ? '<i class="bi bi-envelope position-absolute top-0 start-0 translate-middle" style="font-size: 1.2rem; color: #dc3545; transform: translate(50%, -50%);"></i>'
      : '';

    // Group name/members are user-controlled: escape before innerHTML.
    card.innerHTML = `
      <div class="group-card ${group.cardClass} position-relative p-3">
        <div class="icon-container position-relative">
          <i class="${group.icon}" style="font-size: 4rem;color:black;"></i>
          ${badge}
          ${envelope}
        </div>
        <h5 class="mt-2">${escapeHtml(group.name)}</h5>
        <p>Involved: ${escapeHtml(displayed)}</p>
        <button class="btn btn-outline-dark btn-sm" type="button">View Details</button>
      </div>`;

    card.querySelector('button')?.addEventListener('click', () => openGroupDetails(group));
    container.appendChild(card);
  });
}

async function refreshGroups() {
  const container = el('group-cards-container');
  try {
    groups = await fetchMyGroups();
    renderGroupCards();
  } catch (err) {
    console.error('Failed to load groups:', err);
    if (container) {
      container.innerHTML = `<div class="col-12 text-center text-danger">${escapeHtml(
        err.message || 'Could not load groups.'
      )}</div>`;
    }
  }
}

/* ------------------------------------------------------------------ */
/* Create group                                                        */
/* ------------------------------------------------------------------ */

function renderCreateMemberBadges() {
  const wrap = el('memberIcons');
  if (!wrap) return;
  wrap.innerHTML = '';
  createMembers.forEach((name) => {
    const icon = document.createElement('div');
    icon.className =
      'rounded-circle bg-secondary text-white d-flex align-items-center justify-content-center';
    icon.style.width = '40px';
    icon.style.height = '40px';
    icon.textContent = name.slice(0, 2).toUpperCase();
    wrap.appendChild(icon);
  });
  const hidden = el('memberList');
  if (hidden) hidden.value = createMembers.join(', ');
}

function resetCreateGroup() {
  el('createGroupForm')?.reset();
  createMembers = [];
  renderCreateMemberBadges();
  hideSuggestion(el('suggestionBox'));
}

function initCreateGroup() {
  const modalEl = el('createGroupModal');
  if (!modalEl) return;

  attachUserSearch({
    input: el('memberInput'),
    box: el('suggestionBox'),
    exclude: () => createMembers,
  });

  el('addMemberBtn')?.addEventListener('click', () => {
    const input = el('memberInput');
    const name = input.value.trim();
    if (name && !createMembers.includes(name)) {
      createMembers.push(name);
      renderCreateMemberBadges();
      hideSuggestion(el('suggestionBox'));
    } else {
      notify.warning(
        'Invalid or Duplicate Name',
        'Please select a valid name from suggestions or avoid adding the same member again.'
      );
    }
    input.value = '';
  });

  modalEl.addEventListener('hidden.bs.modal', resetCreateGroup);

  el('createGroupForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const groupName = el('groupName')?.value.trim() || '';

    if (!groupName || createMembers.length === 0) {
      notify.warning('Missing Fields', 'Please add at least one member.');
      return;
    }

    try {
      await createGroup(groupName, createMembers);
      hideModal('createGroupModal');
      notify.success('Group Created!', 'Your group was created successfully.');
      await refreshGroups();
    } catch (err) {
      notify.error('Error', err.message || 'Could not create the group.');
    }
  });
}

/* ------------------------------------------------------------------ */
/* Join group                                                          */
/* ------------------------------------------------------------------ */

function initJoinGroup() {
  const modalEl = el('joinGroupModal');
  if (!modalEl) return;

  let available = [];
  attachGroupSearch({
    input: el('groupInput'),
    box: el('groupSuggestionBox2'),
    getGroups: () => available,
  });

  modalEl.addEventListener('shown.bs.modal', async () => {
    try {
      available = await fetchAvailableGroups();
    } catch (err) {
      console.error('Failed to load available groups:', err);
      available = [];
    }
  });

  modalEl.addEventListener('hidden.bs.modal', () => {
    el('joinGroupForm')?.reset();
    selectedJoinGroup = null;
    hideSuggestion(el('groupSuggestionBox2'));
  });

  el('joinGroupForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();

    if (!selectedJoinGroup) {
      const box = el('groupSuggestionBox2');
      if (box) {
        box.innerHTML = '<div class="text-danger p-2">Please select a valid group</div>';
        box.style.display = 'block';
      }
      return;
    }

    try {
      const result = await requestToJoinGroup(selectedJoinGroup.id, user());
      hideModal('joinGroupModal');
      notify.success(
        'Request Sent',
        result?.message || 'Your request to join the group has been sent!'
      );
    } catch (err) {
      notify.error('Error', err.message || 'Something went wrong while sending the request.');
    }
  });
}

/* ------------------------------------------------------------------ */
/* My invitations (received)                                           */
/* ------------------------------------------------------------------ */

async function refreshInvitationsBadge() {
  const badge = el('myInvitationsBadge');
  if (!badge) return;
  try {
    const invitations = await fetchMyInvitations();
    badge.textContent = invitations.length;
    badge.style.display = invitations.length > 0 ? '' : 'none';
  } catch (err) {
    console.error('Failed to refresh invitations badge:', err);
  }
}

function initMyInvitations() {
  el('myInvitationsBtn')?.addEventListener('click', async () => {
    let invitations;
    try {
      invitations = await fetchMyInvitations();
    } catch (err) {
      notify.error('Error', err.message || 'Could not load invitations.');
      return;
    }

    if (invitations.length === 0) {
      notify.info('No Invitations', 'You have no pending group invitations right now.');
      return;
    }

    const rows = invitations
      .map(
        (inv) => `
        <div class="d-flex justify-content-between align-items-center border-bottom py-2">
          <div class="text-start">
            <strong>${escapeHtml(inv.group_name || 'Group')}</strong><br>
            <small class="text-muted">Invited by ${escapeHtml(inv.inviter_username || inv.group_owner || 'owner')}</small>
          </div>
          <div>
            <button class="btn btn-success btn-sm me-1" data-my-invite="accept" data-id="${escapeHtml(inv.invite_id)}">Accept</button>
            <button class="btn btn-danger btn-sm" data-my-invite="reject" data-id="${escapeHtml(inv.invite_id)}">Reject</button>
          </div>
        </div>`
      )
      .join('');

    await Swal.fire({
      title: 'My Invitations',
      html: rows,
      showConfirmButton: false,
      width: 520,
      showCloseButton: true,
      didOpen: () => {
        document.querySelectorAll('[data-my-invite]').forEach((btn) => {
          btn.addEventListener('click', async () => {
            const action = btn.dataset.myInvite;
            try {
              await respondToInvitation(btn.dataset.id, action);
              Swal.close();
              notify.success(
                'Success',
                `Invitation ${action === 'accept' ? 'accepted' : 'rejected'} successfully.`
              );
            } catch (err) {
              notify.error('Error', err.message || 'Could not respond to the invitation.');
            }
            await Promise.all([refreshInvitationsBadge(), refreshGroups()]);
          });
        });
      },
    });
  });
}

/* ------------------------------------------------------------------ */
/* Group details modal                                                 */
/* ------------------------------------------------------------------ */

function setOwnerControls(isOwner) {
  qsAll('.groupDetailOwner').forEach((node) => {
    node.style.display = isOwner ? '' : 'none';
  });
  const input = el('newMemberEmail');
  const addBtn = el('addMemberBtn2');
  const saveBtn = el('groupdetailSubmit');
  if (input) input.style.display = isOwner ? 'block' : 'none';
  if (addBtn) addBtn.style.display = isOwner ? '' : 'none';
  if (saveBtn) saveBtn.style.display = isOwner ? 'inline-block' : 'none';
}

function createMemberPill(name) {
  const pill = document.createElement('div');
  pill.className = 'badge bg-primary d-flex align-items-center gap-2 p-2';

  const label = document.createElement('span');
  label.textContent = name;
  const removeBtn = document.createElement('button');
  removeBtn.type = 'button';
  removeBtn.className = 'btn-close btn-close-white btn-sm';
  removeBtn.setAttribute('aria-label', 'Remove');
  removeBtn.title = 'Remove';
  pill.append(label, removeBtn);

  removeBtn.addEventListener('click', async () => {
    if (!currentGroup) return;
    const { isConfirmed } = await notify.confirm({
      title: 'Are you sure?',
      text: `Remove ${name} from the group?`,
      confirmText: 'Yes, remove',
    });
    if (!isConfirmed) return;

    try {
      const result = await removeGroupMember(currentGroup.id, name);
      pill.remove();
      currentGroup.members = currentGroup.members.filter((m) => m !== name);
      pendingNewMembers = pendingNewMembers.filter((m) => m !== name);
      notify.success('Member Removed', result?.message || `${name} was removed.`);
    } catch (err) {
      notify.error('Error', err.message || 'Failed to remove member.');
    }
  });

  return pill;
}

function renderMemberPills(members) {
  const wrap = el('memberPills');
  if (!wrap) return;
  wrap.innerHTML = '';
  members.forEach((name) => wrap.appendChild(createMemberPill(name)));
}

async function showOwnerInvitations(group) {
  const container = el('invitationButtonContainer');
  if (!container) return;
  container.innerHTML = '';

  let invitations = [];
  try {
    invitations = await fetchPendingInvitations(group.id);
  } catch (err) {
    console.error('Failed to load pending invitations:', err);
  }

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.id = 'invitationBtn';
  btn.className = 'btn btn-info position-relative mb-3';
  btn.innerHTML = `Invitations
    <span class="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger">${invitations.length}</span>`;

  btn.addEventListener('click', () => {
    const html =
      invitations.length > 0
        ? invitations
            .map(
              (inv) => `
            <div class="d-flex justify-content-between align-items-center border-bottom py-2">
              <span>${escapeHtml(inv.invitee_username || inv.inv_name || inv.username || 'Invitation')}</span>
              <span class="badge ${inv.status === 'pending' ? 'bg-warning text-dark' : 'bg-secondary'}">${escapeHtml(inv.status || 'pending')}</span>
            </div>`
            )
            .join('')
        : '<p class="text-muted">No invitations at the moment.</p>';

    Swal.fire({ title: 'Group Invitations', html, confirmButtonText: 'Close', width: 500 });
  });

  container.appendChild(btn);
}

function openGroupDetails(group) {
  currentGroup = { ...group, members: [...group.members] };
  pendingNewMembers = [];

  const title = el('groupDetailsModalLabel');
  if (title) title.textContent = group.name;
  const nameEl = el('groupDetailsName');
  if (nameEl) nameEl.textContent = group.name;

  const container = el('invitationButtonContainer');
  if (container) container.innerHTML = '';

  const isOwner = group.owner === user();
  setOwnerControls(isOwner);
  renderMemberPills(currentGroup.members);

  if (isOwner) showOwnerInvitations(group);

  showModal('groupDetailsModal');
}

function initGroupDetails() {
  const modalEl = el('groupDetailsModal');
  if (!modalEl) return;

  attachUserSearch({
    input: el('newMemberEmail'),
    box: el('memberSuggestionBox'),
    exclude: () =>
      currentGroup ? [...currentGroup.members, ...pendingNewMembers] : pendingNewMembers,
  });

  el('addMemberBtn2')?.addEventListener('click', () => {
    const input = el('newMemberEmail');
    const name = input?.value.trim() || '';
    if (!name || !currentGroup) return;

    if (currentGroup.members.includes(name) || pendingNewMembers.includes(name)) {
      notify.error('Caution', `${name} is already in the group.`);
      return;
    }

    pendingNewMembers.push(name);
    el('memberPills')?.appendChild(createMemberPill(name));
    input.value = '';
  });

  modalEl.addEventListener('hidden.bs.modal', () => {
    document.getElementById('invitationBtn')?.remove();
    const wrap = el('memberPills');
    if (wrap) wrap.innerHTML = '';
    const input = el('newMemberEmail');
    if (input) input.value = '';
    hideSuggestion(el('memberSuggestionBox'));
    pendingNewMembers = [];
    currentGroup = null;
  });

  el('groupDetailsForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!currentGroup) return;

    if (pendingNewMembers.length === 0) {
      notify.info('No Changes', 'No new members added to update.');
      return;
    }

    try {
      await updateGroup(currentGroup.id, {
        name: currentGroup.name,
        members: pendingNewMembers,
      });
      hideModal('groupDetailsModal');
      notify.success('Saved!', 'Group details updated.');
      await refreshGroups();
    } catch (err) {
      notify.error('Failed', err.message || 'Could not update group.');
    }
  });
}

/* ------------------------------------------------------------------ */
/* Entry point                                                         */
/* ------------------------------------------------------------------ */

/** Reload group cards + invitation badge (e.g. after creating an expense in a new group). */
export function refreshGroupsPage() {
  return Promise.all([refreshGroups(), refreshInvitationsBadge()]);
}

export function initGroupsPage() {
  if (initialized) return;
  initialized = true;

  el('joinGroupBtn')?.addEventListener('click', () => showModal('joinGroupModal'));
  el('createGroupBtn')?.addEventListener('click', () => showModal('createGroupModal'));

  initCreateGroup();
  initJoinGroup();
  initMyInvitations();
  initGroupDetails();

  refreshGroups();
  refreshInvitationsBadge();

  // Freshen the list whenever the Groups section becomes visible.
  onSectionShow('groups', () => refreshGroupsPage());
}
