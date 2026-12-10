// Ensure baseurl/token available even if api.js not loaded yet
if (typeof baseurl === 'undefined') window.baseurl = "http://localhost:5000";
if (typeof token === 'undefined') {
    try { window.token = localStorage.getItem('token'); } catch(e) { window.token = null; }
}
// Enhanced expense creation with custom split functionality
document.addEventListener("DOMContentLoaded", function () {
    // Only run if we're on the page with the add expense modal
    const addExpenseModal = document.getElementById('addExpenseModal');
    if (!addExpenseModal) return;

    // State for tracking split method and member amounts
    let splitMethod = 'equal'; // 'equal', 'amount', 'percentage'
    let memberAmounts = {}; // {memberName: amount}
    let groupMembers = []; // Will be populated when group is selected

    // Update the add expense modal to include split options
    function enhanceAddExpenseModal() {
        const modalBody = addExpenseModal.querySelector('.modal-body');

        // Add split method selector after the group selector
        const groupField = modalBody.querySelector('label[for="expenseGroupInput"]');
        const groupInputEl = document.getElementById('expenseGroupInput');
        if (groupField && groupInputEl) {
            const splitContainer = document.createElement('div');
            splitContainer.className = 'mb-3';
            splitContainer.innerHTML = `
                <label for="splitMethod" class="form-label">Split Method</label>
                <select class="form-select" id="splitMethod">
                    <option value="equal">Split Equally</option>
                    <option value="amount">Custom Amounts</option>
                    <option value="percentage">Custom Percentages</option>
                </select>
                <small class="text-muted">Choose how to split the expense among group members</small>
            `;
            const groupFieldContainer = groupField.parentElement;

            if (groupFieldContainer && groupFieldContainer.parentNode) {
                groupFieldContainer.insertAdjacentElement(
                    'afterend',
                    splitContainer
                );
            }

            // Add member amounts container (initially hidden)
            const memberAmountsContainer = document.createElement('div');
            memberAmountsContainer.id = 'memberAmountsContainer';
            memberAmountsContainer.className = 'mb-3';
            memberAmountsContainer.style.display = 'none';
            memberAmountsContainer.innerHTML = `
                <label class="form-label">Member Amounts</label>
                <div id="memberAmountsFields"></div>
                <small class="text-muted">Enter amounts for each member</small>
            `;
            splitContainer.parentNode.insertBefore(memberAmountsContainer, splitContainer.nextSibling);

            // Add event listener for split method changes
            document.getElementById('splitMethod').addEventListener('change', function(e) {
                splitMethod = e.target.value;
                // If group is already typed but members missing, try fetching immediately
                const groupName = document.getElementById('expenseGroupInput').value.trim();
                if (groupName && groupMembers.length === 0 && splitMethod !== 'equal') {
                    fetch((typeof baseurl !== 'undefined' ? baseurl : "http://localhost:5000") + `/api/v1/groups/search?q=${encodeURIComponent(groupName)}`, {
                        headers: { 'Authorization': (typeof token !== 'undefined' ? token : (localStorage.getItem('token') || '')) }
                    }).then(r => r.ok ? r.json() : Promise.reject()).then(resp => {
                        const data = resp.data || resp;
                        const groups = data.groups || (Array.isArray(data) ? data : []);
                        // Try first matching group
                        let members = [];
                        if (groups.length > 0 && groups[0].members) members = groups[0].members;
                        else if (groups.length > 0 && groups[0].name === groupName) members = groups[0].members || [];
                        else if (data.members) members = data.members;
                        groupMembers = members;
                        updateMemberAmountsFields();
                    }).catch(() => { groupMembers = []; updateMemberAmountsFields(); });
                } else {
                    updateMemberAmountsFields();
                }
            });
        }

        // Modify the form submit handler to handle custom splits
        const form = document.getElementById('addExpenseForm');
        //form.removeEventListener('submit', formSubmitHandler); // Remove existing if any
        form.addEventListener('submit', enhancedFormSubmitHandler);
    }

    // Update member amounts fields based on selected group and split method
    function updateMemberAmountsFields() {
        const container = document.getElementById('memberAmountsFields');
        if (!container) return;

        container.innerHTML = '';

        if (splitMethod === 'equal') {
            document.getElementById('memberAmountsContainer').style.display = 'none';
            return;
        }

        document.getElementById('memberAmountsContainer').style.display = 'block';
        container.innerHTML = '';

        if (groupMembers.length === 0) {
            container.innerHTML = '<div class="text-muted small">Select/type a group above to load members for split</div>';
            // Auto-fetch based on current group input
            const groupName = document.getElementById('expenseGroupInput')?.value?.trim();
            if (groupName) {
                fetch((typeof baseurl !== 'undefined' ? baseurl : "http://localhost:5000") + `/api/v1/groups/search?q=${encodeURIComponent(groupName)}`, {
                    headers: { 'Authorization': (typeof token !== 'undefined' ? token : (localStorage.getItem('token') || '')) }
                }).then(r => r.json()).then(data => {
                    if (Array.isArray(data) && data.length > 0 && data[0].members) groupMembers = data[0].members || [];
                    else if (data.members) groupMembers = data.members || [];
                    else if (data.data && data.data.members) groupMembers = data.data.members || [];
                    else if (Array.isArray(data)) groupMembers = data;
                    else if (data.data && Array.isArray(data.data)) groupMembers = data.data;
                    else groupMembers = [];
                    updateMemberAmountsFields();
                }).catch(() => { groupMembers = []; updateMemberAmountsFields(); });
            }
            return;
        }

        groupMembers.forEach(member => {
            const fieldDiv = document.createElement('div');
            fieldDiv.className = 'input-group mb-2';

            const label = document.createElement('span');
            label.className = 'input-group-text';
            label.textContent = member;

            const input = document.createElement('input');
            input.type = 'number';
            input.className = 'form-control';
            input.placeholder = splitMethod === 'amount' ? 'Amount (₹)' : 'Percentage (%)';
            input.min = '0';
            input.step = splitMethod === 'amount' ? '0.01' : '0.1';
            input.value = memberAmounts[member] || '';

            input.addEventListener('change', function(e) {
                const value = parseFloat(e.target.value);
                if (!isNaN(value) && value >= 0) {
                    memberAmounts[member] = value;
                } else {
                    delete memberAmounts[member];
                }
                validateCustomSplit();
            });

            fieldDiv.appendChild(label);
            fieldDiv.appendChild(input);
            container.appendChild(fieldDiv);
        });
    }

    // Validate that custom splits are correct
    function validateCustomSplit() {
        if (splitMethod === 'equal') return true;

        const amounts = Object.values(memberAmounts);
        if (amounts.length !== groupMembers.length) return false;

        if (splitMethod === 'amount') {
            const total = amounts.reduce((sum, val) => sum + val, 0);
            const expenseAmount = parseFloat(document.getElementById('expenseAmount').value) || 0;
            if (total < expenseAmount - 0.01 || total > expenseAmount + 0.01) return false;
            return true;
        } else if (splitMethod === 'percentage') {
            const total = amounts.reduce((sum, val) => sum + val, 0);
            return Math.abs(total - 100) < 0.1; // Allow small floating point difference
        }

        return false;
    }

    // Enhanced form submit handler
    
        async function enhancedFormSubmitHandler(e) {
            e.preventDefault();
        
            const title = document.getElementById('expenseTitle').value.trim();
            const amountStr = document.getElementById('expenseAmount').value;
            const amount = parseFloat(amountStr);
            const groupInput = document.getElementById('expenseGroupInput').value.trim();
        
            if (!title || !amountStr || !groupInput) {
                Swal.fire('Error', 'Please fill in all required fields', 'error');
                return;
            }
        
            if (!Number.isFinite(amount) || amount <= 0) {
                Swal.fire('Error', 'Amount must be greater than zero', 'error');
                return;
            }
        
            // Validate custom splits if applicable
            if (splitMethod !== 'equal' && !validateCustomSplit()) {
                let message = '';
        
                if (splitMethod === 'amount') {
                    message = 'The sum of member amounts must equal the total expense amount';
                } else if (splitMethod === 'percentage') {
                    message = 'The sum of member percentages must equal 100%';
                }
        
                Swal.fire('Error', message, 'error');
                return;
            }
        
            // Prepare shares according to the backend schema
            let shares = null;
        
            if (splitMethod !== 'equal' && groupMembers.length > 0) {
                shares = [];
        
                if (splitMethod === 'amount') {
                    groupMembers.forEach(member => {
                        shares.push({
                            member: member,
                            amount: parseFloat(memberAmounts[member] || 0)
                        });
                    });
                } else if (splitMethod === 'percentage') {
                    groupMembers.forEach(member => {
                        const percentage = parseFloat(memberAmounts[member] || 0);
                        const shareAmount = (percentage / 100) * amount;
        
                        shares.push({
                            member: member,
                            amount: parseFloat(shareAmount.toFixed(2))
                        });
                    });
        
                    // Adjust rounding difference
                    const totalShareAmount = shares.reduce(
                        (sum, share) => sum + share.amount,
                        0
                    );
        
                    const difference = parseFloat(
                        (amount - totalShareAmount).toFixed(2)
                    );
        
                    if (Math.abs(difference) > 0 && shares.length > 0) {
                        shares[0].amount = parseFloat(
                            (shares[0].amount + difference).toFixed(2)
                        );
                    }
                }
            }
        
            // Backend requires paid_by; use the authenticated username.
            // Replace this fallback with your actual logged-in username variable
            // if your application uses a different variable.
            const paidBy =currentUser;
            if (!paidBy) {
                Swal.fire('Error', 'Unable to identify the logged-in user', 'error');
                return;
            }
        
            const loadingModal = showLoading('Creating expense...');
        
            try {
                const response = await fetch(
                    `${typeof baseurl !== 'undefined' ? baseurl : 'http://localhost:5000'}/api/v1/expenses/`,
                    {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                            'Authorization':
                                typeof token !== 'undefined'
                                    ? token
                                    : (localStorage.getItem('token') || '')
                        },
                        body: JSON.stringify({
                            title: title,
                            amount: amount,
                            groupName: groupInput,
                            paid_by: paidBy,
                            shares: shares
                        })
                    }
                );
        
                const result = await response.json();
        
                if (!response.ok) {
                    Swal.fire(
                        'Error',
                        result.message ||
                            result.error ||
                            result.errors?.join(', ') ||
                            'Could not add expense',
                        'error'
                    );
                    return;
                }
        
                const modalElement = document.getElementById('addExpenseModal');
                const modalInstance = bootstrap.Modal.getInstance(modalElement);
        
                if (modalInstance) {
                    modalInstance.hide();
                }
        
                await Swal.fire(
                    'Success',
                    result.message || 'Expense added successfully!',
                    'success'
                );
        
                window.location.reload();
        
            } catch (err) {
                console.error('Error creating expense:', err);
        
                Swal.fire(
                    'Error',
                    err.message || 'Something went wrong! Try again.',
                    'error'
                );
        
            } finally {
                hideLoading(loadingModal);
            }
        }

    // Helper functions for loading/spinner (reuse from existing code)
    function showLoading(message = "Loading...") {
        const loadingModalEl = document.getElementById('loadingModal');
        loadingModalEl.querySelector('p').textContent = message;
        const loadingModal = new bootstrap.Modal(loadingModalEl, {
            backdrop: 'static',
            keyboard: false
        });
        loadingModal.show();
        return loadingModal;
    }

    function hideLoading(loadingModalInstance) {
        if (loadingModalInstance) {
            loadingModalInstance.hide();
        }
    }

    // Initialize the enhancement when the modal is shown
    addExpenseModal.addEventListener('show.bs.modal', async () => {
        // Reset state
        splitMethod = 'equal';
        memberAmounts = {};

        // Get group members for the currently selected/entered group
        const groupInput = document.getElementById('expenseGroupInput');
        const groupName = groupInput.value.trim();

        if (groupName) {
            try {
                const res = await fetch(baseurl + `/api/v1/groups/search?q=${encodeURIComponent(groupName)}`, {
                    headers: { 'Authorization': (typeof token !== 'undefined' ? token : (localStorage.getItem('token') || '')) }
                });

                if (res.ok) {
                    const resp = await res.json();
                    const data = resp.data || resp;
                    const groups = data.groups || (Array.isArray(data) ? data : []);
                    let members = [];
                    if (groups.length > 0 && groups[0].members) members = groups[0].members;
                    else if (groups.length > 0 && groups[0].name === groupName) members = groups[0].members || [];
                    else if (data.members) members = data.members;
                    groupMembers = members;
                    document.getElementById('splitMethod').value = 'equal';
                    updateMemberAmountsFields();
                }
            } catch (err) {
                console.warn('Could not fetch group members:', err);
                groupMembers = [];
            }
        }

        // Update member amounts when group input changes
        groupInput.removeEventListener('input', groupInputHandler);
        groupInput.addEventListener('input', groupInputHandler);
    });

    async function groupInputHandler() {
        const groupName = this.value.trim();
        if (groupName) {
            try {
                const res = await fetch(baseurl + `/api/v1/groups/search?q=${encodeURIComponent(groupName)}`, {
                    headers: { 'Authorization': (typeof token !== 'undefined' ? token : (localStorage.getItem('token') || '')) }
                });

                if (res.ok) {
                    const resp = await res.json();
                    const data = resp.data || resp;
                    const groups = data.groups || (Array.isArray(data) ? data : []);
                    let members = [];
                    if (groups.length > 0 && groups[0].members) members = groups[0].members;
                    else if (groups.length > 0 && groups[0].name === groupName) members = groups[0].members || [];
                    else if (data.members) members = data.members;
                    groupMembers = members;
                    updateMemberAmountsFields();
                } else {
                    groupMembers = [];
                    updateMemberAmountsFields();
                }
            } catch (err) {
                console.warn('Could not fetch group members:', err);
                groupMembers = [];
                updateMemberAmountsFields();
            }
        } else {
            groupMembers = [];
            updateMemberAmountsFields();
        }
    }

    // Clean up when modal is hidden
    addExpenseModal.addEventListener('hidden.bs.modal', () => {
        // Reset form
        document.getElementById('addExpenseForm').reset();
        splitMethod = 'equal';
        memberAmounts = {};
        groupMembers = [];

        // Remove custom split fields if they exist
        const container = document.getElementById('memberAmountsContainer');
        if (container) {
            container.style.display = 'none';
        }

        // Remove event listeners to prevent duplicates
        const groupInput = document.getElementById('expenseGroupInput');
        groupInput.removeEventListener('input', groupInputHandler);
    });

    // Initial enhancement
    enhanceAddExpenseModal();
});

// Helper function to get group members (would need backend API)
// This assumes there's an endpoint like GET /group/{groupName}/members
// If not exists, we'd need to create it or use existing group data