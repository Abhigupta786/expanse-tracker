// Enhanced group invitation UI with better visual feedback
document.addEventListener("DOMContentLoaded", function () {
    // Only run if we're on a page with group details modal
    const groupDetailsModal = document.getElementById('groupDetailsModal');
    if (!groupDetailsModal) return;

    // Clean, enhanced response handler for invitations
    async function enhanceRespondToInvitation(inviteId, action) {
        // Show enhanced loading state
        Swal.fire({
            title: 'Processing...',
            html: `<div class="text-center">
                   <div class="spinner-border text-primary" role="status">
                     <span class="visually-hidden">Loading...</span>
                   </div>
                   <p class="mt-3">Please wait while we ${action === 'approve' ? 'approve' : 'reject'} the invitation...</p>
                 </div>`,
            allowOutsideClick: false,
            didOpen: () => {
                Swal.showLoading();
            }
        });

        try {
            const token = localStorage.getItem('token');
            // Use consistent endpoint: /api/v1/groups/:groupId/invitations/:invitationId
            const response = await fetch(`${baseurl}/api/v1/groups/${currentGroup.id}/invitations/${inviteId}`, {
                method: 'POST',
                headers: {
                    'Authorization': token,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ action: action === 'approve' ? 'approve' : 'reject' })
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.message || result.error || 'Failed to process invitation');
            } else {
                // Show success with animation
                await Swal.fire({
                    title: 'Success!',
                    text: `Invitation ${action === 'approve' ? 'approved' : 'rejected'} successfully.`,
                    icon: 'success',
                    confirmButtonText: 'OK',
                    timer: 1500
                });

                // Refresh the group data after a short delay
                setTimeout(() => {
                    location.reload();
                }, 1600);
            }
        } catch (err) {
            Swal.fire({
                title: 'Error!',
                text: err.message || 'Something went wrong. Please try again.',
                icon: 'error'
            });
        }
    }

    // Enhanced invitation button with tooltip and loading states
    const originalShowInvitations = window.showInvitations;

    window.showInvitations = function(invitations) {
        // Call original function first
        if (typeof originalShowInvitations === 'function') {
            originalShowInvitations(invitations);
        }

        // Then enhance the UI
        enhanceInvitationUI(invitations);
    };

    function enhanceInvitationUI(invitations) {
        const invitationContainer = document.getElementById('invitationButtonContainer');
        if (!invitationContainer) return;

        // Find the invitation button that was just added
        const invitationBtn = invitationContainer.querySelector('#invitationBtn');
        if (!invitationBtn) return;

        // Add tooltip with more details
        if (invitations.length > 0) {
            const tooltipContent = invitations.map(inv =>
                `${inv.inv_name || inv.username || inv.email} invited on ${new Date(inv.created_at).toLocaleDateString()}`
            ).join('\n');

            if (typeof bootstrap !== 'undefined') {
                const tooltip = bootstrap.Tooltip.getInstance(invitationBtn);
                if (tooltip) {
                    tooltip.setContent({ '.tooltip-inner': tooltipContent });
                }
            }
        }

        // Replace the old respondToInvitation with enhanced version
        const originalRespondToInvitation = window.respondToInvitation;
        window.respondToInvitation = enhanceRespondToInvitation;
    }

    // Override the original respondToInvitation with enhanced version
    if (typeof window.respondToInvitation === 'function') {
        const originalRespondToInvitation = window.respondToInvitation;
        window.respondToInvitation = enhanceRespondToInvitation;
    }
});

// Also enhance the group cards to show pending invitation counts more prominently
document.addEventListener("DOMContentLoaded", function () {
    // Enhance the renderGroupCards function in group.js
    const originalRenderGroupCards = window.renderGroupCards;

    if (typeof originalRenderGroupCards === 'function') {
        window.renderGroupCards = function(groups) {
            const container = document.getElementById('group-cards-container');
            if (!container) return;

            container.innerHTML = '';

            groups.forEach(group => {
                const card = document.createElement('div');
                card.className = 'col-md-4 col-sm-6';

                const membersStr = group.members.join(', ');
                const displayedMembers = membersStr.length > 30 ? membersStr.slice(0, 30) + '...' : membersStr;

                // Enhanced badge with pulsing animation for pending invitations
                const badgeHTML = group.groupOwner===currentUser && group.invitations && group.invitations.length > 0 ? `
                <span class="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger pulse-animation"
                      style="font-size: 0.7rem; transform: translate(-50%, 50%); animation: pulse 2s infinite;">
                    ${group.invitations.length}
                </span>` : '';

                // Add invitation icon if there are pending invitations
                const invitationIcon = group.groupOwner===currentUser && group.invitations && group.invitations.length > 0 ? `
                <i class="bi bi-envelope position-absolute top-0 start-0 translate-middle"
                   style="font-size: 1.2rem; color: #dc3545; transform: translate(50%, -50%);"></i>` : '';

                card.innerHTML = `
                <div class="group-card ${group.cardClass} position-relative p-3">
                    <div class="icon-container position-relative">
                        <i class="${group.icon}" style="font-size: 4rem;color:black;"></i>
                        ${badgeHTML}
                        ${invitationIcon}
                    </div>
                    <h5 class="mt-2">${group.groupName}</h5>
                    <p>Involved: ${displayedMembers}</p>
                    <button class="btn btn-outline-dark btn-sm" data-group-id="${group.id}">View Details</button>
                </div>
            `;

                card.querySelector('button').addEventListener('click', () => openGroupModal(group));
                container.appendChild(card);
            });

            // Add CSS for pulse animation if not already present
            if (!document.getElementById('pulse-animation-style')) {
                const style = document.createElement('style');
                style.id = 'pulse-animation-style';
                style.textContent = `
                @keyframes pulse {
                    0% { box-shadow: 0 0 0 0 rgba(220, 53, 69, 0.4); }
                    70% { box-shadow: 0 0 0 10px rgba(220, 53, 69, 0); }
                    100% { box-shadow: 0 0 0 0 rgba(220, 53, 69, 0); }
                }
                .pulse-animation {
                    animation: pulse 2s infinite;
                }
                `;
                document.head.appendChild(style);
            }
        };
    }
});