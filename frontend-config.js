// Frontend Configuration and Constants
// Centralized configuration for industry-ready frontend

const FRONTEND_CONFIG = {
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
            animation: true
        },
        notifications: {
            success: {
                title: 'Success!',
                timer: 2000,
                showConfirmButton: false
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
        },
        dates: {
            defaultRange: 'Last 30 Days',
            invalidDates: ['0', '6'] // Sunday, Saturday
        }
    },

    // Validation Rules
    validation: {
        groupName: {
            minLength: 2,
            maxLength: 50,
            pattern: /^[a-zA-Z0-9\s-]+$/
        },
        expenseAmount: {
            min: 0.01,
            max: 1000000
        },
        expenseTitle: {
            minLength: 1,
            maxLength: 200
        }
    },

    // Local Storage Keys
    storage: {
        token: 'token',
        username: 'username',
        activeSection: 'activeSection'
    },

    // Animation Durations
    animations: {
        modal: 300,
        notification: 2000,
        loading: 1500
    }
};

// API Response Handler
class APIResponseHandler {
    static handleResponse(response, errorMessage = 'Request failed') {
        if (!response.ok) {
            return response.json().then(err => {
                throw new Error(err.message || err.error || errorMessage);
            });
        }
        return response.json();
    }

    static async makeRequest(endpoint, options = {}) {
        const url = `${FRONTEND_CONFIG.api.baseUrl}${endpoint}`;
        const config = {
            headers: {
                'Content-Type': 'application/json',
                ...options.headers
            },
            ...options
        };

        try {
            const response = await fetch(url, config);
            return await this.handleResponse(response);
        } catch (error) {
            console.error(`API Request failed for ${endpoint}:`, error);
            throw error;
        }
    }
}

// Input Validator
class InputValidator {
    static validateGroupName(name) {
        if (!name || typeof name !== 'string') {
            throw new Error('Group name is required');
        }
        if (name.length < FRONTEND_CONFIG.validation.groupName.minLength) {
            throw new Error(`Group name must be at least ${FRONTEND_CONFIG.validation.groupName.minLength} characters`);
        }
        if (name.length > FRONTEND_CONFIG.validation.groupName.maxLength) {
            throw new Error(`Group name must not exceed ${FRONTEND_CONFIG.validation.groupName.maxLength} characters`);
        }
        if (!FRONTEND_CONFIG.validation.groupName.pattern.test(name)) {
            throw new Error('Group name can only contain letters, numbers, spaces, and hyphens');
        }
        return true;
    }

    static validateExpenseAmount(amount) {
        const numAmount = parseFloat(amount);
        if (isNaN(numAmount)) {
            throw new Error('Please enter a valid amount');
        }
        if (numAmount < FRONTEND_CONFIG.validation.expenseAmount.min) {
            throw new Error(`Amount must be at least ₹${FRONTEND_CONFIG.validation.expenseAmount.min}`);
        }
        if (numAmount > FRONTEND_CONFIG.validation.expenseAmount.max) {
            throw new Error(`Amount cannot exceed ₹${FRONTEND_CONFIG.validation.expenseAmount.max.toLocaleString()}`);
        }
        return numAmount;
    }

    static validateExpenseTitle(title) {
        if (!title || typeof title !== 'string') {
            throw new Error('Expense title is required');
        }
        if (title.length < FRONTEND_CONFIG.validation.expenseTitle.minLength) {
            throw new Error('Please enter a valid title');
        }
        if (title.length > FRONTEND_CONFIG.validation.expenseTitle.maxLength) {
            throw new Error(`Title must not exceed ${FRONTEND_CONFIG.validation.expenseTitle.maxLength} characters`);
        }
        return true;
    }
}

// Notification Manager
class NotificationManager {
    static showSuccess(title, text, timer = FRONTEND_CONFIG.ui.notifications.success.timer) {
        return Swal.fire({
            icon: 'success',
            title,
            text,
            timer,
            showConfirmButton: FRONTEND_CONFIG.ui.notifications.success.showConfirmButton
        });
    }

    static showError(title, text) {
        return Swal.fire({
            icon: 'error',
            title,
            text
        });
    }

    static showWarning(title, text) {
        return Swal.fire({
            icon: 'warning',
            title,
            text
        });
    }
}

// Token Manager
class TokenManager {
    static getToken() {
        return localStorage.getItem(FRONTEND_CONFIG.storage.token);
    }

    static setToken(token) {
        localStorage.setItem(FRONTEND_CONFIG.storage.token, token);
    }

    static removeToken() {
        localStorage.removeItem(FRONTEND_CONFIG.storage.token);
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

    static validateTokenOrRedirect() {
        const token = this.getToken();

        if (!token || this.isTokenExpired(token)) {
            NotificationManager.showWarning('Session Expired', 'Please log in again.');
            this.removeToken();
            window.location.href = '/login';
            return false;
        }
        return true;
    }
}

// Modal Manager
class ModalManager {
    static show(modalId, options = {}) {
        const modal = document.getElementById(modalId);
        if (!modal) return null;

        const bootstrapModal = bootstrap.Modal.getOrCreateInstance(modal);
        if (options.backdrop !== undefined) bootstrapModal._backdrop = options.backdrop;
        if (options.keyboard !== undefined) bootstrapModal._keyboard = options.keyboard;

        bootstrapModal.show();
        return bootstrapModal;
    }

    static hide(modalId) {
        const modal = document.getElementById(modalId);
        if (modal) {
            const bootstrapModal = bootstrap.Modal.getInstance(modal);
            if (bootstrapModal) bootstrapModal.hide();
        }
    }
}

// Console Logger
class Logger {
    static info(message, data = null) {
        console.log(`[INFO] ${message}`, data ? data : '');
    }

    static error(message, error = null) {
        console.error(`[ERROR] ${message}`, error ? error : '');
    }

    static warn(message, data = null) {
        console.warn(`[WARN] ${message}`, data ? data : '');
    }
}