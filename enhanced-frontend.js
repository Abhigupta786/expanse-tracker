// Enhanced Frontend Code with Industry Standards
// Comprehensive improvements for production-ready expense tracker

const ENHANCED_CONFIG = {
    // API Configuration
    api: {
        baseUrl: window.BASE_URL || "https://expanse-tracker-api-a7b4.onrender.com",
        endpoints: {
            auth: {
                login: '/api/v1/auth/login',
                signup: '/api/v1/auth/signup'
            },
            users: {
                fetchAllNames: '/api/v1/users/fetchAllNames'
            },
            groups: {
                create: '/api/v1/groups/',
                fetch: '/api/v1/groups/',
                available: '/api/v1/groups/available',
                joinRequests: '/api/v1/groups/join-requests',
                details: '/api/v1/groups/',
                update: '/api/v1/groups/',
                members: '/api/v1/groups/',
                invitations: '/api/v1/groups/',
                search: '/api/v1/groups/search'
            },
            expenses: {
                create: '/api/v1/expenses/',
                myExpenses: '/api/v1/expenses/my-expenses',
                details: '/api/v1/expenses/'
            },
            invitations: {
                respond: '/api/v1/group-invitation/'
            },
            payments: {
                payables: '/api/v1/my-payables',
                receivings: '/api/v1/my-receivings'
            }
        }
    },

    // UI Configuration
    ui: {
        modal: {
            backdrop: 'static',
            keyboard: false,
            animation: true,
            className: 'modal fade'
        },
        notifications: {
            success: {
                title: 'Success!',
                timer: 2000,
                showConfirmButton: false,
                icon: 'success'
            },
            error: {
                title: 'Error!',
                icon: 'error'
            },
            warning: {
                title: 'Warning!',
                icon: 'warning'
            }
        },
        pagination: {
            expensesPerPage: 9,
            verticalItemsPerPage: 10
        }
    }
};

// Enhanced Error Handling Class
class ApiError extends Error {
    constructor(message, status = 0, data = null) {
        super(message);
        this.name = 'ApiError';
        this.status = status;
        this.data = data;
    }
}

// Enhanced API Service Class
class ApiService {
    constructor(baseUrl) {
        this.baseUrl = baseUrl;
        this.defaultHeaders = {
            'Content-Type': 'application/json'
        };
    }

    async request(endpoint, options = {}) {
        const url = `${this.baseUrl}${endpoint}`;
        const config = {
            headers: { ...this.defaultHeaders, ...options.headers },
            ...options
        };

        try {
            const response = await fetch(url, config);

            // Handle non-OK responses
            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                throw new ApiError(
                    errorData.message || errorData.error || `HTTP ${response.status}`,
                    response.status,
                    errorData
                );
            }

            // Handle empty responses
            const contentType = response.headers.get('content-type');
            if (contentType && contentType.includes('application/json')) {
                return await response.json();
            } else {
                return { message: 'Operation completed successfully' };
            }
        } catch (error) {
            if (error instanceof ApiError) {
                throw error;
            }
            throw new ApiError('Network error or server not reachable', 0, { originalError: error });
        }
    }

    async get(endpoint, options = {}) {
        return this.request(endpoint, {
            method: 'GET',
            ...options
        });
    }

    async post(endpoint, data = {}, options = {}) {
        return this.request(endpoint, {
            method: 'POST',
            body: JSON.stringify(data),
            ...options
        });
    }

    async put(endpoint, data = {}, options = {}) {
        return this.request(endpoint, {
            method: 'PUT',
            body: JSON.stringify(data),
            ...options
        });
    }

    async delete(endpoint, options = {}) {
        return this.request(endpoint, {
            method: 'DELETE',
            ...options
        });
    }
}

// Enhanced Token Management
class TokenManager {
    static getToken() {
        return localStorage.getItem('token');
    }

    static setToken(token) {
        if (token && typeof token === 'string') {
            localStorage.setItem('token', token);
        }
    }

    static removeToken() {
        localStorage.removeItem('token');
    }

    static isTokenExpired(token) {
        if (!token) return true;

        try {
            const payload = JSON.parse(atob(token.split('.')[1]));
            const exp = payload.exp;
            const now = Math.floor(Date.now() / 1000);
            return exp < now;
        } catch (e) {
            return true;
        }
    }

    static validateTokenOrRedirect(redirectUrl = '/login') {
        const token = this.getToken();

        if (!token || this.isTokenExpired(token)) {
            Swal.fire({
                icon: 'warning',
                title: 'Session Expired',
                text: 'Please log in again.',
                confirmButtonText: 'OK'
            }).then(() => {
                this.removeToken();
                window.location.href = redirectUrl;
            });
            return false;
        }
        return true;
    }
}

// Enhanced Notification Manager
class NotificationManager {
    static show(config) {
        const defaultConfig = {
            title: '',
            text: '',
            icon: 'info',
            timer: 3000,
            showConfirmButton: true
        };

        const options = { ...defaultConfig, ...config };
        return Swal.fire(options);
    }

    static success(title, text, timer = ENHANCED_CONFIG.ui.notifications.success.timer) {
        return this.show({
            icon: 'success',
            title,
            text,
            timer,
            showConfirmButton: ENHANCED_CONFIG.ui.notifications.success.showConfirmButton
        });
    }

    static error(title, text) {
        return this.show({
            icon: 'error',
            title,
            text,
            timer: 5000
        });
    }

    static warning(title, text) {
        return this.show({
            icon: 'warning',
            title,
            text
        });
    }
}

// Enhanced Validation Class
class InputValidator {
    static patterns = {
        groupName: /^[a-zA-Z0-9\s-]+$/,
        username: /^[a-zA-Z0-9_]{3,20}$/,
        email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
        password: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/
    };

    static validate(patternName, value, customMessage = null) {
        const pattern = this.patterns[patternName];
        if (!pattern) return true; // No pattern to validate

        if (!value || typeof value !== 'string') {
            throw new Error(customMessage || 'Value is required');
        }

        if (!pattern.test(value)) {
            throw new Error(customMessage || `Invalid format for ${patternName}`);
        }

        return true;
    }

    static validateGroupName(name) {
        if (!name || typeof name !== 'string') {
            throw new Error('Group name is required');
        }
        if (name.length < 2) {
            throw new Error('Group name must be at least 2 characters');
        }
        if (name.length > 50) {
            throw new Error('Group name must not exceed 50 characters');
        }
        this.validate('groupName', name, 'Group name can only contain letters, numbers, spaces, and hyphens');
        return true;
    }

    static validateExpenseAmount(amount) {
        const numAmount = parseFloat(amount);
        if (isNaN(numAmount)) {
            throw new Error('Please enter a valid amount');
        }
        if (numAmount < 0.01) {
            throw new Error('Amount must be greater than zero');
        }
        if (numAmount > 1000000) {
            throw new Error('Amount cannot exceed ₹1,000,000');
        }
        return numAmount;
    }

    static validateExpenseTitle(title) {
        if (!title || typeof title !== 'string') {
            throw new Error('Expense title is required');
        }
        if (title.length < 1) {
            throw new Error('Please enter a valid title');
        }
        if (title.length > 200) {
            throw new Error('Title must not exceed 200 characters');
        }
        return true;
    }
}

// Enhanced Modal Manager
class ModalManager {
    static instances = new Map();

    static show(modalId, options = {}) {
        const modal = document.getElementById(modalId);
        if (!modal) {
            console.error(`Modal with ID '${modalId}' not found`);
            return null;
        }

        const instance = bootstrap.Modal.getOrCreateInstance(modal);

        // Store instance for later use
        this.instances.set(modalId, instance);

        // Apply options
        const config = {
            backdrop: ENHANCED_CONFIG.ui.modal.backdrop,
            keyboard: ENHANCED_CONFIG.ui.modal.keyboard,
            ...options
        };

        if (config.backdrop !== undefined) instance._backdrop = config.backdrop;
        if (config.keyboard !== undefined) instance._keyboard = config.keyboard;

        instance.show();
        return instance;
    }

    static hide(modalId) {
        const modal = document.getElementById(modalId);
        if (modal) {
            const instance = bootstrap.Modal.getInstance(modal);
            if (instance) instance.hide();
        }
    }

    static getInstance(modalId) {
        return this.instances.get(modalId);
    }
}

// Enhanced Loading Manager
class LoadingManager {
    static show(message = 'Loading...', modalId = 'loadingModal') {
        const modal = document.getElementById(modalId);
        if (!modal) return null;

        const messageElement = modal.querySelector('p');
        if (messageElement) {
            messageElement.textContent = message;
        }

        const instance = bootstrap.Modal.getOrCreateInstance(modal);
        instance.show();
        return instance;
    }

    static hide(modalInstance) {
        if (modalInstance) {
            modalInstance.hide();
        }
    }
}

// Enhanced Suggestion Input Handler
class SuggestionInputHandler {
    constructor(options) {
        this.inputId = options.inputId;
        this.boxId = options.boxId;
        this.dataList = options.dataList || [];
        this.onSelect = options.onSelect || (() => {});
        this.input = null;
        this.suggestionBox = null;
        this.initialize();
    }

    initialize() {
        this.input = document.getElementById(this.inputId);
        this.suggestionBox = document.getElementById(this.boxId);

        if (!this.input || !this.suggestionBox) {
            console.error(`Input or suggestion box not found for ${this.inputId} / ${this.boxId}`);
            return;
        }

        this.setupInputListener();
        this.setupClickOutsideListener();
    }

    setupInputListener() {
        const handleInput = () => {
            const query = this.input.value.trim().toLowerCase();
            const filtered = this.dataList.filter(item =>
                item.name && item.name.toLowerCase().includes(query)
            );

            if (filtered.length === 0) {
                this.suggestionBox.innerHTML = `<div class="text-danger p-2">No matches found</div>`;
                this.suggestionBox.style.display = 'block';
                return;
            }

            this.suggestionBox.innerHTML = '';
            filtered.forEach(item => {
                const option = document.createElement('div');
                option.className = 'p-2 border-bottom suggestion-option';
                option.style.cursor = 'pointer';
                option.textContent = item.name;
                option.addEventListener('click', () => {
                    this.input.value = item.name;
                    this.suggestionBox.innerHTML = '';
                    this.suggestionBox.style.display = 'none';
                    if (typeof this.onSelect === 'function') {
                        this.onSelect(item);
                    }
                });
                this.suggestionBox.appendChild(option);
            });

            this.suggestionBox.style.display = 'block';
        };

        this.input.addEventListener('input', handleInput);
    }

    setupClickOutsideListener() {
        const handleClick = (e) => {
            if (!this.input.contains(e.target) && !this.suggestionBox.contains(e.target)) {
                this.suggestionBox.style.display = 'none';
            }
        };

        document.addEventListener('click', handleClick);
    }
}

// Enhanced Expense Management
class ExpenseManager {
    constructor(apiService, token) {
        this.apiService = apiService;
        this.token = token;
        this.currentGroup = null;
        this.groupMembers = [];
        this.splitMethod = 'equal';
        this.memberAmounts = {};
    }

    async initializeExpenseModal() {
        this.setupSplitMethodListener();
        this.setupGroupInputListener();
        this.setupExpenseFormListener();
    }

    setupSplitMethodListener() {
        const splitMethodInput = document.getElementById('splitMethod');
        if (splitMethodInput) {
            splitMethodInput.addEventListener('change', (e) => {
                this.splitMethod = e.target.value;
                this.updateMemberAmountsFields();
            });
        }
    }

    setupGroupInputListener() {
        const groupInput = document.getElementById('expenseGroupInput');
        if (groupInput) {
            groupInput.addEventListener('input', async (e) => {
                await this.handleGroupInputChange(e.target.value);
            });
        }
    }

    setupExpenseFormListener() {
        const form = document.getElementById('addExpenseForm');
        if (form) {
            form.addEventListener('submit', async (e) => {
                e.preventDefault();
                await this.handleExpenseSubmit();
            });
        }
    }

    async handleGroupInputChange(groupName) {
        if (!groupName) {
            this.groupMembers = [];
            this.updateMemberAmountsFields();
            return;
        }

        try {
            const response = await this.apiService.get(
                `/api/v1/groups/search?q=${encodeURIComponent(groupName)}`
            );

            if (response.data && response.data.length > 0 && response.data[0].members) {
                this.groupMembers = response.data[0].members || [];
            } else {
                this.groupMembers = [];
            }

            this.updateMemberAmountsFields();
        } catch (error) {
            console.error('Failed to fetch group members:', error);
            this.groupMembers = [];
            NotificationManager.error('Error', 'Failed to fetch group members');
        }
    }

    updateMemberAmountsFields() {
        const container = document.getElementById('memberAmountsFields');
        const memberAmountsContainer = document.getElementById('memberAmountsContainer');

        if (!container) return;

        container.innerHTML = '';

        if (this.splitMethod === 'equal' || this.groupMembers.length === 0) {
            if (memberAmountsContainer) {
                memberAmountsContainer.style.display = 'none';
            }
            return;
        }

        if (memberAmountsContainer) {
            memberAmountsContainer.style.display = 'block';
        }

        this.groupMembers.forEach(member => {
            const fieldDiv = document.createElement('div');
            fieldDiv.className = 'input-group mb-2';

            const label = document.createElement('span');
            label.className = 'input-group-text';
            label.textContent = member;

            const input = document.createElement('input');
            input.type = 'number';
            input.className = 'form-control';
            input.placeholder = this.splitMethod === 'amount' ? 'Amount (₹)' : 'Percentage (%)';
            input.min = '0';
            input.step = this.splitMethod === 'amount' ? '0.01' : '0.1';
            input.value = this.memberAmounts[member] || '';

            input.addEventListener('change', (e) => {
                const value = parseFloat(e.target.value);
                if (!isNaN(value) && value >= 0) {
                    this.memberAmounts[member] = value;
                } else {
                    delete this.memberAmounts[member];
                }
                this.validateCustomSplit();
            });

            fieldDiv.appendChild(label);
            fieldDiv.appendChild(input);
            container.appendChild(fieldDiv);
        });
    }

    validateCustomSplit() {
        if (this.splitMethod === 'equal') return true;

        const amounts = Object.values(this.memberAmounts);
        if (amounts.length !== this.groupMembers.length) return false;

        const expenseAmount = parseFloat(document.getElementById('expenseAmount').value) || 0;

        if (this.splitMethod === 'amount') {
            const total = amounts.reduce((sum, val) => sum + val, 0);
            return Math.abs(total - expenseAmount) < 0.01;
        } else if (this.splitMethod === 'percentage') {
            const total = amounts.reduce((sum, val) => sum + val, 0);
            return Math.abs(total - 100) < 0.1;
        }

        return false;
    }

    async handleExpenseSubmit() {
        const title = document.getElementById('expenseTitle').value.trim();
        const amountStr = document.getElementById('expenseAmount').value;
        const amount = parseFloat(amountStr);
        const groupInput = document.getElementById('expenseGroupInput').value.trim();

        // Validation
        if (!title || !amountStr || !groupInput) {
            NotificationManager.error('Error', 'Please fill in all required fields');
            return;
        }

        if (amount <= 0) {
            NotificationManager.error('Error', 'Amount must be greater than zero');
            return;
        }

        if (this.splitMethod !== 'equal' && !this.validateCustomSplit()) {
            let message = '';
            if (this.splitMethod === 'amount') {
                message = 'The sum of member amounts must equal the total expense amount';
            } else if (this.splitMethod === 'percentage') {
                message = 'The sum of member percentages must equal 100%';
            }
            NotificationManager.error('Error', message);
            return;
        }

        // Prepare shares array
        let shares = null;
        if (this.splitMethod !== 'equal' && this.groupMembers.length > 0) {
            shares = [];
            if (this.splitMethod === 'amount') {
                this.groupMembers.forEach(member => {
                    shares.push({
                        member: member,
                        amount: parseFloat(this.memberAmounts[member] || 0)
                    });
                });
            } else if (this.splitMethod === 'percentage') {
                this.groupMembers.forEach(member => {
                    const percentage = parseFloat(this.memberAmounts[member] || 0);
                    const shareAmount = (percentage / 100) * amount;
                    shares.push({
                        member: member,
                        amount: parseFloat(shareAmount.toFixed(2))
                    });
                });

                // Adjust for rounding errors
                const totalShareAmount = shares.reduce((sum, share) => sum + share.amount, 0);
                const difference = amount - totalShareAmount;

                if (Math.abs(difference) > 0.001 && shares.length > 0) {
                    shares[0].amount = parseFloat((shares[0].amount + difference).toFixed(2));
                }
            }
        }

        // Show loading spinner
        const loadingModal = LoadingManager.show("Creating expense...");

        try {
            const response = await this.apiService.post('/api/v1/expenses/', {
                title,
                amount,
                groupName: groupInput,
                shares: shares
            }, {
                headers: {
                    'Authorization': this.token
                }
            });

            LoadingManager.hide(loadingModal);

            if (response.success) {
                ModalManager.hide('addExpenseModal');
                NotificationManager.success('Success', 'Expense added successfully!', 2000);
                window.location.reload();
            } else {
                NotificationManager.error('Error', response.message || 'Could not add expense');
            }
        } catch (error) {
            LoadingManager.hide(loadingModal);
            if (error instanceof ApiError) {
                NotificationManager.error('Error', error.message);
            } else {
                NotificationManager.error('Error', 'Something went wrong! Try again.');
            }
        }
    }
}

// Group Management Class
class GroupManager {
    constructor(apiService, token) {
        this.apiService = apiService;
        this.token = token;
        this.selectedGroup = null;
    }

    async initializeGroupModals() {
        this.setupCreateGroupModal();
        this.setupJoinGroupModal();
    }

    setupCreateGroupModal() {
        const modal = document.getElementById('createGroupModal');
        if (!modal) return;

        modal.addEventListener('show.bs.modal', async () => {
            await this.fetchAllNames();
        });
    }

    setupJoinGroupModal() {
        const modal = document.getElementById('joinGroupModal');
        if (!modal) return;

        modal.addEventListener('shown.bs.modal', async () => {
            await this.fetchAvailableGroups();
        });
    }

    async fetchAllNames() {
        try {
            const response = await this.apiService.get('/api/v1/users/fetchAllNames');
            this.allNames = response.data || [];
            this.setupMemberInput();
        } catch (error) {
            console.error('Failed to fetch names:', error);
            NotificationManager.error('Error', 'Failed to fetch user names');
        }
    }

    async fetchAvailableGroups() {
        try {
            const response = await this.apiService.get('/api/v1/groups/available');
            this.allGroups = response.data?.groups || [];
            this.setupGroupSuggestion();
        } catch (error) {
            console.error('Failed to fetch available groups:', error);
            NotificationManager.error('Error', 'Failed to fetch available groups');
        }
    }

    setupMemberInput() {
        const input = document.getElementById('memberInput');
        const suggestionBox = document.getElementById('suggestionBox');

        if (!input || !suggestionBox) return;

        input.addEventListener('input', () => {
            this.handleMemberInput(input.value, suggestionBox);
        });
    }

    setupGroupSuggestion() {
        const input = document.getElementById('groupInput');
        const suggestionBox = document.getElementById('groupSuggestionBox2');

        if (!input || !suggestionBox) return;

        input.addEventListener('input', () => {
            this.handleGroupInput(input.value, suggestionBox);
        });
    }

    handleMemberInput(query, suggestionBox) {
        suggestionBox.innerHTML = '';
        if (!query) {
            suggestionBox.style.display = 'none';
            return;
        }

        const filtered = this.allNames.filter(name =>
            name.username &&
            name.username.toLowerCase().includes(query.toLowerCase()) &&
            !this.selectedNames?.includes(name.username)
        );

        if (filtered.length === 0) {
            suggestionBox.innerHTML = `<div class="text-danger p-2">No users found</div>`;
            suggestionBox.style.display = 'block';
            return;
        }

        filtered.forEach(name => {
            const item = document.createElement('button');
            item.className = 'list-group-item list-group-item-action';
            item.textContent = name.username;
            item.type = 'button';
            item.addEventListener('click', () => {
                input.value = name.username;
                suggestionBox.innerHTML = '';
                suggestionBox.style.display = 'none';
            });
            suggestionBox.appendChild(item);
        });

        suggestionBox.style.display = 'block';
    }

    handleGroupInput(query, suggestionBox) {
        suggestionBox.innerHTML = '';
        if (!query) {
            suggestionBox.style.display = 'none';
            return;
        }

        const filtered = this.allGroups.filter(group =>
            group.name && group.name.toLowerCase().includes(query.toLowerCase())
        );

        if (filtered.length === 0) {
            suggestionBox.innerHTML = `<div class="text-danger p-2">No matches found</div>`;
            suggestionBox.style.display = 'block';
            return;
        }

        filtered.forEach(group => {
            const div = document.createElement('div');
            div.className = 'p-2 border-bottom suggestion-option';
            div.style.cursor = 'pointer';
            div.textContent = group.name;
            div.addEventListener('click', () => {
                input.value = group.name;
                suggestionBox.innerHTML = '';
                suggestionBox.style.display = 'none';
                this.selectedGroup = group;
            });
            suggestionBox.appendChild(div);
        });

        suggestionBox.style.display = 'block';
    }
}

// Main Application Controller
class ExpenseTrackerApp {
    constructor() {
        this.apiService = new ApiService(ENHANCED_CONFIG.api.baseUrl);
        this.tokenManager = new TokenManager();
        this.notificationManager = new NotificationManager();
        this.modalManager = new ModalManager();
        this.expenseManager = null;
        this.groupManager = null;
        this.currentUser = null;
        this.initializeApp();
    }

    async initializeApp() {
        // Validate token
        if (!this.tokenManager.validateTokenOrRedirect()) {
            return;
        }

        // Get current user from token
        this.currentUser = this.getCurrentUser();

        // Initialize managers
        this.expenseManager = new ExpenseManager(this.apiService, this.tokenManager.getToken());
        this.groupManager = new GroupManager(this.apiService, this.tokenManager.getToken());

        // Initialize components
        await this.initializeComponents();

        // Setup event listeners
        this.setupEventListeners();
    }

    getCurrentUser() {
        const token = this.tokenManager.getToken();
        if (!token) return null;

        try {
            const payload = JSON.parse(atob(token.split('.')[1]));
            return payload.username || payload.name || payload.email;
        } catch (e) {
            return null;
        }
    }

    async initializeComponents() {
        // Initialize expense modal with enhanced functionality
        if (document.getElementById('addExpenseModal')) {
            await this.expenseManager.initializeExpenseModal();
        }

        // Initialize group modals
        if (document.getElementById('createGroupModal') || document.getElementById('joinGroupModal')) {
            await this.groupManager.initializeGroupModals();
        }

        // Setup navigation
        this.setupNavigation();
    }

    setupNavigation() {
        const homeLink = document.getElementById('homeLink');
        const groupsLink = document.getElementById('groupsLink');
        const expensesLink = document.getElementById('expensesLink');

        if (homeLink) {
            homeLink.addEventListener('click', () => this.showSection('home'));
        }
        if (groupsLink) {
            groupsLink.addEventListener('click', () => this.showSection('groups'));
        }
        if (expensesLink) {
            expensesLink.addEventListener('click', () => this.showSection('expenses'));
        }
    }

    showSection(sectionName) {
        // Hide all sections
        document.querySelectorAll('.page-section').forEach(section => {
            section.style.display = 'none';
        });

        // Remove active classes
        document.querySelectorAll('.nav-link').forEach(link => {
            link.classList.remove('active');
        });

        // Show selected section and mark active
        const targetSection = document.getElementById(sectionName === 'home' ? '' :
                                                    sectionName === 'groups' ? 'group' :
                                                    sectionName === 'expenses' ? 'expense-section' : '');
        if (targetSection) {
            targetSection.style.display = 'block';
        }

        const activeLink = document.querySelector(`#${sectionName}Link`);
        if (activeLink) {
            activeLink.classList.add('active');
        }

        // Store preference
        localStorage.setItem('activeSection', sectionName);
    }

    setupEventListeners() {
        // Logout functionality
        document.querySelectorAll('.logout-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                this.handleLogout();
            });
        });

        // Login form handling
        const loginForm = document.getElementById('loginForm');
        if (loginForm) {
            loginForm.addEventListener('submit', async (e) => {
                e.preventDefault();
                await this.handleLogin();
            });
        }

        // Signup form handling
        const signupForm = document.getElementById('signupForm');
        if (signupForm) {
            signupForm.addEventListener('submit', async (e) => {
                e.preventDefault();
                await this.handleSignup();
            });
        }
    }

    async handleLogin() {
        const username = document.getElementById('Username').value;
        const password = document.getElementById('loginPassword').value;

        try {
            const response = await this.apiService.post('/api/v1/auth/login', {
                username,
                password
            });

            if (response.data?.access_token) {
                this.tokenManager.setToken(response.data.access_token);

                // Store username from token payload
                try {
                    const payload = JSON.parse(atob(response.data.access_token.split('.')[1]));
                    localStorage.setItem('username', payload.username || payload.name || payload.email || 'User');
                } catch (e) {
                    localStorage.setItem('username', 'User');
                }

                location.reload();
            } else {
                this.notificationManager.error('Login Error', response.error || 'Invalid Login!');
            }
        } catch (error) {
            if (error instanceof ApiError) {
                this.notificationManager.error('Login Error', error.message);
            } else {
                this.notificationManager.error('Error', 'Something went wrong during login');
            }
        }
    }

    async handleSignup() {
        const username = document.getElementById('signupName').value;
        const email = document.getElementById('signupEmail').value;
        const password = document.getElementById('signupPassword').value;

        try {
            const response = await this.apiService.post('/api/v1/auth/signup', {
                username,
                email,
                password
            });

            if (response.data?.access_token) {
                this.tokenManager.setToken(response.data.access_token);

                // Store username from token payload
                try {
                    const payload = JSON.parse(atob(response.data.access_token.split('.')[1]));
                    localStorage.setItem('username', payload.username || payload.name || payload.email || 'User');
                } catch (e) {
                    localStorage.setItem('username', 'User');
                }

                location.reload();
            } else {
                this.notificationManager.error('Signup Error', response.error || 'Signup failed!');
            }
        } catch (error) {
            if (error instanceof ApiError) {
                this.notificationManager.error('Signup Error', error.message);
            } else {
                this.notificationManager.error('Error', 'Something went wrong during signup');
            }
        }
    }

    handleLogout() {
        this.tokenManager.removeToken();
        location.reload();
    }

    // Static method to enhance UI components
    static enhanceUI() {
        // Add pulse animation CSS if not already present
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

        // Enhance group cards with pending invitations indicator
        document.querySelectorAll('.group-card').forEach(card => {
            const pendingInvitations = card.dataset.pendingInvitations;
            if (pendingInvitations && parseInt(pendingInvitations) > 0) {
                const badge = document.createElement('span');
                badge.className = 'position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger pulse-animation';
                badge.style.fontSize = '0.7rem';
                badge.textContent = pendingInvitations;
                card.querySelector('.icon-container').appendChild(badge);
            }
        });
    }
}

// Initialize app when DOM is ready
function initializeEnhancedApp() {
    // Wait for Bootstrap to be available
    if (typeof bootstrap !== 'undefined') {
        // Initialize the enhanced app
        window.expenseTrackerApp = new ExpenseTrackerApp();

        // Enhance UI components
        ExpenseTrackerApp.enhanceUI();
    } else {
        // Wait for Bootstrap
        setTimeout(initializeEnhancedApp, 100);
    }
}

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', initializeEnhancedApp);

// Export for potential external use
window.ENHANCED_CONFIG = ENHANCED_CONFIG;
window.ApiService = ApiService;
window.TokenManager = TokenManager;
window.NotificationManager = NotificationManager;
window.InputValidator = InputValidator;
window.ModalManager = ModalManager;
window.LoadingManager = LoadingManager;
window.SuggestionInputHandler = SuggestionInputHandler;
window.ExpenseManager = ExpenseManager;
window.GroupManager = GroupManager;
window.ExpenseTrackerApp = ExpenseTrackerApp;