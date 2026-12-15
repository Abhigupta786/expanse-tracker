/**
 * Group service — consolidated from legacy group.js (1,078 lines) and
 * group-enhancement.js. All network calls go through core/http.js.
 */

import { apiFetch } from '../core/http.js';

const GROUP_ICON = 'bi-cash-coin';
const CARD_CLASSES = ['card-family', 'card-friends', 'card-work', 'card-gym'];

/**
 * Normalize a raw API group into the shape the UI uses.
 * The API has returned a few field variants over time (owner/groupOwner,
 * pendingInvitations count vs invitations array); accept all of them.
 */
export function normalizeGroup(group, index = 0) {
  const members = Array.isArray(group.members)
    ? group.members.map((m) => (typeof m === 'string' ? m : m.name || m.username || String(m)))
    : [];

  const pending =
    typeof group.pendingInvitations === 'number'
      ? group.pendingInvitations
      : Array.isArray(group.invitations)
        ? group.invitations.length
        : 0;

  return {
    ...group,
    id: group.id || group._id,
    name: group.name || group.groupName || 'Untitled group',
    members,
    owner: group.owner || group.groupOwner || null,
    pendingInvitations: pending,
    icon: GROUP_ICON,
    cardClass: CARD_CLASSES[index % CARD_CLASSES.length],
  };
}

/** GET /api/v1/groups/ — groups the current user belongs to. */
export async function fetchMyGroups() {
  const data = await apiFetch('/api/v1/groups/');
  const groups = data?.data?.groups || [];
  return groups.map((g, i) => normalizeGroup(g, i));
}

/** GET /api/v1/groups/available — groups the user can request to join. */
export async function fetchAvailableGroups() {
  const data = await apiFetch('/api/v1/groups/available');
  const groups = data?.data?.groups || [];
  return groups.map((g, i) => normalizeGroup(g, i));
}

/** POST /api/v1/groups/ — create a group with initial members. */
export async function createGroup(name, members) {
  return apiFetch('/api/v1/groups/', {
    method: 'POST',
    body: { name, members },
  });
}

/** POST /api/v1/groups/:id/join-requests — ask to join a group. */
export async function requestToJoinGroup(groupId, username) {
  return apiFetch(`/api/v1/groups/${groupId}/join-requests`, {
    method: 'POST',
    body: { user: username },
  });
}

/** PUT /api/v1/groups/:id — update group (name + additional members). */
export async function updateGroup(groupId, { name, members }) {
  return apiFetch(`/api/v1/groups/${groupId}`, {
    method: 'PUT',
    body: { name, members },
  });
}

/** DELETE /api/v1/groups/:id/members/:name — remove a member. */
export async function removeGroupMember(groupId, memberName) {
  return apiFetch(`/api/v1/groups/${groupId}/members/${encodeURIComponent(memberName)}`, {
    method: 'DELETE',
  });
}

/** GET /api/v1/groups/invitations/my-invitations — received invitations. */
export async function fetchMyInvitations() {
  const data = await apiFetch('/api/v1/groups/invitations/my-invitations');
  return data?.data?.invitations || [];
}

/** GET /api/v1/groups/:id/invitations/pending — invitations sent by the owner. */
export async function fetchPendingInvitations(groupId) {
  const data = await apiFetch(`/api/v1/groups/${groupId}/invitations/pending`);
  return data?.data?.invitations || [];
}

/** POST /api/v1/groups/invitations/:inviteId/:action (accept | reject). */
export async function respondToInvitation(inviteId, action) {
  return apiFetch(`/api/v1/groups/invitations/${inviteId}/${action}`, {
    method: 'POST',
  });
}

/** GET /api/v1/users/search?q= — username autocomplete source. */
export async function searchUsers(query) {
  const data = await apiFetch(`/api/v1/users/search?q=${encodeURIComponent(query)}`);
  return (data?.data?.users || []).map((u) => u.username).filter(Boolean);
}

/**
 * GET /api/v1/groups/search?q= — resolve a group by (partial) name.
 * Used by the expense modal to load members for a custom split.
 * Returns normalized groups; empty array on no match / lookup failure.
 */
export async function searchGroupsByName(query) {
  const data = await apiFetch(`/api/v1/groups/search?q=${encodeURIComponent(query)}`);
  const payload = data?.data ?? data;
  const list = payload?.groups || (Array.isArray(payload) ? payload : []);
  return list.map((g, i) => normalizeGroup(g, i));
}
