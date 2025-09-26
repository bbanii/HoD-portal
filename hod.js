// Modal utility functions
function openModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.classList.remove('hidden');
        document.body.style.overflow = 'hidden';
    }
}

function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.classList.add('hidden');
        document.body.style.overflow = 'auto';
        // Reset forms when closing modals
        const form = modal.querySelector('form');
        if (form) {
            form.reset();
            if (typeof resetFileUpload === 'function') {
                resetFileUpload();
            }
        }
    }
}

// Function to fetch courses from the backend
async function fetchDepartmentCourses(page = 1, limit = 10, level = '', semester = '') {
    try {
        const token = localStorage.getItem('authToken');
        if (!token) {
            throw new Error('No authentication token found');
        }

        // Build query parameters
        const params = new URLSearchParams({
            page: page.toString(),
            limit: limit.toString()
        });
        
        if (level) params.append('level', level);
        if (semester) params.append('semester', semester);

        const url = `https://department-mangement-system-97wj.onrender.com/api/hod/courses?${params}`;
        console.log('Fetching courses from:', url);

        const response = await fetch(url, {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });

        console.log('Response status:', response.status);
        console.log('Response ok:', response.ok);

        if (!response.ok) {
            const errorText = await response.text();
            console.error('Error response:', errorText);
            throw new Error(`Failed to fetch courses: ${response.status} ${response.statusText}`);
        }

        const data = await response.json();
        console.log('Courses data received:', data);
        
        return {
            courses: data.courses || [],
            totalPages: data.totalPages || 1,
            currentPage: data.currentPage || 1,
            total: data.total || 0
        };
    } catch (error) {
        console.error('Error fetching courses:', error);
        
        // Check if it's a network error
        if (error.name === 'TypeError' && error.message.includes('fetch')) {
            showAlert('Network error. Please check your internet connection.', 'error');
        } else if (error.message.includes('401')) {
            showAlert('Authentication failed. Please login again.', 'error');
            // Optionally redirect to login
            // window.location.href = 'login.html';
        } else {
            showAlert(error.message || 'Failed to load courses. Please refresh the page.', 'error');
        }
        
        return {
            courses: [],
            totalPages: 1,
            currentPage: 1,
            total: 0
        };
    }
}

// Function to fetch all courses for dropdowns (without pagination)
async function fetchAllCourses() {
    try {
        const token = localStorage.getItem('authToken');
        if (!token) {
            throw new Error('No authentication token found');
        }

        // Fetch a large number to get all courses for dropdowns
        const params = new URLSearchParams({
            page: '1',
            limit: '1000' // Large limit to get all courses
        });

        const url = `https://department-mangement-system-97wj.onrender.com/api/hod/courses?${params}`;
        console.log('Fetching all courses for dropdown from:', url);

        const response = await fetch(url, {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });

        if (!response.ok) {
            const errorText = await response.text();
            console.error('Error response:', errorText);
            throw new Error(`Failed to fetch courses: ${response.status} ${response.statusText}`);
        }

        const data = await response.json();
        console.log('All courses data received for dropdown:', data);
        
        return data.courses || [];
    } catch (error) {
        console.error('Error fetching all courses:', error);
        showAlert('Failed to load courses for dropdown. Please refresh the page.', 'error');
        return [];
    }
}

// Cache for courses to avoid repeated fetching
let coursesCache = null;

// Function to initialize course search
async function initCourseSearch() {
    const searchInput = document.getElementById('course-search');
    const searchResults = document.getElementById('course-search-results');
    const selectedCourseInput = document.getElementById('selected-course-id');
    
    if (!searchInput || !searchResults || !selectedCourseInput) return;

    // Fetch courses if not cached
    if (!coursesCache) {
        coursesCache = await fetchAllCourses();
    }

    // Handle input changes
    let debounceTimer;
    searchInput.addEventListener('input', (e) => {
        clearTimeout(debounceTimer);
        const query = e.target.value.toLowerCase();
        
        debounceTimer = setTimeout(() => {
            if (query.length < 2) {
                searchResults.innerHTML = '';
                searchResults.style.display = 'none';
                return;
            }

            // Filter courses based on search query
            const matches = coursesCache.filter(course => 
                course.code.toLowerCase().includes(query) || 
                course.title.toLowerCase().includes(query)
            ).slice(0, 5); // Limit to 5 results

            if (matches.length > 0) {
                searchResults.innerHTML = matches.map(course => `
                    <div class="search-result-item" data-course-id="${course._id}" data-course-level="${course.level || '100'}">
                        <strong>${course.code}</strong>
                        <span>${course.title}</span>
                    </div>
                `).join('');
                searchResults.style.display = 'block';
            } else {
                searchResults.innerHTML = '<div class="no-results">No courses found</div>';
                searchResults.style.display = 'block';
            }
        }, 300); // Debounce delay
    });

    // Handle search result selection
    searchResults.addEventListener('click', (e) => {
        const resultItem = e.target.closest('.search-result-item');
        if (!resultItem) return;

        const courseId = resultItem.dataset.courseId;
        const courseLevel = resultItem.dataset.courseLevel;
        const courseCode = resultItem.querySelector('strong').textContent;
        const courseTitle = resultItem.querySelector('span').textContent;

        // Update form values
        selectedCourseInput.value = courseId;
        searchInput.value = `${courseCode} - ${courseTitle}`;
        
        // Update level select if the course has a level
        const levelSelect = document.getElementById('level-select');
        if (levelSelect && courseLevel) {
            levelSelect.value = courseLevel;
        }

        // Hide search results
        searchResults.style.display = 'none';
    });

    // Close search results when clicking outside
    document.addEventListener('click', (e) => {
        if (!searchInput.contains(e.target) && !searchResults.contains(e.target)) {
            searchResults.style.display = 'none';
        }
    });

    // Handle form submission
    const form = document.getElementById('assign-lecturer-form');
    if (form) {
        form.addEventListener('submit', (e) => {
            if (!selectedCourseInput.value) {
                e.preventDefault();
                showAlert('Please select a course from the search results', 'error');
            }
        });
    }
}

// Function to display courses in the UI
function displayCourses(coursesData) {
    const { courses, totalPages, currentPage, total } = coursesData;
    
    // Update course list in the main view
    const courseList = document.getElementById('department-courses');
    courseList.innerHTML = ''; // Clear existing courses
    
    courses.forEach(course => {
        const li = document.createElement('li');
        li.innerHTML = `
            <div class="course-item">
                <span class="course-code">${course.code}</span> - 
                <span class="course-title">${course.title}</span>
                <span class="course-credits">(${course.credit_hours} credits)</span>
            </div>
        `;
        courseList.appendChild(li);
    });

    // Create or update pagination controls
    createPaginationControls(totalPages, currentPage, total);
}

// Function to populate course dropdowns with all courses
async function populateCourseDropdowns() {
    const allCourses = await fetchAllCourses();
    
    // Update course select dropdowns
    const courseSelects = document.querySelectorAll('#course-select, #student-courses');
    courseSelects.forEach(select => {
        select.innerHTML = '<option value="">Choose course</option>';
        allCourses.forEach(course => {
            const option = document.createElement('option');
            option.value = course._id;
            option.textContent = `${course.code} - ${course.title}`;
            option.dataset.level = course.level || '100';
            select.appendChild(option);
        });
    });
    
    console.log(`Populated dropdowns with ${allCourses.length} courses`);
}

// Function to create pagination controls
function createPaginationControls(totalPages, currentPage, total) {
    const courseCard = document.querySelector('#course-management .card:nth-child(2)');
    let paginationContainer = courseCard.querySelector('.pagination-container');
    
    if (!paginationContainer) {
        paginationContainer = document.createElement('div');
        paginationContainer.className = 'pagination-container';
        courseCard.appendChild(paginationContainer);
    }
    
    paginationContainer.innerHTML = `
        <div class="pagination-info">
            Showing page ${currentPage} of ${totalPages} (${total} total courses)
        </div>
        <div class="pagination-controls">
            <button class="pagination-btn" id="first-page" ${currentPage === 1 ? 'disabled' : ''}>
                <i class="fas fa-angle-double-left"></i> First
            </button>
            <button class="pagination-btn" id="prev-page" ${currentPage === 1 ? 'disabled' : ''}>
                <i class="fas fa-angle-left"></i> Previous
            </button>
            <span class="page-numbers">
                ${generatePageNumbers(currentPage, totalPages)}
            </span>
            <button class="pagination-btn" id="next-page" ${currentPage === totalPages ? 'disabled' : ''}>
                Next <i class="fas fa-angle-right"></i>
            </button>
            <button class="pagination-btn" id="last-page" ${currentPage === totalPages ? 'disabled' : ''}>
                Last <i class="fas fa-angle-double-right"></i>
            </button>
        </div>
    `;
    
    // Add event listeners for pagination
    addPaginationListeners(currentPage, totalPages);
}

// Function to generate page numbers
function generatePageNumbers(currentPage, totalPages) {
    let pages = '';
    const maxVisiblePages = 5;
    let startPage = Math.max(1, currentPage - Math.floor(maxVisiblePages / 2));
    let endPage = Math.min(totalPages, startPage + maxVisiblePages - 1);
    
    if (endPage - startPage + 1 < maxVisiblePages) {
        startPage = Math.max(1, endPage - maxVisiblePages + 1);
    }
    
    for (let i = startPage; i <= endPage; i++) {
        pages += `
            <button class="page-number ${i === currentPage ? 'active' : ''}" data-page="${i}">
                ${i}
            </button>
        `;
    }
    
    return pages;
}

// Function to add pagination event listeners
function addPaginationListeners(currentPage, totalPages) {
    document.getElementById('first-page')?.addEventListener('click', () => {
        console.log('Going to first page: 1');
        loadCoursePage(1);
    });
    
    document.getElementById('prev-page')?.addEventListener('click', () => {
        const prevPage = Math.max(1, currentPage - 1);
        console.log('Going to previous page:', prevPage);
        loadCoursePage(prevPage);
    });
    
    document.getElementById('next-page')?.addEventListener('click', () => {
        const nextPage = Math.min(totalPages, currentPage + 1);
        console.log('Going to next page:', nextPage);
        loadCoursePage(nextPage);
    });
    
    document.getElementById('last-page')?.addEventListener('click', () => {
        console.log('Going to last page:', totalPages);
        loadCoursePage(totalPages);
    });
    
    document.querySelectorAll('.page-number').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const page = parseInt(e.target.dataset.page);
            console.log('Going to page:', page);
            loadCoursePage(page);
        });
    });
}

// Function to load a specific page of courses
async function loadCoursePage(page) {
    // Ensure page is at least 1
    page = Math.max(1, parseInt(page));
    
    const loadingDiv = createLoadingState();
    
    const courseList = document.getElementById('department-courses');
    courseList.appendChild(loadingDiv);
    
    try {
        console.log('Loading page:', page);
        const coursesData = await fetchDepartmentCourses(page);
        displayCourses(coursesData);
    } finally {
        loadingDiv.remove();
    }
}

// Function to create loading state
function createLoadingState() {
    const loadingDiv = document.createElement('div');
    loadingDiv.className = 'loading-state';
    loadingDiv.innerHTML = '<i class="fas fa-spinner fa-spin"></i>';
    return loadingDiv;
}

// Function to show alerts
function showAlert(message, type) {
    const alertDiv = document.createElement('div');
    alertDiv.className = `alert alert-${type}`;
    alertDiv.textContent = message;
    
    const mainContent = document.querySelector('main');
    mainContent.insertBefore(alertDiv, mainContent.firstChild);
    
    setTimeout(() => alertDiv.remove(), 3000);
}

// Function to fetch user profile
async function fetchUserProfile() {
    try {
        const token = localStorage.getItem('authToken');
        if (!token) {
            throw new Error('No authentication token found');
        }

        const response = await fetch('https://department-mangement-system-97wj.onrender.com/api/auth/profile', {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });

        if (!response.ok) {
            throw new Error('Failed to fetch profile');
        }

        const data = await response.json();
        return data;
    } catch (error) {
        console.error('Error fetching profile:', error);
        showAlert('Failed to load profile data. Please refresh the page.', 'error');
        return null;
    }
}

// Function to change password
async function changePassword(currentPassword, newPassword) {
    try {
        const token = localStorage.getItem('authToken');
        if (!token) {
            throw new Error('No authentication token found');
        }

        const response = await fetch('https://department-mangement-system-97wj.onrender.com/api/auth/change-password', {
            method: 'PUT',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                currentPassword,
                newPassword
            })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || 'Failed to change password');
        }

        return data;
    } catch (error) {
        console.error('Error changing password:', error);
        throw error;
    }
}

// Function to display profile data
function displayProfileData(profileData) {
    const user = profileData.user || profileData;
    
    document.getElementById('profile-name').textContent = user.name || 'N/A';
    document.getElementById('profile-email').textContent = user.email || 'N/A';
    document.getElementById('profile-role').textContent = user.role || 'N/A';
    document.getElementById('profile-department').textContent = user.department_id?.name || 'N/A';
    
    // Format last login date
    if (user.lastLogin) {
        const lastLogin = new Date(user.lastLogin).toLocaleString();
        document.getElementById('profile-last-login').textContent = lastLogin;
    } else {
        document.getElementById('profile-last-login').textContent = 'N/A';
    }
}

// Function to fetch folders
async function fetchFolders() {
    try {
        const token = localStorage.getItem('authToken');
        if (!token) {
            throw new Error('No authentication token found');
        }

        const response = await fetch('https://department-mangement-system-97wj.onrender.com/api/hod/content/folders', {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });

        if (!response.ok) {
            throw new Error('Failed to fetch folders');
        }

        const data = await response.json();
        allFolders = data.folders || [];
        return allFolders;
    } catch (error) {
        console.error('Error fetching folders:', error);
        showAlert('Failed to load folders. Please refresh the page.', 'error');
        return [];
    }
}

// Function to fetch users for notification recipients
async function fetchUsers() {
    try {
        const token = localStorage.getItem('authToken');
        if (!token) {
            throw new Error('No authentication token found');
        }

        const response = await fetch('https://department-mangement-system-97wj.onrender.com/api/hod/notifications/users', {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.message || 'Failed to fetch users');
        }

        const data = await response.json();
        return data.users || [];
    } catch (error) {
        console.error('Error fetching users:', error);
        showAlert(error.message || 'Failed to load users. Please refresh the page.', 'error');
        return [];
    }
}

// Function to send notification to specific users
async function sendNotificationToUsers(title, message, recipientIds) {
    try {
        const token = localStorage.getItem('authToken');
        if (!token) {
            throw new Error('No authentication token found');
        }

        const response = await fetch('https://department-mangement-system-97wj.onrender.com/api/hod/notifications', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                title,
                message,
                recipients: recipientIds
            })
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.message || 'Failed to send notification');
        }

        return await response.json();
    } catch (error) {
        console.error('Error sending notification:', error);
        throw error;
    }
}

// Function to send notification to department roles
async function sendDepartmentNotification(title, message, roles) {
    try {
        const token = localStorage.getItem('authToken');
        if (!token) {
            throw new Error('No authentication token found');
        }

        const response = await fetch('https://department-mangement-system-97wj.onrender.com/api/hod/notifications/department', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                title,
                message,
                roles
            })
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.message || 'Failed to send notification');
        }

        return await response.json();
    } catch (error) {
        console.error('Error sending department notification:', error);
        throw error;
    }
}

// Function to fetch notifications
async function fetchNotifications(page = 1, limit = 10, read = null) {
    try {
        const token = localStorage.getItem('authToken');
        if (!token) {
            throw new Error('No authentication token found');
        }

        let url = `https://department-mangement-system-97wj.onrender.com/api/hod/notifications?page=${page}&limit=${limit}`;
        if (read !== null) {
            url += `&read=${read}`;
        }

        const response = await fetch(url, {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });

        if (!response.ok) {
            throw new Error('Failed to fetch notifications');
        }

        const data = await response.json();
        return data;
    } catch (error) {
        console.error('Error fetching notifications:', error);
        showAlert('Failed to load notifications. Please refresh the page.', 'error');
        return {
            notifications: [],
            totalPages: 1,
            currentPage: 1,
            total: 0,
            unreadCount: 0
        };
    }
}

// Function to display notifications in the UI
function displayNotifications(notificationData) {
    const { notifications = [] } = notificationData;
    const notificationList = document.getElementById('sent-notifications');
    
    if (!notificationList) return;
    
    if (notifications.length === 0) {
        notificationList.innerHTML = '<li class="empty-state">No notifications found</li>';
        return;
    }

    notificationList.innerHTML = notifications.map(notification => `
        <li class="notification-item ${notification.read ? 'read' : 'unread'}">
            <div class="notification-header">
                <h4>${notification.title}</h4>
                <span class="notification-date">${new Date(notification.createdAt).toLocaleString()}</span>
            </div>
            <p class="notification-message">${notification.message}</p>
            ${notification.read ? 
                '<span class="notification-status read"><i class="fas fa-check"></i> Read</span>' :
                '<span class="notification-status unread"><i class="fas fa-envelope"></i> Unread</span>'
            }
        </li>
    `).join('');
}

// Function to initialize notification form
async function initNotificationForm() {
    const notificationForm = document.getElementById('send-notification-form');
    const notificationTypeInputs = document.querySelectorAll('input[name="notification-type"]');
    const specificUsersGroup = document.getElementById('specific-users-group');
    const departmentRolesGroup = document.getElementById('department-roles-group');
    const recipientsSelect = document.getElementById('notification-recipients');
    const notificationFilter = document.getElementById('notification-filter');

    // Load initial notifications
    const notifications = await fetchNotifications();
    displayNotifications(notifications);

    // Populate users dropdown
    const users = await fetchUsers();
    if (recipientsSelect) {
        recipientsSelect.innerHTML = users.map(user => `
            <option value="${user._id}">${user.name} (${user.email})</option>
        `).join('');
    }

    // Handle notification type switch
    notificationTypeInputs.forEach(input => {
        input.addEventListener('change', (e) => {
            const isSpecific = e.target.value === 'specific';
            specificUsersGroup.classList.toggle('hidden', !isSpecific);
            departmentRolesGroup.classList.toggle('hidden', isSpecific);
        });
    });

    // Handle notification filter
    if (notificationFilter) {
        notificationFilter.addEventListener('change', async (e) => {
            const filterValue = e.target.value;
            const read = filterValue === 'read' ? true : filterValue === 'unread' ? false : null;
            const notifications = await fetchNotifications(1, 10, read);
            displayNotifications(notifications);
        });
    }

    // Handle form submission
    if (notificationForm) {
        notificationForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const loadingState = createLoadingState();
            notificationForm.appendChild(loadingState);

            try {
                const title = document.getElementById('notification-title').value;
                const message = document.getElementById('notification-message').value;
                const notificationType = document.querySelector('input[name="notification-type"]:checked').value;

                if (notificationType === 'specific') {
                    const selectedOptions = Array.from(recipientsSelect.selectedOptions);
                    if (selectedOptions.length === 0) {
                        throw new Error('Please select at least one recipient');
                    }
                    const recipientIds = selectedOptions.map(option => option.value);
                    await sendNotificationToUsers(title, message, recipientIds);
                } else {
                    const selectedRoles = Array.from(document.querySelectorAll('input[name="department-roles"]:checked'))
                        .map(checkbox => checkbox.value);
                    if (selectedRoles.length === 0) {
                        throw new Error('Please select at least one role');
                    }
                    await sendDepartmentNotification(title, message, selectedRoles);
                }

                showAlert('Notification sent successfully', 'success');
                notificationForm.reset();

                // Refresh notifications list
                const notifications = await fetchNotifications();
                displayNotifications(notifications);
            } catch (error) {
                showAlert(error.message, 'error');
            } finally {
                loadingState.remove();
            }
        });
    }
}

// Function to display folders in the UI
function displayFolders(folders) {
    // Update folder select dropdown
    const folderSelect = document.getElementById('upload-folder-select');
    if (folderSelect) {
        // Clear existing options except the root directory option
        folderSelect.innerHTML = '<option value="">Root Directory</option>';
        
        folders.forEach(folder => {
            const option = document.createElement('option');
            option.value = folder._id;
            option.textContent = folder.name;
            folderSelect.appendChild(option);
        });
    }

    // Display folders in the documents section
    const myDocumentsContainer = document.getElementById('my-documents');
    const emptyState = document.getElementById('documents-empty-state');
    
    if (!myDocumentsContainer) return;

    if (folders.length === 0) {
        myDocumentsContainer.innerHTML = '';
        emptyState?.classList.remove('hidden');
        return;
    }

    emptyState?.classList.add('hidden');
    
    myDocumentsContainer.innerHTML = `
        <div class="category-header">
            <h3><i class="fas fa-folder"></i> Department Folders</h3>
            <span class="category-count">${folders.length} folder${folders.length !== 1 ? 's' : ''}</span>
        </div>
        <div class="documents-grid">
            ${folders.map(folder => createFolderCard(folder)).join('')}
        </div>
    `;
}

// Variables for folder navigation
let currentFolder = null;
let allFolders = [];
let folderDocuments = {};
let searchQuery = '';
let originalFolders = []; // Store original unfiltered folders
let isSearchMode = false;

// Event Listener for Navigation
document.addEventListener('DOMContentLoaded', async () => {
    const navigationLinks = document.querySelectorAll('#main-nav a');
    const sections = document.querySelectorAll('main > section');

    // Handle navigation clicks
    navigationLinks.forEach(link => {
        link.addEventListener('click', async (e) => {
            if (e.target.matches('#logout-btn')) return; // Skip for logout button

            e.preventDefault();
            const targetId = link.getAttribute('href').substring(1);

            // Update active states
            navigationLinks.forEach(navLink => navLink.classList.remove('active'));
            link.classList.add('active');

            // Hide all sections and show target
            sections.forEach(section => {
                section.style.display = section.id === targetId ? 'block' : 'none';
            });

            // Initialize section-specific functionality
            switch (targetId) {
                case 'notifications':
                    await initNotificationForm();
                    break;
                case 'course-management':
                    await loadCoursePage(1);
                    break;
                case 'lecturer-assignment':
                    await initCourseSearch();
                    break;
                case 'documents':
                    await fetchFolders().then(displayFolders);
                    break;
                case 'profile':
                    const profileData = await fetchUserProfile();
                    if (profileData) displayProfileData(profileData);
                    break;
            }
        });
    });

    // Show initial section (course management)
    const activePage = window.location.hash.substring(1) || 'course-management';
    const activeLink = document.querySelector(`#main-nav a[href="#${activePage}"]`);
    if (activeLink) activeLink.click();
});

function createFolderCard(folder) {
    const createdDate = new Date(folder.createdAt).toLocaleDateString();
    const documentCount = folder.documentCount || 0;
    
    return `
        <div class="document-item folder-item" data-folder-id="${folder._id}" data-document-count="${documentCount}">
            <div class="document-icon">
                <i class="fas fa-folder"></i>
            </div>
            <div class="document-info">
                <h4 class="document-title">${folder.name}</h4>
                <p class="document-meta">
                    <span><i class="fas fa-file"></i> ${documentCount} document${documentCount !== 1 ? 's' : ''}</span>
                    <span><i class="fas fa-calendar"></i> ${createdDate}</span>
                </p>
            </div>
            <div class="document-actions">
                <button class="action-btn small" onclick="openFolder('${folder._id}', '${folder.name}')" title="Open folder">
                    <i class="fas fa-folder-open"></i>
                </button>
                <button class="action-btn small delete-btn" onclick="deleteFolder('${folder._id}')" title="Delete folder">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        </div>
    `;
}

// Function to open a folder and show its documents
async function openFolder(folderId, folderName) {
    currentFolder = { id: folderId, name: folderName };
    updateBreadcrumb();
    
    // Show loading state
    const myDocumentsContainer = document.getElementById('my-documents');
    if (myDocumentsContainer) {
        const loadingDiv = createLoadingState();
        myDocumentsContainer.innerHTML = '';
        myDocumentsContainer.appendChild(loadingDiv);
    }
    
    try {
        const documents = await fetchFolderDocuments(folderId);
        displayFolderContents(folderId, documents);
    } catch (error) {
        console.error('Error loading folder contents:', error);
        if (myDocumentsContainer) {
            myDocumentsContainer.innerHTML = `
                <div class="error-state">
                    <i class="fas fa-exclamation-triangle"></i>
                    <p>Failed to load folder contents. Please try again.</p>
                    <button class="action-btn primary" onclick="goToRoot()">Back to Folders</button>
                </div>
            `;
        }
    }
}

// Function to fetch documents in a specific folder
async function fetchFolderDocuments(folderId) {
    try {
        const token = localStorage.getItem('authToken');
        if (!token) {
            throw new Error('No authentication token found');
        }

        const response = await fetch(`https://department-mangement-system-97wj.onrender.com/api/hod/content/folders/${folderId}/documents`, {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });

        if (!response.ok) {
            throw new Error('Failed to fetch folder documents');
        }

        const data = await response.json();
        console.log('Folder documents response:', data);
        return data; // Return the entire response object
    } catch (error) {
        console.error('Error fetching folder documents:', error);
        return { folder: null, documents: [], totalPages: 1, currentPage: 1, total: 0 };
    }
}

// Function to fetch shared files
async function fetchSharedFiles(page = 1, limit = 10) {
    try {
        const token = localStorage.getItem('authToken');
        if (!token) {
            throw new Error('No authentication token found');
        }

        const response = await fetch(`https://department-mangement-system-97wj.onrender.com/api/files/shared?page=${page}&limit=${limit}`, {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });

        if (!response.ok) {
            if (response.status === 401) {
                throw new Error('Authentication required');
            }
            throw new Error('Failed to fetch shared files');
        }

        const data = await response.json();
        if (!data.success) {
            throw new Error(data.message || 'Failed to fetch shared files');
        }

        console.log('Shared files response:', data);
        return data.data;
    } catch (error) {
        console.error('Error fetching shared files:', error);
        showAlert(error.message, 'error');
        return { files: [], pagination: { currentPage: 1, totalPages: 1, totalFiles: 0, hasNextPage: false, hasPrevPage: false } };
    }
}

function updateBreadcrumb() {
    const breadcrumbNav = document.querySelector('.breadcrumb-nav');
    if (!breadcrumbNav) return;

    if (currentFolder) {
        breadcrumbNav.innerHTML = `
            <span class="breadcrumb-item" onclick="goToRoot()" style="cursor: pointer;">
                <i class="fas fa-home"></i> Root Directory
            </span>
            <span class="breadcrumb-separator"><i class="fas fa-chevron-right"></i></span>
            <span class="breadcrumb-item active">
                <i class="fas fa-folder"></i> ${currentFolder.name}
            </span>
        `;
    } else {
        breadcrumbNav.innerHTML = `
            <span class="breadcrumb-item active">
                <i class="fas fa-home"></i> Root Directory
            </span>
        `;
    }
}

function goToRoot() {
    currentFolder = null;
    updateBreadcrumb();
    
    // Reload folders display
    const loadingDiv = document.getElementById('my-documents');
    if (loadingDiv) {
        const loading = createLoadingState();
        loadingDiv.innerHTML = '';
        loadingDiv.appendChild(loading);
    }
    
    // Re-fetch and display folders
    fetchFolders().then(folders => {
        displayFolders(folders);
    });
}

function displayFolderContents(folderId, data) {
    const myDocumentsContainer = document.getElementById('my-documents');
    if (!myDocumentsContainer) return;

    const { documents = [], folder = null, totalPages = 1, currentPage = 1, total = 0 } = data;
    const folderInfo = folder || currentFolder;

    if (!documents || documents.length === 0) {
        myDocumentsContainer.innerHTML = `
            <div class="folder-empty-state">
                <div class="empty-icon">
                    <i class="fas fa-file-alt"></i>
                </div>
                <h3>No Documents in This Folder</h3>
                <p>This folder is empty.</p>
                <div class="empty-actions">
                    <button class="action-btn secondary" onclick="goToRoot()">
                        <i class="fas fa-arrow-left"></i> Back to Folders
                    </button>
                    <button class="action-btn primary" onclick="uploadToFolder('${folderId}')">
                        <i class="fas fa-upload"></i> Upload Documents
                    </button>
                </div>
            </div>
        `;
        return;
    }

    myDocumentsContainer.innerHTML = `
        <div class="category-header">
            <div class="header-content">
                <h3><i class="fas fa-folder-open"></i> ${folderInfo.name}</h3>
                <div class="folder-meta">
                    <span class="folder-status ${folderInfo.status?.toLowerCase()}">${folderInfo.status || 'Active'}</span>
                    <span class="document-count">${total} document${total !== 1 ? 's' : ''}</span>
                    <span class="created-date">Created ${new Date(folderInfo.createdAt).toLocaleDateString()}</span>
                    ${totalPages > 1 ? `<span class="page-info">Page ${currentPage} of ${totalPages}</span>` : ''}
                </div>
            </div>
            <div class="header-actions">
                <button class="action-btn small secondary" onclick="goToRoot()" title="Back to folders">
                    <i class="fas fa-arrow-left"></i> Back to Folders
                </button>
                <button class="action-btn small primary" onclick="uploadToFolder('${folderId}')" title="Upload documents">
                    <i class="fas fa-upload"></i> Upload
                </button>
            </div>
        </div>
        <div class="documents-grid">
            ${documents.map(doc => createSimplifiedDocumentCard(doc)).join('')}
        </div>
        ${totalPages > 1 ? createPaginationControls(currentPage, totalPages, folderId) : ''}
    `;
}

function createSimplifiedDocumentCard(doc) {
    // Extract document details from the nested structure
    const documentInfo = doc.document_id;
    if (!documentInfo) return '';

    const fileInfo = documentInfo.fileInfo || {};
    const fileExtension = fileInfo.originalName?.split('.').pop()?.toLowerCase() || 'file';
    const iconClass = getFileIcon(fileExtension);
    const uploadDate = new Date(documentInfo.created_at).toLocaleDateString();
    const fileSize = formatFileSize(fileInfo.size);
    const ownerName = documentInfo.owner_id?.name || 'Unknown';
    
    return `
        <div class="document-item">
            <div class="document-icon">
                <i class="${iconClass}"></i>
            </div>
            <div class="document-info">
                <h4 class="document-title">${documentInfo.title}</h4>
                <p class="document-meta">
                    <span><i class="fas fa-file"></i> ${fileInfo.originalName}</span>
                    <span><i class="fas fa-clock"></i> ${uploadDate}</span>
                    <span><i class="fas fa-hdd"></i> ${fileSize}</span>
                </p>
                <p class="document-owner">
                    <i class="fas fa-user"></i> ${ownerName}
                </p>
                <p class="document-status ${documentInfo.status?.toLowerCase()}">
                    <i class="fas fa-circle"></i> ${documentInfo.status}
                </p>
            </div>
            <div class="document-actions">
                <button class="item-action" onclick="downloadDocument('${documentInfo._id}')" title="Download">
                    <i class="fas fa-download"></i>
                </button>
                <button class="item-action" onclick="openShareDocumentModal('${documentInfo._id}', '${documentInfo.title}')" title="Share">
                    <i class="fas fa-share"></i>
                </button>
                <button class="item-action delete-btn" onclick="deleteDocument('${documentInfo._id}')" title="Delete">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        </div>
    `;
}

// Helper function to format file size
function formatFileSize(bytes) {
    if (!bytes) return '0 B';
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return `${(bytes / Math.pow(1024, i)).toFixed(2)} ${sizes[i]}`;
}


function createDocumentCard(document) {
    const fileExtension = document.filename?.split('.').pop()?.toLowerCase() || 'file';
    const iconClass = getFileIcon(fileExtension);
    const uploadDate = new Date(document.uploadedAt || document.createdAt).toLocaleDateString();
    
    return `
        <div class="document-item">
            <div class="document-icon">
                <i class="${iconClass}"></i>
            </div>
            <div class="document-info">
                <h4 class="document-title">${document.title}</h4>
                <p class="document-meta">
                    <span><i class="fas fa-file"></i> ${fileExtension.toUpperCase()}</span>
                    <span><i class="fas fa-calendar"></i> ${uploadDate}</span>
                </p>
                <p class="document-creator">Uploaded by ${document.uploader || document.owner_id?.name || 'Unknown'}</p>
                ${document.description ? `<p class="document-description">${document.description}</p>` : ''}
            </div>
            <div class="document-actions">
                <button class="action-btn small" onclick="downloadDocument('${document._id}')" title="Download">
                    <i class="fas fa-download"></i>
                </button>
                <button class="action-btn small secondary" onclick="viewDocument('${document._id}')" title="View">
                    <i class="fas fa-eye"></i>
                </button>
                <button class="action-btn small danger" onclick="deleteDocument('${document._id}')" title="Delete">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        </div>
    `;
}

function getFileIcon(extension) {
    const iconMap = {
        'pdf': 'fas fa-file-pdf',
        'doc': 'fas fa-file-word',
        'docx': 'fas fa-file-word',
        'xls': 'fas fa-file-excel',
        'xlsx': 'fas fa-file-excel',
        'ppt': 'fas fa-file-powerpoint',
        'pptx': 'fas fa-file-powerpoint',
        'txt': 'fas fa-file-alt',
        'jpg': 'fas fa-file-image',
        'jpeg': 'fas fa-file-image',
        'png': 'fas fa-file-image',
        'gif': 'fas fa-file-image',
        'zip': 'fas fa-file-archive',
        'rar': 'fas fa-file-archive'
    };
    
    return iconMap[extension] || 'fas fa-file';
}

function uploadToFolder(folderId) {
    const uploadFolderSelect = document.getElementById('upload-folder-select');
    if (uploadFolderSelect) {
        uploadFolderSelect.value = folderId;
    }
    openModal('upload-document-modal');
}

async function deleteFolder(folderId) {
    if (!confirm('Are you sure you want to delete this folder? This action cannot be undone.')) {
        return;
    }

    try {
        const token = localStorage.getItem('authToken');
        if (!token) {
            throw new Error('No authentication token found');
        }

        const response = await fetch(`https://department-mangement-system-97wj.onrender.com/api/hod/content/folders/${folderId}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });

        if (response.ok) {
            showAlert('Folder deleted successfully', 'success');
            // Refresh the folders list
            const folders = await fetchFolders();
            displayFolders(folders);
            
            if (currentFolder && currentFolder.id === folderId) {
                goToRoot(); // Go back to root if we were in the deleted folder
            }
        } else {
            const errorData = await response.json();
            showAlert(errorData.message || 'Failed to delete folder', 'error');
        }
    } catch (error) {
        console.error('Error deleting folder:', error);
        showAlert('Error deleting folder', 'error');
    }
}

async function deleteDocument(documentId) {
    if (!confirm('Are you sure you want to delete this document? This action cannot be undone.')) {
        return;
    }

    try {
        const token = localStorage.getItem('authToken');
        if (!token) {
            throw new Error('No authentication token found');
        }

        const response = await fetch(`https://department-mangement-system-97wj.onrender.com/api/hod/documents/${documentId}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (response.ok) {
            showAlert('Document deleted successfully', 'success');
            
            if (currentFolder) {
                // Refresh folder contents if viewing a folder
                const documents = await fetchFolderDocuments(currentFolder.id);
                displayFolderContents(currentFolder.id, documents);
            } else {
                // Refresh folders display to update document counts
                const folders = await fetchFolders();
                displayFolders(folders);
            }
        } else {
            const errorData = await response.json();
            throw new Error(errorData.message || `Failed to delete document: ${response.status} ${response.statusText}`);
        }
    } catch (error) {
        console.error('Error deleting document:', error);
        showAlert(error.message || 'Failed to delete document', 'error');
    }
}

async function downloadDocument(documentId) {
    try {
        const token = localStorage.getItem('authToken');
        if (!token) {
            throw new Error('No authentication token found');
        }

        const response = await fetch(`https://department-mangement-system-97wj.onrender.com/api/files/download/${documentId}`, {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (!response.ok) {
            throw new Error('Failed to download document');
        }

        // Get the filename from the content-disposition header if available
        const contentDisposition = response.headers.get('content-disposition');
        let filename = '';
        if (contentDisposition) {
            const filenameMatch = contentDisposition.match(/filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/);
            if (filenameMatch && filenameMatch[1]) {
                filename = filenameMatch[1].replace(/['"]/g, '');
            }
        }

        // Create a blob from the response
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = filename || 'document'; // Use extracted filename or default
        document.body.appendChild(link);
        link.click();
        
        // Cleanup
        window.URL.revokeObjectURL(url);
        document.body.removeChild(link);
    } catch (error) {
        console.error('Error downloading document:', error);
        showAlert(error.message || 'Failed to download document', 'error');
    }
}

function viewDocument(documentId) {
    const viewUrl = `https://department-mangement-system-97wj.onrender.com/api/hod/content/documents/${documentId}/view`;
    window.open(viewUrl, '_blank');
}

// Search functionality
function initializeSearchFunctionality() {
    const searchInput = document.getElementById('document-search');
    if (searchInput) {
        // Clear any existing listeners
        searchInput.removeEventListener('input', handleSearch);
        searchInput.removeEventListener('keydown', handleSearchKeydown);
        
        // Add new listeners
        searchInput.addEventListener('input', handleSearch);
        searchInput.addEventListener('keydown', handleSearchKeydown);
    }
}

function handleSearch(event) {
    const query = event.target.value.trim();
    searchQuery = query.toLowerCase();
    
    // Debounce search to avoid too many calls
    clearTimeout(window.searchTimeout);
    window.searchTimeout = setTimeout(() => {
        performSearch(searchQuery);
    }, 300);
}

function handleSearchKeydown(event) {
    if (event.key === 'Enter') {
        event.preventDefault();
        const query = event.target.value.trim();
        searchQuery = query.toLowerCase();
        performSearch(searchQuery);
    }
    
    if (event.key === 'Escape') {
        event.target.value = '';
        clearSearch();
    }
}

async function performSearch(query) {
    const myDocumentsContainer = document.getElementById('my-documents');
    
    if (!query) {
        clearSearch();
        return;
    }
    
    isSearchMode = true;
    
    // Show loading state
    if (myDocumentsContainer) {
        const loading = createLoadingState();
        myDocumentsContainer.innerHTML = '';
        myDocumentsContainer.appendChild(loading);
    }
    
    try {
        // Search in folders and documents
        const searchResults = await searchFoldersAndDocuments(query);
        displaySearchResults(searchResults, query);
    } catch (error) {
        console.error('Error performing search:', error);
        if (myDocumentsContainer) {
            myDocumentsContainer.innerHTML = `
                <div class="error-state">
                    <i class="fas fa-exclamation-triangle"></i>
                    <p>Failed to search. Please try again.</p>
                    <button class="action-btn primary" onclick="clearSearch()">Clear Search</button>
                </div>
            `;
        }
    }
}

async function searchFoldersAndDocuments(query) {
    const results = {
        folders: [],
        documents: [],
        totalResults: 0
    };
    
    // Search in folder names
    allFolders.forEach(folder => {
        if (folder.name?.toLowerCase().includes(query)) {
            results.folders.push(folder);
        }
    });
    
    // Search in documents across all folders
    for (const folderId of Object.keys(folderDocuments)) {
        const documents = folderDocuments[folderId] || [];
        const folderInfo = allFolders.find(f => f._id === folderId);
        
        documents.forEach(doc => {
            if (doc.title?.toLowerCase().includes(query) || doc.filename?.toLowerCase().includes(query)) {                
                results.documents.push({
                    ...doc,
                    folderName: folderInfo?.name || 'Unknown Folder',
                    folderId: folderId
                });
            }
        });
    }
    
    results.totalResults = results.folders.length + results.documents.length;
    return results;
}

function displaySearchResults(results, query) {
    const myDocumentsContainer = document.getElementById('my-documents');
    if (!myDocumentsContainer) return;
    
    const { folders, documents, totalResults } = results;
    
    if (totalResults === 0) {
        myDocumentsContainer.innerHTML = `
            <div class="search-empty-state">
                <div class="empty-icon">
                    <i class="fas fa-search"></i>
                </div>
                <h3>No Results Found</h3>
                <p>No folders or documents found matching "<strong>${query}</strong>"</p>
                <div class="empty-actions">
                    <button class="action-btn secondary" onclick="clearSearch()">
                        <i class="fas fa-times"></i> Clear Search
                    </button>
                </div>
            </div>
        `;
        return;
    }
    
    let resultsHTML = `
        <div class="search-results-header">
            <h3><i class="fas fa-search"></i> Search Results for "${query}"</h3>
            <div class="search-stats">
                <span class="category-count">${totalResults} result${totalResults !== 1 ? 's' : ''}</span>
                <button class="action-btn small secondary" onclick="clearSearch()" title="Clear search">
                    <i class="fas fa-times"></i> Clear Search
                </button>
            </div>
        </div>
        <div class="search-results-content">
    `;
    
    // Display matching folders
    if (folders.length > 0) {
        resultsHTML += `
            <div class="search-section">
                <h4 class="search-section-title">
                    <i class="fas fa-folder"></i> Folders (${folders.length})
                </h4>
                <div class="documents-grid">
                    ${folders.map(folder => createSimplifiedSearchFolderCard(folder)).join('')}
                </div>
            </div>
        `;
    }
    
    // Display matching documents
    if (documents.length > 0) {
        resultsHTML += `
            <div class="search-section">
                <h4 class="search-section-title">
                    <i class="fas fa-file-alt"></i> Documents (${documents.length})
                </h4>
                <div class="documents-grid">
                    ${documents.map(doc => createSimplifiedSearchDocumentCard(doc)).join('')}
                </div>
            </div>
        `;
    }
    
    resultsHTML += '</div>';
    myDocumentsContainer.innerHTML = resultsHTML;
}

function createSimplifiedSearchFolderCard(folder) {
    const createdDate = new Date(folder.createdAt).toLocaleDateString();
    const folderName = folder.name || 'Untitled Folder';
    
    return `
        <div class="document-item folder-item search-result" data-folder-id="${folder._id}">
            <div class="document-icon">
                <i class="fas fa-folder"></i>
            </div>
            <div class="document-info">
                <h4 class="document-title">${folderName}</h4>
                <p class="document-meta">Created ${createdDate}</p>
            </div>
            <div class="document-actions">
                <button class="item-action" onclick="openFolder('${folder._id}', '${folderName}')" title="Open folder">
                    <i class="fas fa-folder-open"></i>
                </button>
            </div>
        </div>
    `;
}

function createSimplifiedSearchDocumentCard(document) {
    const uploadDate = new Date(document.uploadedAt || document.createdAt || Date.now()).toLocaleDateString();
    const title = document.title || '';
    
    return `
        <div class="document-item search-result">
            <div class="document-icon">
                <i class="fas fa-file"></i>
            </div>
            <div class="document-info">
                <h4 class="document-title">${title}</h4>
                <p class="document-meta">Created ${uploadDate}</p>
            </div>
            <div class="document-actions">
                <button class="item-action" onclick="downloadDocument('${document._id}')" title="Download">
                    <i class="fas fa-download"></i>
                </button>
                <button class="item-action" onclick="openShareDocumentModal('${document._id}', '${document.title}')" title="Share">
                    <i class="fas fa-share"></i>
                </button>
                <button class="item-action delete-btn" onclick="deleteDocument('${document._id}')" title="Delete">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        </div>
    `;
}

function createSearchFolderCard(folder, query) {
    const documentCount = folder.documentCount || 0;
    const createdDate = folder.createdAt ? new Date(folder.createdAt).toLocaleDateString() : 'Unknown';
    const folderName = folder.name || 'Untitled Folder';
    const creatorName = folder.owner_id?.name || 'Unknown';
    const highlightedName = highlightSearchTerm(folderName, query);
    
    return `
        <div class="document-item folder-item search-result" data-folder-id="${folder._id}">
            <div class="document-icon">
                <i class="fas fa-folder"></i>
            </div>
            <div class="document-info">
                <h4 class="document-title">${highlightedName}</h4>
                <p class="document-meta">
                    <span><i class="fas fa-file"></i> ${documentCount} document${documentCount !== 1 ? 's' : ''}</span>
                    <span><i class="fas fa-calendar"></i> ${createdDate}</span>
                </p>
                <p class="document-creator">Created by ${creatorName}</p>
                <p class="search-match-info">
                    <i class="fas fa-search"></i> Found in folder name
                </p>
            </div>
            <div class="document-actions">
                <button class="action-btn small" onclick="openFolderFromSearch('${folder._id}', '${folderName}')" title="Open folder">
                    <i class="fas fa-folder-open"></i>
                </button>
                <button class="action-btn small secondary" onclick="uploadToFolder('${folder._id}')" title="Upload to folder">
                    <i class="fas fa-upload"></i>
                </button>
                <button class="action-btn small danger" onclick="deleteFolder('${folder._id}')" title="Delete folder">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        </div>
    `;
}

function createSearchDocumentCard(document, query) {
    const filename = document.filename || '';
    const fileExtension = filename.split('.').pop()?.toLowerCase() || 'file';
    const iconClass = getFileIcon(fileExtension);
    const uploadDate = new Date(document.uploadedAt || document.createdAt || Date.now()).toLocaleDateString();
    const title = document.title || '';
    const highlightedTitle = highlightSearchTerm(title, query);
    
    return `
        <div class="document-item search-result">
            <div class="document-icon">
                <i class="${iconClass}"></i>
            </div>
            <div class="document-info">
                <h4 class="document-title">${highlightedTitle}</h4>
                <p class="document-meta">
                    <span><i class="fas fa-file"></i> ${fileExtension.toUpperCase()}</span>
                    <span><i class="fas fa-calendar"></i> ${uploadDate}</span>
                </p>
                <p class="document-creator">Uploaded by ${document.uploader || document.owner_id?.name || 'Unknown'}</p>
                <p class="document-folder-info">
                    <i class="fas fa-folder"></i> In folder: ${document.folderName || 'Unknown'}
                </p>
                ${document.description ? `<p class="document-description">${highlightSearchTerm(document.description, query)}</p>` : ''}
            </div>
            <div class="document-actions">
                <button class="action-btn small" onclick="downloadDocument('${document._id}')" title="Download">
                    <i class="fas fa-download"></i>
                </button>
                <button class="action-btn small secondary" onclick="viewDocument('${document._id}')" title="View">
                    <i class="fas fa-eye"></i>
                </button>
                <button class="action-btn small" onclick="openFolderFromSearch('${document.folderId}', '${document.folderName}')" title="Go to folder">
                    <i class="fas fa-folder-open"></i>
                </button>
                <button class="action-btn small danger" onclick="deleteDocument('${document._id}')" title="Delete">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        </div>
    `;
}

function highlightSearchTerm(text, query) {
    if (!text || !query) return text || '';
    const safeText = String(text);
    const regex = new RegExp(`(${query})`, 'gi');
    return safeText.replace(regex, '<mark class="search-highlight">$1</mark>');
}

function openFolderFromSearch(folderId, folderName) {
    clearSearch();
    openFolder(folderId, folderName);
}

function clearSearch() {
    isSearchMode = false;
    searchQuery = '';
    
    // Clear search input
    const searchInput = document.getElementById('document-search');
    if (searchInput) {
        searchInput.value = '';
    }
    
    // Return to normal folder view
    displayFoldersWithDocuments();
    
    // Update breadcrumb
    updateBreadcrumb();
}

// Share document modal handling
async function openShareDocumentModal(documentId, documentTitle) {
    const modal = document.getElementById('share-document-modal');
    const shareDocumentId = document.getElementById('share-document-id');
    const shareDocumentTitle = modal.querySelector('.share-document-title');
    const shareUsersSelect = document.getElementById('share-users-select');
    const roleFilter = document.getElementById('share-role-filter');
    const searchInput = document.getElementById('share-search-input');
    
    // Set document info
    shareDocumentId.value = documentId;
    shareDocumentTitle.textContent = documentTitle;
    
    // Reset filters
    roleFilter.value = '';
    searchInput.value = '';
    
    try {
        await loadShareableUsers();
        openModal('share-document-modal');

        // Set up event listeners for search and filter
        roleFilter.onchange = () => loadShareableUsers();
        
        let searchTimeout;
        searchInput.oninput = (e) => {
            clearTimeout(searchTimeout);
            searchTimeout = setTimeout(() => {
                loadShareableUsers();
            }, 300); // Debounce search for 300ms
        };
    } catch (error) {
        console.error('Error loading users for sharing:', error);
        showAlert('Failed to load users. Please try again.', 'error');
    }
}

async function loadShareableUsers(page = 1) {
    const shareUsersSelect = document.getElementById('share-users-select');
    const roleFilter = document.getElementById('share-role-filter');
    const searchInput = document.getElementById('share-search-input');
    const paginationInfo = document.querySelector('.users-pagination .pagination-info');
    const prevButton = document.querySelector('.users-pagination .prev-page');
    const nextButton = document.querySelector('.users-pagination .next-page');
    const pageNumbers = document.querySelector('.users-pagination .page-numbers');
    
    try {
        const role = roleFilter.value;
        const search = searchInput.value.trim();
        const users = await fetchShareableUsers({ role, search, page });
        
        // Clear and populate users select
        shareUsersSelect.innerHTML = '';
        users.users.forEach(user => {
            const option = document.createElement('option');
            option.value = user._id;
            option.textContent = formatUserOption(user);
            shareUsersSelect.appendChild(option);
        });
        
        // Update pagination info
        if (paginationInfo) {
            const { current, total, count, totalRecords } = users.pagination;
            paginationInfo.textContent = `Showing ${count} of ${totalRecords} users${search ? ' matching search' : ''}`;
            
            // Update pagination buttons
            if (prevButton) prevButton.disabled = current <= 1;
            if (nextButton) nextButton.disabled = current >= total;
            
            // Create page numbers
            if (pageNumbers) {
                pageNumbers.innerHTML = '';
                
                for (let i = Math.max(1, current - 2); i <= Math.min(total, current + 2); i++) {
                    const pageBtn = document.createElement('button');
                    pageBtn.type = 'button';
                    pageBtn.className = `page-btn${i === current ? ' active' : ''}`;
                    pageBtn.textContent = i;
                    pageBtn.onclick = () => loadShareableUsers(i);
                    pageNumbers.appendChild(pageBtn);
                }
            }
            
            // Add pagination button handlers
            if (prevButton) {
                prevButton.onclick = () => loadShareableUsers(current - 1);
            }
            if (nextButton) {
                nextButton.onclick = () => loadShareableUsers(current + 1);
            }
        }
        
        return users;
    } catch (error) {
        console.error('Error loading users:', error);
        showAlert('Failed to load users. Please try again.', 'error');
        return { users: [], pagination: { current: 1, total: 1, count: 0, totalRecords: 0 } };
    }
}

function formatUserOption(user) {
    let text = `${user.name} (${user.role})`;
    if (user.role === 'Student') {
        text += ` - Level ${user.level}`;
        if (user.studentId) {
            text += ` [${user.studentId}]`;
        }
    }
    return text;
}

// Handle document sharing form submission
document.getElementById('share-document-form')?.addEventListener('submit', async function(e) {
    e.preventDefault();
    
    const documentId = document.getElementById('share-document-id').value;
    const selectedUsers = Array.from(document.getElementById('share-users-select').selectedOptions)
        .map(option => option.value);
    
    if (selectedUsers.length === 0) {
        showAlert('Please select at least one user to share with', 'error');
        return;
    }
    
    const submitButton = this.querySelector('button[type="submit"]');
    submitButton.disabled = true;
    submitButton.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Sharing...';
    
    try {
        await shareDocument(documentId, selectedUsers);
        closeModal('share-document-modal');
    } catch (error) {
        console.error('Error sharing document:', error);
        // Error is already handled in shareDocument function
    } finally {
        submitButton.disabled = false;
        submitButton.innerHTML = '<i class="fas fa-share"></i> Share Document';
    }
});

// Function to load documents section
async function loadDocumentsSection() {
    const myDocumentsContainer = document.getElementById('my-documents');
    if (myDocumentsContainer) {
        const loading = createLoadingState();
        myDocumentsContainer.innerHTML = '';
        myDocumentsContainer.appendChild(loading);
    }
    
    try {
        const folders = await fetchFolders();
        // Load documents for all folders to enable search
        await loadAllFolderDocuments();
        displayFolders(folders);
        // Initialize search functionality
        initializeSearchFunctionality();
    } catch (error) {
        console.error('Error loading documents section:', error);
        if (myDocumentsContainer) {
            myDocumentsContainer.innerHTML = `
                <div class="error-state">
                    <i class="fas fa-exclamation-triangle"></i>
                    <p>Failed to load folders. Please try again.</p>
                    <button class="action-btn primary" onclick="loadDocumentsSection()">Retry</button>
                </div>
            `;
        }
    }
}

// Function to load documents for all folders (for search functionality)
async function loadAllFolderDocuments() {
    folderDocuments = {};
    
    // Load documents for each folder
    for (const folder of allFolders) {
        try {
            const response = await fetch(`https://department-mangement-system-97wj.onrender.com/api/hod/content/folders/${folder._id}/documents`, {
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('authToken')}`,
                    'Content-Type': 'application/json'
                }
            });

            if (response.ok) {
                const data = await response.json();
                folderDocuments[folder._id] = data.documents || [];
            } else {
                folderDocuments[folder._id] = [];
            }
        } catch (error) {
            console.error(`Error fetching documents for folder ${folder._id}:`, error);
            folderDocuments[folder._id] = [];
        }
    }
}

// Function to display notifications
function displayNotifications(notificationsData) {
    const notificationsList = document.getElementById('sent-notifications');
    if (!notificationsList) return;

    notificationsList.innerHTML = ''; // Clear existing notifications

    if (notificationsData.notifications.length === 0) {
        notificationsList.innerHTML = '<li class="no-notifications">No notifications received</li>';
        return;
    }

    notificationsData.notifications.forEach(notification => {
        const notificationItem = document.createElement('li');
        notificationItem.className = `notification-item ${notification.read ? 'read' : 'unread'}`;
        
        const sentDate = new Date(notification.sent_at).toLocaleString();
        
        notificationItem.innerHTML = `
            <div class="notification-header">
                <h4>${notification.title}</h4>
                <div class="notification-meta">
                    <span class="notification-date">${sentDate}</span>
                    ${!notification.read ? '<span class="unread-badge">New</span>' : ''}
                </div>
            </div>
            <p class="notification-sender">From: ${notification.sender_id.name} (${notification.sender_id.role})</p>
            <p class="notification-message">${notification.message}</p>
            <div class="notification-actions">
                ${!notification.read ? `<button class="action-btn mark-read-btn" data-notification-id="${notification._id}">Mark as Read</button>` : ''}
                <button class="action-btn delete-btn" data-notification-id="${notification._id}">Delete</button>
            </div>
        `;
        
        notificationsList.appendChild(notificationItem);
    });

    // Add pagination if needed
    if (notificationsData.totalPages > 1) {
        addNotificationPagination(notificationsData.currentPage, notificationsData.totalPages);
    }

    // Update unread count in navigation if available
    updateUnreadCount(notificationsData.unreadCount);
}

// Function to add notification pagination
function addNotificationPagination(currentPage, totalPages) {
    const notificationsList = document.getElementById('sent-notifications');
    const existingPagination = notificationsList.parentNode.querySelector('.notification-pagination');
    if (existingPagination) {
        existingPagination.remove();
    }

    const paginationDiv = document.createElement('div');
    paginationDiv.className = 'notification-pagination';
    
    let paginationHTML = '<div class="pagination-controls">';
    
    // Previous button
    if (currentPage > 1) {
        paginationHTML += `<button class="page-btn" data-page="${currentPage - 1}">Previous</button>`;
    }
    
    // Page numbers
    for (let i = Math.max(1, currentPage - 2); i <= Math.min(totalPages, currentPage + 2); i++) {
        paginationHTML += `<button class="page-btn ${i === currentPage ? 'active' : ''}" data-page="${i}">${i}</button>`;
    }
    
    // Next button
    if (currentPage < totalPages) {
        paginationHTML += `<button class="page-btn" data-page="${currentPage + 1}">Next</button>`;
    }
    
    paginationHTML += '</div>';
    paginationDiv.innerHTML = paginationHTML;
    
    notificationsList.parentNode.appendChild(paginationDiv);
    
    // Add event listeners to pagination buttons
    paginationDiv.querySelectorAll('.page-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const page = parseInt(e.target.dataset.page);
            loadNotificationsPage(page);
        });
    });
}

// Function to update unread count badge
function updateUnreadCount(unreadCount) {
    const notificationLink = document.querySelector('a[href="#notifications"]');
    if (notificationLink) {
        // Remove existing badge
        const existingBadge = notificationLink.querySelector('.unread-badge');
        if (existingBadge) {
            existingBadge.remove();
        }
        
        // Add new badge if there are unread notifications
        if (unreadCount > 0) {
            const badge = document.createElement('span');
            badge.className = 'unread-badge';
            badge.textContent = unreadCount > 99 ? '99+' : unreadCount;
            notificationLink.appendChild(badge);
        }
    }
}

// Function to load notifications page
async function loadNotificationsPage(page = 1) {
    const filterSelect = document.getElementById('notification-filter');
    const filterValue = filterSelect ? filterSelect.value : '';
    
    let readFilter = null;
    if (filterValue === 'unread') {
        readFilter = false;
    } else if (filterValue === 'read') {
        readFilter = true;
    }
    
    const notificationsData = await fetchNotifications(page, 10, readFilter);
    displayNotifications(notificationsData);
}



    // Function to fetch users for document sharing
    async function fetchShareableUsers({ role = '', search = '', page = 1, limit = 20 } = {}) {
      try {
        const token = localStorage.getItem('authToken');
        if (!token) {
          throw new Error('No authentication token found');
        }

        // Build query parameters
        const shareParams = new URLSearchParams();
        if (role) shareParams.append('role', role);
        if (search) shareParams.append('search', search);
        shareParams.append('page', page.toString());
        shareParams.append('limit', limit.toString());

  const shareableApiUrl = `https://department-mangement-system-97wj.onrender.com/api/hod/files/users?${shareParams}`;
        console.log('Fetching shareable users from:', shareableApiUrl);

        const response = await fetch(shareableApiUrl, {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        });

        if (!response.ok) {
          const errorData = await response.json().catch(() => null);
          throw new Error(errorData?.message || `Failed to fetch users: ${response.status}`);
        }

        const data = await response.json();
        console.log('Shareable users data received:', data);

        if (!data.success) {
          throw new Error(data.message || 'Failed to fetch users');
        }

        return {
          users: data.data.users,
          pagination: data.data.pagination
        };
      } catch (error) {
        console.error('Error fetching shareable users:', error);
        showAlert(error.message || 'Failed to load users', 'error');
        return {
          users: [],
          pagination: {
            current: 1,
            total: 1,
            count: 0,
            totalRecords: 0
          }
        };
      }
    }

    // Function to fetch sent notifications
    async function fetchSentNotifications(page = 1, limit = 10) {
      try {
        const token = localStorage.getItem('authToken');
        if (!token) {
          throw new Error('No authentication token found');
        }

        const params = new URLSearchParams({
          page: page.toString(),
          limit: limit.toString()
        });

        const url = `https://department-mangement-system-97wj.onrender.com/api/hod/notifications/sent?${params}`;
        console.log('Fetching sent notifications from:', url);

        const response = await fetch(url, {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        });

        if (!response.ok) {
          const errorText = await response.text();
          console.error('Error response:', errorText);
          throw new Error(`Failed to fetch notifications: ${response.status} ${response.statusText}`);
        }

        const data = await response.json();
        console.log('Sent notifications data received:', data);
        
        return {
          notifications: data.notifications || [],
          totalPages: data.totalPages || 1,
          currentPage: data.currentPage || 1,
          total: data.total || 0
        };
      } catch (error) {
        console.error('Error fetching sent notifications:', error);
        alert('Failed to load sent notifications. Please refresh the page.');
        return {
          notifications: [],
          totalPages: 1,
          currentPage: 1,
          total: 0
        };
      }
    }

    // Function to share document with users
    async function shareDocument(documentId, userIds) {
        try {
            const token = localStorage.getItem('authToken');
            if (!token) {
                throw new Error('No authentication token found');
            }

      const response = await fetch(`https://department-mangement-system-97wj.onrender.com/api/hod/files/documents/${documentId}/share`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    user_ids: userIds
                })
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.message || 'Failed to share document');
            }

            const data = await response.json();
            console.log('Document shared successfully:', data);

            // Show success message with shared count and any errors
            const successCount = data.data.shares.length;
            let message = `Document shared with ${successCount} user(s)`;
            
            if (data.data.errors && data.data.errors.length > 0) {
                const errorCount = data.data.errors.length;
                message += `. ${errorCount} error(s) occurred.`;
                console.warn('Share errors:', data.data.errors);
            }
            
            showAlert(message, 'success');
            return data;
        } catch (error) {
            console.error('Error sharing document:', error);
            showAlert(error.message || 'Failed to share document', 'error');
            throw error;
        }
    }

    // Function to send notification to specific users
    async function sendNotificationToUsers(title, message, receiverIds) {
      try {
        const token = localStorage.getItem('authToken');
        if (!token) {
          throw new Error('No authentication token found');
        }

        const requestBody = receiverIds.length === 1 
          ? { title, message, receiver_id: receiverIds[0] }
          : { title, message, receiver_ids: receiverIds };

        console.log('Sending notification to users:', requestBody);

        const response = await fetch('https://department-mangement-system-97wj.onrender.com/api/hod/notifications', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(requestBody)
        });

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({ message: 'Failed to send notification' }));
          throw new Error(errorData.message || `Failed to send notification: ${response.status}`);
        }

        const data = await response.json();
        console.log('Notification sent successfully:', data);
        
        // Show success message
        const recipientCount = receiverIds.length;
        showAlert(
          `Notification sent successfully to ${recipientCount} recipient${recipientCount !== 1 ? 's' : ''}`,
          'success'
        );
        
        // Clear the form
        clearNotificationForm();
        
        return data;
      } catch (error) {
        console.error('Error sending notification:', error);
        showAlert(error.message || 'Failed to send notification', 'error');
        throw error;
      }
    }

    // Function to send department notification
    async function sendDepartmentNotification(title, message, roles) {
      try {
        const token = localStorage.getItem('authToken');
        if (!token) {
          throw new Error('No authentication token found');
        }

        const requestBody = { title, message, roles };
        console.log('Sending department notification:', requestBody);

        const response = await fetch('https://department-mangement-system-97wj.onrender.com/api/hod/notifications/department', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(requestBody)
        });

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({ message: 'Failed to send department notification' }));
          throw new Error(errorData.message || `Failed to send department notification: ${response.status}`);
        }

        const data = await response.json();
        console.log('Department notification sent successfully:', data);
        
        // Show success message
        const rolesList = roles.join(', ');
        showAlert(
          `Department notification sent successfully to roles: ${rolesList}`,
          'success'
        );
        
        // Clear the form
        clearNotificationForm();
        
        return data;
      } catch (error) {
        console.error('Error sending department notification:', error);
        showAlert(error.message || 'Failed to send department notification', 'error');
        throw error;
      }
    }

    // Handler for the send notification form
    async function handleSendNotification(event) {
      event.preventDefault();
      
      const notificationType = document.querySelector('input[name="notification-type"]:checked')?.value;
      const title = document.getElementById('notification-title')?.value.trim() || '';
      const message = document.getElementById('notification-message')?.value.trim() || '';
      const submitButton = event.target.querySelector('button[type="submit"]');
      
      if (!notificationType) {
        showAlert('Please select a notification type', 'error');
        return;
      }
      
      if (!title || !message) {
        showAlert('Please fill in both title and message', 'error');
        return;
      }
      
      try {
        submitButton.disabled = true;
        submitButton.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Sending...';
        
        if (notificationType === 'specific') {
          // Get selected users
          const recipientsSelect = document.getElementById('notification-recipients');
          if (!recipientsSelect) {
            showAlert('Recipients select not found', 'error');
            return;
          }
          
          const selectedUsers = Array.from(recipientsSelect.selectedOptions)
            .map(option => option.value);
          
          if (selectedUsers.length === 0) {
            showAlert('Please select at least one recipient', 'error');
            return;
          }
          
          await sendNotificationToUsers(title, message, selectedUsers);
          
        } else if (notificationType === 'department') {
          // Get selected roles
          const selectedRoles = Array.from(document.querySelectorAll('input[name="department-roles"]:checked'))
            .map(checkbox => checkbox.value);
          
          if (selectedRoles.length === 0) {
            showAlert('Please select at least one role', 'error');
            return;
          }
          
          await sendDepartmentNotification(title, message, selectedRoles);
        }
        
      } catch (error) {
        console.error('Error sending notification:', error);
        // Error is already handled in the individual send functions
      } finally {
        submitButton.disabled = false;
        submitButton.innerHTML = '<i class="fas fa-paper-plane"></i> Send Notification';
      }
    }

    // Function to clear notification form
    function clearNotificationForm() {
      const form = document.getElementById('send-notification-form');
      if (form) {
        form.reset();
        // Reset any multi-select dropdowns
        const selects = form.querySelectorAll('select[multiple]');
        selects.forEach(select => {
          Array.from(select.options).forEach(option => {
            option.selected = false;
          });
        });
      }
    }

    // Function to toggle notification recipients based on type
    function toggleNotificationRecipients(type) {
      const userSelectGroup = document.getElementById('user-select-group');
      const roleSelectGroup = document.getElementById('role-select-group');
      
      if (type === 'specific') {
        userSelectGroup.style.display = 'block';
        roleSelectGroup.style.display = 'none';
      } else if (type === 'department') {
        userSelectGroup.style.display = 'none';
        roleSelectGroup.style.display = 'block';
      }
    }

    // Add event listeners for notification functionality
    document.addEventListener('DOMContentLoaded', function() {
      const notificationTypeSelect = document.getElementById('notification-type');
      const sendNotificationForm = document.getElementById('send-notification-form');
      
      if (notificationTypeSelect) {
        notificationTypeSelect.addEventListener('change', (e) => {
          toggleNotificationRecipients(e.target.value);
        });
      }
      
      if (sendNotificationForm) {
        sendNotificationForm.addEventListener('submit', handleSendNotification);
      }
    });

    // Function to display sent notifications
    function displaySentNotifications(notificationsData) {
      const { notifications, totalPages, currentPage, total } = notificationsData;
      
      const notificationsList = document.getElementById('sent-notifications');
      notificationsList.innerHTML = ''; // Clear existing notifications
      
      notifications.forEach(notification => {
        const notificationItem = document.createElement('li');
        const createdDate = new Date(notification.createdAt).toLocaleString();
        
        notificationItem.innerHTML = `
          <div class="notification-item">
            <div class="notification-header">
              <h4>${notification.title}</h4>
              <span class="notification-date">${createdDate}</span>
            </div>
            <p class="notification-message">${notification.message}</p>
            <p class="notification-recipients">
              <strong>Recipients:</strong> ${notification.recipients || 'Department roles: ' + (notification.roles ? notification.roles.join(', ') : 'N/A')}
            </p>
          </div>
        `;
        notificationsList.appendChild(notificationItem);
      });

      // If no notifications, show a message
      if (notifications.length === 0) {
        const noNotifications = document.createElement('li');
        noNotifications.innerHTML = `
          <div class="text-center">No sent notifications found</div>
        `;
        notificationsList.appendChild(noNotifications);
      }

      // Create or update pagination controls for notifications
      createNotificationsPaginationControls(totalPages, currentPage, total);
    }

    // Function to create pagination controls for notifications
    function createNotificationsPaginationControls(totalPages, currentPage, total) {
      const notificationsCard = document.querySelector('#notifications .card:nth-child(2)');
      let paginationContainer = notificationsCard.querySelector('.notifications-pagination-container');
      
      if (!paginationContainer) {
        paginationContainer = document.createElement('div');
        paginationContainer.className = 'notifications-pagination-container pagination-container';
        notificationsCard.appendChild(paginationContainer);
      }
      
      paginationContainer.innerHTML = `
        <div class="pagination-info">
          Showing page ${currentPage} of ${totalPages} (${total} total notifications)
        </div>
        <div class="pagination-controls">
          <button class="pagination-btn" id="notifications-first-page" ${currentPage === 1 ? 'disabled' : ''}>
            <i class="fas fa-angle-double-left"></i> First
          </button>
          <button class="pagination-btn" id="notifications-prev-page" ${currentPage === 1 ? 'disabled' : ''}>
            <i class="fas fa-angle-left"></i> Previous
          </button>
          <span class="page-numbers">
            ${generateNotificationsPageNumbers(currentPage, totalPages)}
          </span>
          <button class="pagination-btn" id="notifications-next-page" ${currentPage === totalPages ? 'disabled' : ''}>
            Next <i class="fas fa-angle-right"></i>
          </button>
          <button class="pagination-btn" id="notifications-last-page" ${currentPage === totalPages ? 'disabled' : ''}>
            Last <i class="fas fa-angle-double-right"></i>
          </button>
        </div>
      `;
      
      // Add event listeners for notifications pagination
      addNotificationsPaginationListeners(currentPage, totalPages);
    }

    // Function to generate page numbers for notifications
    function generateNotificationsPageNumbers(currentPage, totalPages) {
      let pages = '';
      const maxVisiblePages = 5;
      let startPage = Math.max(1, currentPage - Math.floor(maxVisiblePages / 2));
      let endPage = Math.min(totalPages, startPage + maxVisiblePages - 1);
      
      if (endPage - startPage + 1 < maxVisiblePages) {
        startPage = Math.max(1, endPage - maxVisiblePages + 1);
      }
      
      for (let i = startPage; i <= endPage; i++) {
        pages += `
          <button class="page-number notifications-page-number ${i === currentPage ? 'active' : ''}" data-page="${i}">
            ${i}
          </button>
        `;
      }
      
      return pages;
    }

    // Function to add pagination event listeners for notifications
    function addNotificationsPaginationListeners(currentPage, totalPages) {
      document.getElementById('notifications-first-page')?.addEventListener('click', () => {
        loadNotificationsPage(1);
      });
      
      document.getElementById('notifications-prev-page')?.addEventListener('click', () => {
        const prevPage = Math.max(1, currentPage - 1);
        loadNotificationsPage(prevPage);
      });
      
      document.getElementById('notifications-next-page')?.addEventListener('click', () => {
        const nextPage = Math.min(totalPages, currentPage + 1);
        loadNotificationsPage(nextPage);
      });
      
      document.getElementById('notifications-last-page')?.addEventListener('click', () => {
        loadNotificationsPage(totalPages);
      });
      
      document.querySelectorAll('.notifications-page-number').forEach(btn => {
        btn.addEventListener('click', (e) => {
          const page = parseInt(e.target.dataset.page);
          loadNotificationsPage(page);
        });
      });
    }

    // Function to load a specific page of notifications
    async function loadNotificationsPage(page) {
      page = Math.max(1, parseInt(page));
      
    const loadingDiv = createLoadingState();
    const notificationsList = document.getElementById('sent-notifications');
      if (notificationsList && notificationsList.parentNode) {
        notificationsList.parentNode.insertBefore(loadingDiv, notificationsList);
      }
      
      try {
        console.log('Loading notifications page:', page);
        const notificationsData = await fetchSentNotifications(page);
        displaySentNotifications(notificationsData);
      } finally {
        loadingDiv.remove();
      }
    }

document.addEventListener('DOMContentLoaded', async function() {
    // Fetch and display courses with pagination
    const coursesData = await fetchDepartmentCourses();
    displayCourses(coursesData);
    
    // Populate course dropdowns with all courses
    await populateCourseDropdowns();

    // Navigation Logic
    const navLinks = document.querySelectorAll('nav ul li a');
    const sections = document.querySelectorAll('main section');
    const hamburger = document.getElementById('hamburger-menu');
    const navList = document.getElementById('main-nav');
  
    // Toggle mobile menu
    hamburger.addEventListener('click', () => {
      hamburger.classList.toggle('active');
      navList.classList.toggle('active');
    });
  
    // Show section based on URL hash
    function showSection(sectionId = 'course-management') {
      sections.forEach(section => {
        section.classList.remove('active');
        if (section.id === sectionId) {
          section.classList.add('active');
        }
      });
  
      navLinks.forEach(link => {
        link.classList.remove('active');
        if (link.getAttribute('href') === `#${sectionId}`) {
          link.classList.add('active');
        }
      });
      
      // Load content for specific sections
      if (sectionId === 'documents') {
        loadDocumentsSection();
      }
    }
  
    // Set initial section
    const initialSection = window.location.hash.substring(1) || 'course-management';
    showSection(initialSection);
    
    // If starting on lecturer assignment section, fetch lecturers and assignments
    if (initialSection === 'lecturer-assignment') {
      const [lecturers, assignments] = await Promise.all([
        fetchAvailableLecturers(),
        fetchCourseAssignments()
      ]);
      
      displayLecturers(lecturers);
      displayCourseAssignments(assignments);
      
      // Populate course dropdown with all available courses
      await populateCourseDropdowns();
    }

    // If starting on documents section, fetch folders
    if (initialSection === 'documents') {
      loadDocumentsSection();
    }

    // If starting on profile section, fetch profile data
    if (initialSection === 'profile') {
      const profileData = await fetchUserProfile();
      if (profileData) {
        displayProfileData(profileData);
      }
    }

    // If starting on notifications section, fetch notifications
    if (initialSection === 'notifications') {
      const notificationsData = await fetchNotifications();
      displayNotifications(notificationsData);
    }
  
    // Function to fetch available lecturers
    async function fetchAvailableLecturers() {
      try {
        const token = localStorage.getItem('authToken');
        if (!token) {
          throw new Error('No authentication token found');
        }

        const response = await fetch('https://department-mangement-system-97wj.onrender.com/api/hod/course-assignments/lecturers/available', {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        });

        if (!response.ok) {
          throw new Error('Failed to fetch lecturers');
        }

        const data = await response.json();
        return data.lecturers || [];
      } catch (error) {
        console.error('Error fetching lecturers:', error);
        showAlert('Failed to load lecturers. Please refresh the page.', 'error');
        return [];
      }
    }

    // Function to fetch current course assignments
    async function fetchCourseAssignments(page = 1, limit = 10) {
      try {
        const token = localStorage.getItem('authToken');
        if (!token) {
          throw new Error('No authentication token found');
        }

        // Build query parameters
        const params = new URLSearchParams({
          page: page.toString(),
          limit: limit.toString()
        });

        const url = `https://department-mangement-system-97wj.onrender.com/api/hod/course-assignments?${params}`;
        console.log('Fetching course assignments from:', url);

        const response = await fetch(url, {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        });

        console.log('Assignments response status:', response.status);

        if (!response.ok) {
          const errorText = await response.text();
          console.error('Error response:', errorText);
          throw new Error(`Failed to fetch course assignments: ${response.status} ${response.statusText}`);
        }

        const data = await response.json();
        console.log('Assignments data received:', data);
        
        return {
          assignments: data.assignments || [],
          totalPages: data.totalPages || 1,
          currentPage: data.currentPage || 1,
          total: data.total || 0
        };
      } catch (error) {
        console.error('Error fetching assignments:', error);
        
        if (error.name === 'TypeError' && error.message.includes('fetch')) {
          showAlert('Network error. Please check your internet connection.', 'error');
        } else if (error.message.includes('401')) {
          showAlert('Authentication failed. Please login again.', 'error');
        } else {
          showAlert(error.message || 'Failed to load course assignments. Please refresh the page.', 'error');
        }
        
        return {
          assignments: [],
          totalPages: 1,
          currentPage: 1,
          total: 0
        };
      }
    }

    // Function to display lecturers in the UI
    function displayLecturers(lecturers) {
      // Update lecturer select dropdown in the assignment form
      const lecturerSelect = document.getElementById('lecturer-select');
      lecturerSelect.innerHTML = '<option value="">Choose lecturer</option>';
      
      lecturers.forEach(lecturer => {
        const option = document.createElement('option');
        option.value = lecturer._id;
        option.textContent = `${lecturer.name} (${lecturer.email})`;
        lecturerSelect.appendChild(option);
      });
    }

    // Function to display course assignments in the UI
    function displayCourseAssignments(assignmentsData) {
      const { assignments, totalPages, currentPage, total } = assignmentsData;
      
      const assignmentsTableBody = document.getElementById('lecturer-assignments').querySelector('tbody');
      assignmentsTableBody.innerHTML = ''; // Clear existing assignments
      
      assignments.forEach(assignment => {
        const row = document.createElement('tr');
        row.innerHTML = `
          <td>${assignment.lecturer_id.name}</td>
          <td>${assignment.course_id.code} - ${assignment.course_id.title}</td>
          <td>${new Date().getFullYear()}/${new Date().getFullYear() + 1}</td>
          <td>${assignment.semester ? assignment.semester.charAt(0).toUpperCase() + assignment.semester.slice(1) : 'N/A'} Semester</td>
          <td>
            <button class="action-btn edit-btn" data-assignment-id="${assignment._id}">
              <i class="fas fa-edit"></i>
            </button>
            <button class="action-btn delete-btn" data-assignment-id="${assignment._id}">
              <i class="fas fa-trash"></i>
            </button>
          </td>
        `;
        assignmentsTableBody.appendChild(row);
      });

      // If no assignments, show a message
      if (assignments.length === 0) {
        const row = document.createElement('tr');
        row.innerHTML = `
          <td colspan="5" class="text-center">No course assignments found</td>
        `;
        assignmentsTableBody.appendChild(row);
      }

      // Create or update pagination controls for assignments
      createAssignmentsPaginationControls(totalPages, currentPage, total);
    }

    // Function to create pagination controls for assignments
    function createAssignmentsPaginationControls(totalPages, currentPage, total) {
      const assignmentsCard = document.querySelector('#lecturer-assignment .card:nth-child(2)');
      let paginationContainer = assignmentsCard.querySelector('.assignments-pagination-container');
      
      if (!paginationContainer) {
        paginationContainer = document.createElement('div');
        paginationContainer.className = 'assignments-pagination-container pagination-container';
        assignmentsCard.appendChild(paginationContainer);
      }
      
      paginationContainer.innerHTML = `
        <div class="pagination-info">
          Showing page ${currentPage} of ${totalPages} (${total} total assignments)
        </div>
        <div class="pagination-controls">
          <button class="pagination-btn" id="assignments-first-page" ${currentPage === 1 ? 'disabled' : ''}>
            <i class="fas fa-angle-double-left"></i> First
          </button>
          <button class="pagination-btn" id="assignments-prev-page" ${currentPage === 1 ? 'disabled' : ''}>
            <i class="fas fa-angle-left"></i> Previous
          </button>
          <span class="page-numbers">
            ${generateAssignmentsPageNumbers(currentPage, totalPages)}
          </span>
          <button class="pagination-btn" id="assignments-next-page" ${currentPage === totalPages ? 'disabled' : ''}>
            Next <i class="fas fa-angle-right"></i>
          </button>
          <button class="pagination-btn" id="assignments-last-page" ${currentPage === totalPages ? 'disabled' : ''}>
            Last <i class="fas fa-angle-double-right"></i>
          </button>
        </div>
      `;
      
      // Add event listeners for assignments pagination
      addAssignmentsPaginationListeners(currentPage, totalPages);
    }

    // Function to generate page numbers for assignments
    function generateAssignmentsPageNumbers(currentPage, totalPages) {
      let pages = '';
      const maxVisiblePages = 5;
      let startPage = Math.max(1, currentPage - Math.floor(maxVisiblePages / 2));
      let endPage = Math.min(totalPages, startPage + maxVisiblePages - 1);
      
      if (endPage - startPage + 1 < maxVisiblePages) {
        startPage = Math.max(1, endPage - maxVisiblePages + 1);
      }
      
      for (let i = startPage; i <= endPage; i++) {
        pages += `
          <button class="page-number assignments-page-number ${i === currentPage ? 'active' : ''}" data-page="${i}">
            ${i}
          </button>
        `;
      }
      
      return pages;
    }

    // Function to add pagination event listeners for assignments
    function addAssignmentsPaginationListeners(currentPage, totalPages) {
      document.getElementById('assignments-first-page')?.addEventListener('click', () => {
        console.log('Going to assignments first page: 1');
        loadAssignmentsPage(1);
      });
      
      document.getElementById('assignments-prev-page')?.addEventListener('click', () => {
        const prevPage = Math.max(1, currentPage - 1);
        console.log('Going to assignments previous page:', prevPage);
        loadAssignmentsPage(prevPage);
      });
      
      document.getElementById('assignments-next-page')?.addEventListener('click', () => {
        const nextPage = Math.min(totalPages, currentPage + 1);
        console.log('Going to assignments next page:', nextPage);
        loadAssignmentsPage(nextPage);
      });
      
      document.getElementById('assignments-last-page')?.addEventListener('click', () => {
        console.log('Going to assignments last page:', totalPages);
        loadAssignmentsPage(totalPages);
      });
      
      document.querySelectorAll('.assignments-page-number').forEach(btn => {
        btn.addEventListener('click', (e) => {
          const page = parseInt(e.target.dataset.page);
          console.log('Going to assignments page:', page);
          loadAssignmentsPage(page);
        });
      });
    }

    // Function to load a specific page of assignments
    async function loadAssignmentsPage(page) {
      // Ensure page is at least 1
      page = Math.max(1, parseInt(page));
      
      const loadingDiv = createLoadingState();
      const assignmentsTable = document.getElementById('lecturer-assignments');
      assignmentsTable.parentNode.insertBefore(loadingDiv, assignmentsTable);
      
      try {
        console.log('Loading assignments page:', page);
        const assignmentsData = await fetchCourseAssignments(page);
        displayCourseAssignments(assignmentsData);
      } finally {
        loadingDiv.remove();
      }
    }

    // Handle nav link clicks
    navLinks.forEach(link => {
      link.addEventListener('click', async function(e) {
        if (!this.getAttribute('href').includes('.html')) {
          e.preventDefault();
          const sectionId = this.getAttribute('href').substring(1);
          showSection(sectionId);
          hamburger.classList.remove('active');
          navList.classList.remove('active');
          window.location.hash = sectionId;

          // If navigating to lecturer assignment section, fetch lecturers and assignments
          if (sectionId === 'lecturer-assignment') {
            const loadingDiv = createLoadingState();
            document.querySelector('#lecturer-assignment').prepend(loadingDiv);

            try {
              // Fetch lecturers, assignments, and all courses for dropdown in parallel
              const [lecturers, assignments] = await Promise.all([
                fetchAvailableLecturers(),
                fetchCourseAssignments()
              ]);

              displayLecturers(lecturers);
              displayCourseAssignments(assignments);
              
              // Populate course dropdown with all available courses
              await populateCourseDropdowns();
              
            } catch (error) {
              console.error('Error loading lecturer assignment data:', error);
              showAlert('Failed to load data. Please refresh the page.', 'error');
            } finally {
              loadingDiv.remove();
            }
          }

          // Load folders for documents section
          if (sectionId === 'documents') {
            loadDocumentsSection();
          }

          // Load profile data for profile section
          if (sectionId === 'profile') {
            const loadingDiv = createLoadingState();
            document.querySelector('#profile').prepend(loadingDiv);

            try {
              const profileData = await fetchUserProfile();
              if (profileData) {
                displayProfileData(profileData);
              }
            } finally {
              loadingDiv.remove();
            }
          }

          // Load notifications for notifications section
          if (sectionId === 'notifications') {
            const loadingDiv = createLoadingState();
            document.querySelector('#notifications').prepend(loadingDiv);

            try {
              const notificationsData = await fetchNotifications();
              displayNotifications(notificationsData);
            } finally {
              loadingDiv.remove();
            }
          }
        }
      });
    });
  
    // ====================
    // Document Management
    // ====================
    const createFolderForm = document.getElementById('create-folder-form');
    if (createFolderForm) {
        createFolderForm.addEventListener('submit', async function(e) {
            e.preventDefault();
            
            const submitButton = this.querySelector('button[type="submit"]');
            submitButton.disabled = true;
            submitButton.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Creating...';
            
            try {
                const folderName = document.getElementById('folder-name').value.trim();
                
                // Call the existing createFolder function
                const data = await createFolder({ name: folderName });
                
                // Update the folder select dropdown with the new folder
                const folderSelect = document.getElementById('upload-folder-select');
                if (folderSelect) {
                    const option = document.createElement('option');
                    option.value = data.folder._id;
                    option.textContent = data.folder.name;
                    folderSelect.appendChild(option);
                }

                // Clear the form
                document.getElementById('folder-name').value = '';
                
                // Close the modal
                closeModal('create-folder-modal');

                // Show success notification
                showAlert('Folder created successfully', 'success');
                
                // Refresh the folders display
                loadDocumentsSection();
                
            } catch (error) {
                console.error('Error creating folder:', error);
                showAlert(error.message || 'Failed to create folder. Please try again.', 'error');
            } finally {
                submitButton.disabled = false;
                submitButton.innerHTML = '<i class="fas fa-folder-plus"></i> Create Folder';
            }
        });
    }

    // ====================
    // Course Management
    // ====================
    const createCourseForm = document.getElementById('create-course-form');
    if (createCourseForm) {
      createCourseForm.addEventListener('submit', async function(e) {
        e.preventDefault();
        
        const submitButton = this.querySelector('button[type="submit"]');
        submitButton.disabled = true;
        submitButton.textContent = 'Creating...';
        
        try {
          const courseCode = document.getElementById('course-code').value.trim();
          const courseName = document.getElementById('course-name').value.trim();
          const courseCredits = parseInt(document.getElementById('course-credits').value);
          const departmentId = localStorage.getItem('departmentId');
          const token = localStorage.getItem('authToken');
          
          console.log('token:', token);
          console.log('departmentId:', departmentId);
          console.log('Auth Debug:', { 
            hasToken: !!token, 
            token: token,
            hasDepartmentId: !!departmentId,
            departmentId: departmentId
          });
          
          if (!token) {
            throw new Error('No authentication token found. Please login again.');
          }
          
          if (!departmentId) {
            throw new Error('Department ID not found. Please login again.');
          }

          const response = await fetch('https://department-mangement-system-97wj.onrender.com/api/hod/courses', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({
              title: courseName,
              code: courseCode,
              credit_hours: courseCredits,
              department_id: departmentId
            })
          });

          const data = await response.json();

          if (!response.ok) {
            throw new Error(data.message || 'Failed to create course');
          }

          // Add the new course to the list
          const courseList = document.getElementById('department-courses');
          const courseItem = document.createElement('li');
          courseItem.innerHTML = `
            ${data.course.code} - ${data.course.title} 
            (${data.course.credit_hours} credits)
            <span class="course-id" style="display: none;">${data.course._id}</span>
          `;
          courseList.insertBefore(courseItem, courseList.firstChild);

          // Show success message
          const successMsg = document.createElement('div');
          successMsg.className = 'alert alert-success';
          successMsg.textContent = data.message;
          createCourseForm.insertBefore(successMsg, createCourseForm.firstChild);

          // Reset form
          this.reset();

          // Remove success message after 3 seconds
          setTimeout(() => successMsg.remove(), 3000);

        } catch (error) {
          console.error('Error creating course:', error);
          
          // Show error message
          const errorMsg = document.createElement('div');
          errorMsg.className = 'alert alert-error';
          errorMsg.textContent = error.message || 'Failed to create course. Please try again.';
          createCourseForm.insertBefore(errorMsg, createCourseForm.firstChild);

          // Remove error message after 3 seconds
          setTimeout(() => errorMsg.remove(), 3000);
        } finally {
          // Re-enable submit button
          submitButton.disabled = false;
          submitButton.textContent = 'Create Course';
        }
      });
    }
  
    // ====================
    // Lecturer Assignment
    // ====================
    const assignLecturerForm = document.getElementById('assign-lecturer-form');
    if (assignLecturerForm) {
      assignLecturerForm.addEventListener('submit', async function(e) {
        e.preventDefault();
        
        const submitButton = this.querySelector('button[type="submit"]');
        submitButton.disabled = true;
        submitButton.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Assigning...';
        
        try {
          const lecturerId = document.getElementById('lecturer-select').value;
          const courseId = document.getElementById('course-select').value;
          const level = document.getElementById('level-select').value;
          const semester = document.getElementById('semester').value.toLowerCase();
          const departmentId = localStorage.getItem('departmentId');
          const token = localStorage.getItem('authToken');

          // Debug log to verify data
          console.log('Form Data:', {
            lecturer_id: lecturerId,
            course_id: courseId,
            level: level,
            semester: semester,
            department_id: departmentId
          });

          if (!token || !departmentId) {
            throw new Error('Authentication error. Please login again.');
          }

          if (!lecturerId || !courseId || !level || !semester || !departmentId) {
            throw new Error('Please fill in all required fields.');
          }

          const requestBody = {
            course_id: courseId,
            lecturer_id: lecturerId,
            level: level,
            semester: semester,
            department_id: departmentId
          };

          const response = await fetch('https://department-mangement-system-97wj.onrender.com/api/hod/course-assignments', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(requestBody)
          });

          const data = await response.json();

          if (!response.ok) {
            throw new Error(data.message || 'Failed to assign lecturer to course');
          }

          // Show success message
          showAlert('Lecturer assigned successfully!', 'success');

          // Reset form
          this.reset();

          // Refresh the assignments table
          const assignmentsData = await fetchCourseAssignments();
          displayCourseAssignments(assignmentsData);

        } catch (error) {
          console.error('Error assigning lecturer:', error);
          showAlert(error.message || 'Failed to assign lecturer. Please try again.', 'error');
        } finally {
          // Re-enable submit button
          submitButton.disabled = false;
          submitButton.textContent = 'Assign Lecturer';
        }
      });
    }
  
    // ====================
    // Student Courses
    // ====================
    const assignStudentCoursesForm = document.getElementById('assign-student-courses-form');
    if (assignStudentCoursesForm) {
      assignStudentCoursesForm.addEventListener('submit', function(e) {
        e.preventDefault();
        
        const level = document.getElementById('student-level').value;
        const courses = Array.from(document.getElementById('student-courses').selectedOptions)
          .map(option => option.text);
        const semester = document.getElementById('student-semester').value;
        
        // In a real app, you would send this to your backend
        console.log('Assigning courses to students:', { level, courses, semester });
        
        // Add to the assignments table (simulated)
        const assignmentsTable = document.getElementById('student-course-assignments').querySelector('tbody');
        const newRow = assignmentsTable.insertRow();
        
        newRow.innerHTML = `
          <td>Level ${level}</td>
          <td>${courses.join(', ')}</td>
          <td>${semester === '1' ? 'First' : 'Second'} Semester</td>
          <td>
            <button class="action-btn edit-btn"><i class="fas fa-edit"></i></button>
            <button class="action-btn delete-btn"><i class="fas fa-trash"></i></button>
          </td>
        `;
        
        // Reset form
        this.reset();
        
        // Show success message
        alert('Courses assigned to students successfully!');
      });
    }
  
    // ====================
    // Documents
    // ====================
    const uploadDocumentForm = document.getElementById('upload-document-form');
    if (uploadDocumentForm) {
      uploadDocumentForm.addEventListener('submit', async function(e) {
        e.preventDefault();
        
        const submitButton = this.querySelector('button[type="submit"]');
        submitButton.disabled = true;
        submitButton.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Uploading...';
        
        try {
          const title = document.getElementById('document-title').value.trim();
          const file = document.getElementById('document-file').files[0];
          const folderId = document.getElementById('folder-select').value;
          const token = localStorage.getItem('authToken');

          if (!token) {
            throw new Error('No authentication token found. Please login again.');
          }

          if (!file) {
            throw new Error('Please select a file to upload');
          }

          // Create FormData object to send the file
          const formData = new FormData();
          formData.append('file', file);
          formData.append('title', title);
          if (folderId) {
            formData.append('folder_id', folderId);
          }

          const response = await fetch('https://department-mangement-system-97wj.onrender.com/api/hod/content/upload', {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${token}`
              // Note: Don't set Content-Type header when using FormData
            },
            body: formData
          });

          const data = await response.json();

          if (!response.ok) {
            throw new Error(data.message || 'Failed to upload document');
          }

          // Add the new document to the documents table
          const documentsTable = document.getElementById('department-documents').querySelector('tbody');
          const newRow = documentsTable.insertRow(0); // Insert at the top
          
          // Get file details from the uploaded document
          const fileDetails = data.folderDocument;
          const createdDate = new Date(fileDetails.createdAt).toLocaleDateString();
          const fileSize = formatFileSize(fileDetails.size || file.size);
          const fileType = file.type || 'Unknown Type';
          const fileExtension = (fileDetails.fileName || file.name).split('.').pop().toLowerCase();
          const fileIcon = getFileIcon(fileExtension);
          
          newRow.innerHTML = `
            <td>
              <div class="file-info-cell">
                <i class="${fileIcon} file-icon"></i>
                <div class="file-details">
                  <span class="file-title">${title}</span>
                  <span class="file-metadata">${fileType} • ${fileSize}</span>
                </div>
              </div>
            </td>
            <td>
              <div class="date-info">
                <span class="date">${createdDate}</span>
                <span class="upload-info">Uploaded by ${fileDetails.uploadedBy || 'you'}</span>
              </div>
            </td>
            <td class="action-buttons">
              <button class="action-btn share-btn" onclick="showShareDialog('${fileDetails.document_id}', '${title}')" title="Share document">
                <i class="fas fa-share-alt"></i>
              </button>
              <button class="action-btn delete-btn" onclick="deleteFile('${fileDetails.document_id}')" title="Delete document">
                <i class="fas fa-trash"></i>
              </button>
            </td>
          `;

          // Show success message
          const successMsg = document.createElement('div');
          successMsg.className = 'alert alert-success';
          successMsg.textContent = data.message || 'Document uploaded successfully';
          uploadDocumentForm.insertBefore(successMsg, uploadDocumentForm.firstChild);

          // Reset form
          this.reset();

          // Remove success message after 3 seconds
          setTimeout(() => successMsg.remove(), 3000);

        } catch (error) {
          console.error('Error uploading document:', error);
          
          // Show error message
          const errorMsg = document.createElement('div');
          errorMsg.className = 'alert alert-error';
          errorMsg.textContent = error.message || 'Failed to upload document. Please try again.';
          uploadDocumentForm.insertBefore(errorMsg, uploadDocumentForm.firstChild);

          // Remove error message after 3 seconds
          setTimeout(() => errorMsg.remove(), 3000);
        } finally {
          // Re-enable submit button
          submitButton.disabled = false;
          submitButton.innerHTML = 'Upload Document';
        }
      });
    }
  
    // ====================
    // Notifications
    // ====================
    // Load sent notifications on page load
    loadNotificationsPage(1);

    // Function to fetch department users for notifications
    async function fetchDepartmentUsers(role = '') {
      try {
        const token = localStorage.getItem('authToken');
        if (!token) {
          throw new Error('No authentication token found');
        }

        // Build the URL with query parameters
        const params = new URLSearchParams();
        if (role) {
          params.append('role', role);
        }
        const url = `https://department-mangement-system-97wj.onrender.com/api/hod/notifications/users${params.toString() ? '?' + params.toString() : ''}`;

        // Fetch users for notifications
        const response = await fetch(url, {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        });

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          throw new Error(errorData.message || `Failed to fetch users: ${response.status}`);
        }

        const data = await response.json();
        
        // Check if we have the expected data structure
        if (!Array.isArray(data.users)) {
          throw new Error('Invalid response format from server');
        }

        return {
          users: data.users,
          pagination: data.pagination || {}
        };
      } catch (error) {
        console.error('Error fetching department users:', error);
        throw error;
      }
    }

    // Populate users dropdown for notifications with optional role filter
    async function populateUsersDropdown(role = '') {
      try {
        const { users = [] } = await fetchDepartmentUsers(role);
        const recipientsSelect = document.getElementById('notification-recipients');
        
        if (!recipientsSelect) {
          console.error('Recipients select element not found');
          return;
        }
        
        recipientsSelect.innerHTML = '';
        
        if (users.length === 0) {
          const option = document.createElement('option');
          option.value = '';
          option.textContent = 'No users available';
          option.disabled = true;
          recipientsSelect.appendChild(option);
          return;
        }
        
        // Add default option
        const defaultOption = document.createElement('option');
        defaultOption.value = '';
        defaultOption.textContent = 'Select recipients...';
        recipientsSelect.appendChild(defaultOption);
        
        // Add users
        users.forEach(user => {
          const option = document.createElement('option');
          option.value = user._id;
          option.textContent = `${user.name} (${user.role})`;
          recipientsSelect.appendChild(option);
        });
      } catch (error) {
        console.error('Error populating users dropdown:', error);
      }
    }

    // Handle notification type switching
    const notificationTypeRadios = document.querySelectorAll('input[name="notification-type"]');
    const specificUsersGroup = document.getElementById('specific-users-group');
    const departmentRolesGroup = document.getElementById('department-roles-group');

    notificationTypeRadios.forEach(radio => {
      radio.addEventListener('change', function() {
        if (this.value === 'specific') {
          specificUsersGroup.classList.remove('hidden');
          departmentRolesGroup.classList.add('hidden');
          // Load users when switching to specific users
          populateUsersDropdown();
        } else {
          specificUsersGroup.classList.add('hidden');
          departmentRolesGroup.classList.remove('hidden');
        }
      });
    });

    // Load users on initial page load for specific notifications
    populateUsersDropdown();

    // Modal event listeners
    document.getElementById('create-folder-btn')?.addEventListener('click', () => {
      openModal('create-folder-modal');
    });

    document.getElementById('upload-document-btn')?.addEventListener('click', () => {
      populateFolderDropdown(); // Populate folders when opening upload modal
      openModal('upload-document-modal');
    });

    // Close modal when clicking outside or on close button
    document.querySelectorAll('.modal').forEach(modal => {
      modal.addEventListener('click', (e) => {
        if (e.target === modal) {
          closeModal(modal.id);
        }
      });
    });

    document.querySelectorAll('.modal-close').forEach(closeBtn => {
      closeBtn.addEventListener('click', (e) => {
        const modal = e.target.closest('.modal');
        if (modal) {
          closeModal(modal.id);
        }
      });
    });

    // File upload functionality
    function setupFileUpload() {
      const fileUploadArea = document.getElementById('file-upload-area');
      const fileInput = document.getElementById('document-file');
      const fileInfo = document.getElementById('file-info');

      if (!fileUploadArea || !fileInput || !fileInfo) return;

      // Drag and drop functionality
      fileUploadArea.addEventListener('dragover', (e) => {
        e.preventDefault();
        fileUploadArea.classList.add('dragover');
      });

      fileUploadArea.addEventListener('dragleave', (e) => {
        e.preventDefault();
        fileUploadArea.classList.remove('dragover');
      });

      fileUploadArea.addEventListener('drop', (e) => {
        e.preventDefault();
        fileUploadArea.classList.remove('dragover');
        const files = e.dataTransfer.files;
        if (files.length > 0) {
          fileInput.files = files;
          displayFileInfo(files[0]);
        }
      });

      // File input change
      fileInput.addEventListener('change', (e) => {
        if (e.target.files.length > 0) {
          displayFileInfo(e.target.files[0]);
        }
      });
    }

    function displayFileInfo(file) {
      const fileInfo = document.getElementById('file-info');
      const fileUploadArea = document.getElementById('file-upload-area');
      
      if (!fileInfo || !fileUploadArea) return;

      const fileName = file.name;
      const fileSize = formatFileSize(file.size);
      const fileExtension = fileName.split('.').pop().toLowerCase();
      const fileIcon = getFileIcon(fileExtension);

      fileInfo.querySelector('.file-icon').className = `file-icon ${fileIcon}`;
      fileInfo.querySelector('.file-name').textContent = fileName;
      fileInfo.querySelector('.file-size').textContent = fileSize;

      fileInfo.classList.remove('hidden');
      fileUploadArea.style.display = 'none';
    }

    function removeSelectedFile() {
      const fileInput = document.getElementById('document-file');
      const fileInfo = document.getElementById('file-info');
      const fileUploadArea = document.getElementById('file-upload-area');

      if (fileInput) fileInput.value = '';
      if (fileInfo) fileInfo.classList.add('hidden');
      if (fileUploadArea) fileUploadArea.style.display = 'block';
    }

    function resetFileUpload() {
      removeSelectedFile();
    }

    function formatFileSize(bytes) {
      if (bytes === 0) return '0 Bytes';
      const k = 1024;
      const sizes = ['Bytes', 'KB', 'MB', 'GB'];
      const i = Math.floor(Math.log(bytes) / Math.log(k));
      return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    }

    function getFileIcon(extension) {
      const iconMap = {
        pdf: 'fas fa-file-pdf',
        doc: 'fas fa-file-word',
        docx: 'fas fa-file-word',
        xls: 'fas fa-file-excel',
        xlsx: 'fas fa-file-excel',
        ppt: 'fas fa-file-powerpoint',
        pptx: 'fas fa-file-powerpoint',
        txt: 'fas fa-file-alt',
        jpg: 'fas fa-file-image',
        jpeg: 'fas fa-file-image',
        png: 'fas fa-file-image',
        gif: 'fas fa-file-image',
        zip: 'fas fa-file-archive',
        rar: 'fas fa-file-archive'
      };
      return iconMap[extension] || 'fas fa-file';
    }

    // Display folders and files
    function displayFoldersAndFiles(folders = [], files = []) {
      displayFolders(folders);
      displayFiles(files);
      updateDocumentStats(folders, files);
      updateEmptyState(folders, files);
    }

    function displayFolders(folders) {
      const foldersGrid = document.getElementById('folders-grid');
      const foldersCount = document.getElementById('folders-count');
      
      if (!foldersGrid || !foldersCount) return;

      foldersGrid.innerHTML = '';
      foldersCount.textContent = `${folders.length} folder${folders.length !== 1 ? 's' : ''}`;

      folders.forEach(folder => {
        const folderCard = document.createElement('div');
        folderCard.className = 'folder-card';
        folderCard.innerHTML = `
          <div class="folder-icon">
            <i class="fas fa-folder"></i>
          </div>
          <div class="folder-name">${folder.name}</div>
          <div class="folder-info">
            Created ${formatDate(folder.createdAt)}
          </div>
          <div class="item-actions">
            <button class="item-action delete-btn" onclick="deleteFolder('${folder._id}')" title="Delete folder">
              <i class="fas fa-trash"></i>
            </button>
          </div>
        `;
        foldersGrid.appendChild(folderCard);
      });
    }

    function displayFiles(files) {
      const filesGrid = document.getElementById('files-grid');
      const filesCount = document.getElementById('files-count');
      
      if (!filesGrid || !filesCount) return;

      filesGrid.innerHTML = '';
      filesCount.textContent = `${files.length} file${files.length !== 1 ? 's' : ''}`;

      files.forEach(file => {
        const fileExtension = file.name.split('.').pop().toLowerCase();
        const fileIcon = getFileIcon(fileExtension);
        
        const fileCard = document.createElement('div');
        fileCard.className = 'file-card';
        fileCard.innerHTML = `
          <div class="file-icon">
            <i class="${fileIcon}"></i>
          </div>
          <div class="file-name">${file.title || file.name}</div>
          <div class="file-info">
            ${formatFileSize(file.size)} • ${formatDate(file.createdAt)}
          </div>
          <div class="item-actions">
            <button class="item-action" onclick="downloadFile('${file.id}')" title="Download file">
              <i class="fas fa-download"></i>
            </button>
            <button class="item-action" onclick="viewFile('${file.id}')" title="View file">
              <i class="fas fa-eye"></i>
            </button>
            <button class="item-action" onclick="deleteFile('${file.id}')" title="Delete file">
              <i class="fas fa-trash"></i>
            </button>
          </div>
        `;
        filesGrid.appendChild(fileCard);
      });
    }

    function updateEmptyState(folders, files) {
      const emptyState = document.getElementById('documents-empty-state');
      const foldersSection = document.querySelector('.folders-section');
      const filesSection = document.querySelector('.files-section');

      if (!emptyState) return;

      if (folders.length === 0 && files.length === 0) {
        emptyState.classList.remove('hidden');
        if (foldersSection) foldersSection.style.display = 'none';
        if (filesSection) filesSection.style.display = 'none';
      } else {
        emptyState.classList.add('hidden');
        if (foldersSection) foldersSection.style.display = 'block';
        if (filesSection) filesSection.style.display = 'block';
      }
    }

    function formatDate(dateString) {
      if (!dateString) return 'Unknown';
      const date = new Date(dateString);
      return date.toLocaleDateString();
    }

    // Function to load documents section (replaced by new folder-based system)
    // This function is now handled by loadDocumentsSection() and displayFolders()

    function renameFolder(folderId) {
      const newName = prompt('Enter new folder name:');
      if (newName && newName.trim()) {
        console.log('Renaming folder:', folderId, 'to:', newName);
        // Implement folder rename API call
        alert('Folder rename functionality will be implemented with the backend API.');
      }
    }

    async function deleteFolder(folderId) {
      const folderCard = document.querySelector(`.folder-card[data-folder-id="${folderId}"]`);
      const folderName = folderCard?.querySelector('.folder-name')?.textContent || 'this folder';
      const documentCount = parseInt(folderCard?.getAttribute('data-document-count') || '0');
      
      let confirmMessage = `Are you sure you want to delete "${folderName}"?`;
      if (documentCount > 0) {
        confirmMessage = `Warning: "${folderName}" contains ${documentCount} document${documentCount !== 1 ? 's' : ''}.\nThe documents will remain in the system but will be removed from this folder.\n\nDo you want to continue?`;
      }

      if (!confirm(confirmMessage)) {
        return;
      }

      try {
        const deleteButton = folderCard?.querySelector('.delete-btn');
        if (deleteButton) {
          deleteButton.disabled = true;
          deleteButton.innerHTML = '<i class="fas fa-spinner fa-spin"></i>';
        }

        await deleteFolderAPI(folderId);
        
        // If deletion was successful, refresh the folders list
        await loadDocumentsSection();
        
      } catch (error) {
        console.error('Error deleting folder:', error);
        // Error is already handled in deleteFolderAPI
      } finally {
        if (deleteButton) {
          deleteButton.disabled = false;
          deleteButton.innerHTML = '<i class="fas fa-trash"></i>';
        }
      }
    }



    // Share functionality has been removed

    async function deleteFile(fileId) {
      if (!confirm('Are you sure you want to delete this file? This action cannot be undone.')) {
        return;
      }

      try {
        const submitButton = document.querySelector(`[data-document-id="${fileId}"].delete-btn`);
        if (submitButton) {
          submitButton.disabled = true;
          submitButton.innerHTML = '<i class="fas fa-spinner fa-spin"></i>';
        }

        await deleteFileAPI(fileId);
        
        // No need to reload all documents as we remove the element directly in deleteFileAPI
        
      } catch (error) {
        console.error('Error deleting file:', error);
        // Error is already handled in deleteFileAPI
      } finally {
        if (submitButton) {
          submitButton.disabled = false;
          submitButton.innerHTML = '<i class="fas fa-trash"></i>';
        }
      }
    }

    // Form handlers with real API integration
    async function handleCreateFolder(event) {
      event.preventDefault();
      
      const folderName = document.getElementById('folder-name').value.trim();
      
      if (!folderName) {
        alert('Please enter a folder name.');
        return;
      }
      
      try {
        const folderData = {
          name: folderName
        };
        
        const result = await createFolder(folderData);
        alert(`Folder "${result.folder.name}" created successfully!`);
        closeModal('create-folder-modal');
        
        // Reload documents
        loadDocuments();
      } catch (error) {
        console.error('Error creating folder:', error);
        alert('Failed to create folder. Please try again.');
      }
    }

    async function handleDocumentUpload(event) {
      event.preventDefault();
      
      const title = document.getElementById('document-title').value.trim();
      const description = document.getElementById('document-description')?.value.trim() || '';
      const folderId = document.getElementById('upload-folder-select').value;
      const fileInput = document.getElementById('document-file');
      
      if (!title) {
        showAlert('Please enter a document title.', 'error');
        return;
      }
      
      if (!fileInput || !fileInput.files[0]) {
        showAlert('Please select a file to upload.', 'error');
        return;
      }
      
      const file = fileInput.files[0];
      
      // Validate file size (10MB limit)
      if (file.size > 10 * 1024 * 1024) {
        showAlert('File size must be less than 10MB.', 'error');
        return;
      }
      
      try {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('title', title);
        formData.append('description', description);
        if (folderId) {
          formData.append('folder_id', folderId);
        }
        
        const uploadResult = await uploadDocument(formData);
        
        if (uploadResult.folderDocument) {
          showAlert('Document uploaded and added to folder successfully!', 'success');
        } else {
          showAlert('Document uploaded successfully!', 'success');
        }
        
        closeModal('upload-document-modal');
        
        // Reload documents
        loadDocuments();
      } catch (error) {
        console.error('Error uploading document:', error);
        alert('Failed to upload document. Please try again.');
      }
    }

    // Function to add document to folder
    async function addDocumentToFolder(documentId, folderId) {
      try {
        const token = localStorage.getItem('authToken');
        if (!token) {
          throw new Error('No authentication token found');
        }

        console.log('Adding document to folder:', { documentId, folderId });

        const response = await fetch(`https://department-mangement-system-97wj.onrender.com/api/hod/content/folders/${folderId}/documents`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            document_id: documentId
          })
        });

        if (!response.ok) {
          const errorText = await response.text();
          console.error('Error response:', errorText);
          throw new Error(`Failed to add document to folder: ${response.status} ${response.statusText}`);
        }

        const data = await response.json();
        console.log('Document added to folder successfully:', data);
        return data;
      } catch (error) {
        console.error('Error adding document to folder:', error);
        throw error;
      }
    }

    // Function to load all documents and populate the interface
    // Old loadDocuments function replaced by loadDocumentsSection()
    // The new folder-based system handles document loading
    async function loadDocuments() {
      // This function is now replaced by loadDocumentsSection()
      // which properly displays folders and their documents
      console.log('loadDocuments called - redirecting to new folder system');
      loadDocumentsSection();
    }

    // Initialize document management and set up form event listeners
    setupFileUpload();
    
    // Add document form event listeners  
    const docUploadForm = document.getElementById('upload-document-form');
    if (docUploadForm) {
      docUploadForm.addEventListener('submit', handleDocumentUpload);
    }
    
    // Documents are now loaded via loadDocumentsSection() when the section is accessed
    // No longer loading documents automatically on page load

    // Shared Files Management
    let currentSharedFilesPage = 1;
    const SHARED_FILES_PER_PAGE = 10;

    async function loadSharedFiles(page = 1) {
        try {
            const sharedFilesContainer = document.querySelector('.shared-files-grid');
            if (!sharedFilesContainer) return;

            // Show loading state
            sharedFilesContainer.innerHTML = '<div class="loading-spinner"></div>';

            // Fetch shared files
            const { files, pagination } = await fetchSharedFiles(page, SHARED_FILES_PER_PAGE);

            // Display files
            if (files.length === 0) {
                sharedFilesContainer.innerHTML = `
                    <div class="empty-state">
                        <div class="empty-icon">
                            <i class="fas fa-share-alt"></i>
                        </div>
                        <h3>No Shared Files</h3>
                        <p>No files have been shared with you yet.</p>
                    </div>
                `;
            } else {
                sharedFilesContainer.innerHTML = files.map(file => createSharedFileCard(file)).join('');
            }

            // Update pagination
            updateSharedFilesPagination(pagination);
        } catch (error) {
            console.error('Error loading shared files:', error);
            showAlert('Failed to load shared files', 'error');
        }
    }

    function createSharedFileCard(file) {
        const fileExtension = file.filename.split('.').pop().toLowerCase();
        const fileIcon = getFileIcon(fileExtension);
        const sharedDate = new Date(file.shared_date).toLocaleDateString();
        const fileSize = formatFileSize(file.size);

        return `
            <div class="document-item shared-file" data-file-id="${file._id}">
                <div class="document-icon">
                    <i class="${fileIcon}"></i>
                </div>
                <div class="document-info">
                    <h4 class="document-title">${file.title}</h4>
                    <p class="document-meta">
                        <span><i class="fas fa-clock"></i> Shared on ${sharedDate}</span>
                        <span><i class="fas fa-hdd"></i> ${fileSize}</span>
                    </p>
                    <p class="document-owner">
                        <i class="fas fa-user"></i> Shared by ${file.shared_by.name}
                    </p>
                    ${file.folder ? `
                        <p class="document-folder">
                            <i class="fas fa-folder"></i> In folder: ${file.folder.name}
                        </p>
                    ` : ''}
                    <p class="document-status ${file.status.toLowerCase()}">
                        <i class="fas fa-circle"></i> ${file.status}
                    </p>
                </div>
                <div class="document-actions">
                    <button class="item-action" onclick="downloadDocument('${file._id}')" title="Download">
                        <i class="fas fa-download"></i>
                    </button>
                    <button class="item-action" onclick="viewSharedDocument('${file._id}')" title="View">
                        <i class="fas fa-eye"></i>
                    </button>
                </div>
            </div>
        `;
    }

    function updateSharedFilesPagination(pagination) {
        const paginationContainer = document.getElementById('shared-files-pagination');
        if (!paginationContainer) return;

        const { currentPage, totalPages, hasNextPage, hasPrevPage } = pagination;

        let paginationHTML = `
            <button class="pagination-btn prev-page" 
                    ${!hasPrevPage ? 'disabled' : ''} 
                    onclick="loadSharedFiles(${currentPage - 1})">
                <i class="fas fa-chevron-left"></i> Previous
            </button>
            <div class="page-numbers">
        `;

        // Add page numbers
        for (let i = 1; i <= totalPages; i++) {
            paginationHTML += `
                <button class="page-number ${i === currentPage ? 'active' : ''}"
                        onclick="loadSharedFiles(${i})">
                    ${i}
                </button>
            `;
        }

        paginationHTML += `
            </div>
            <button class="pagination-btn next-page"
                    ${!hasNextPage ? 'disabled' : ''}
                    onclick="loadSharedFiles(${currentPage + 1})">
                Next <i class="fas fa-chevron-right"></i>
            </button>
        `;

        paginationContainer.innerHTML = paginationHTML;
    }

    async function viewSharedDocument(fileId) {
        // Implement document viewing functionality here
        console.log('View shared document:', fileId);
        showAlert('Document viewer coming soon', 'info');
    }

    // Notification form handler

    // Function to create folder via API
    async function createFolder(folderData) {
      try {
        const token = localStorage.getItem('authToken');
        if (!token) {
          throw new Error('No authentication token found');
        }

        console.log('Creating folder:', folderData);

        const response = await fetch('https://department-mangement-system-97wj.onrender.com/api/hod/content/folders', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            name: folderData.name
          })
        });

        if (!response.ok) {
          const errorText = await response.text();
          console.error('Error response:', errorText);
          throw new Error(`Failed to create folder: ${response.status} ${response.statusText}`);
        }

        const data = await response.json();
        console.log('Folder created successfully:', data);
        return data;
      } catch (error) {
        console.error('Error creating folder:', error);
        throw error;
      }
    }

    // Function to upload document via API
    async function uploadDocument(formData) {
      try {
        const token = localStorage.getItem('authToken');
        if (!token) {
          throw new Error('No authentication token found');
        }

        console.log('Uploading document...');

        const response = await fetch('https://department-mangement-system-97wj.onrender.com/api/hod/content/upload', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`
            // Don't set Content-Type for FormData, let browser set it with boundary
          },
          body: formData
        });

        if (!response.ok) {
          const errorText = await response.text();
          console.error('Error response:', errorText);
          throw new Error(`Failed to upload document: ${response.status} ${response.statusText}`);
        }

        const data = await response.json();
        console.log('Document uploaded successfully:', data);
        return data;
      } catch (error) {
        console.error('Error uploading document:', error);
        throw error;
      }
    }

    // Function to delete folder via API
    async function deleteFolderAPI(folderId) {
      try {
        const token = localStorage.getItem('authToken');
        if (!token) {
          throw new Error('No authentication token found');
        }

        // Get folder details before deletion for better user feedback
        const folderCard = document.querySelector(`.document-item[data-folder-id="${folderId}"]`);
        const folderName = folderCard?.querySelector('.document-title')?.textContent || 'folder';
        const documentCount = parseInt(folderCard?.getAttribute('data-document-count') || '0');

        const response = await fetch(`https://department-mangement-system-97wj.onrender.com/api/hod/content/folders/${folderId}`, {
          method: 'DELETE',
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });

        // Handle non-OK responses
        if (!response.ok) {
          const errorData = await response.json().catch(() => ({ message: 'Failed to delete folder' }));
          throw new Error(errorData.message || `Failed to delete folder: ${response.status}`);
        }

        // Parse the success response
        const data = await response.json();
        
        // Remove the folder from the UI with a fade-out effect
        if (folderCard) {
          folderCard.style.transition = 'opacity 0.3s ease';
          folderCard.style.opacity = '0';
          setTimeout(() => {
            folderCard.remove();
            // Update folder count in the UI
            const foldersCount = document.getElementById('folders-count');
            if (foldersCount) {
              const currentCount = parseInt(foldersCount.textContent) - 1;
              foldersCount.textContent = `${currentCount} folder${currentCount !== 1 ? 's' : ''}`;
            }
          }, 300);
        }

        // Remove folder options from all folder select dropdowns
        document.querySelectorAll(`select option[value="${folderId}"]`).forEach(option => {
          option.remove();
        });

        // Show success message to user
        let successMessage = `Folder "${folderName}" deleted successfully`;
        if (documentCount > 0) {
          successMessage += `. ${documentCount} document${documentCount !== 1 ? 's' : ''} ${documentCount === 1 ? 'has' : 'have'} been removed from the folder but ${documentCount === 1 ? 'remains' : 'remain'} in the system.`;
        }
        showAlert(successMessage, 'success');
        
        return data;
      } catch (error) {
        console.error('Error deleting folder:', error);
        showAlert(error.message || 'Failed to delete folder', 'error');
        throw error;
      }
    }

    // Share functionality has been removed

    // Function to delete file via API
    async function deleteFileAPI(fileId) {
      try {
        const token = localStorage.getItem('authToken');
        if (!token) {
          throw new Error('No authentication token found');
        }

        const response = await fetch(`https://department-mangement-system-97wj.onrender.com/api/hod/documents/${fileId}`, {
          method: 'DELETE',
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });

        // Handle non-OK responses
        if (!response.ok) {
          const errorData = await response.json().catch(() => null);
          const errorMessage = errorData?.message || `Failed to delete file: ${response.status} ${response.statusText}`;
          throw new Error(errorMessage);
        }

        // Parse the success response
        const data = await response.json();
        
        // Remove the file from the UI
        const fileElement = document.querySelector(`[data-document-id="${fileId}"]`)?.closest('tr, .file-card');
        if (fileElement) {
          fileElement.remove();
        }

        // Show success message to user
        showAlert(data.message || 'Document deleted successfully', 'success');
        
        return data;
      } catch (error) {
        console.error('Error deleting file:', error);
        showAlert(error.message || 'Failed to delete file', 'error');
        throw error;
      }
    }

    // Function to fetch documents and folders from backend
    async function fetchDocuments(category = 'all') {
      try {
        const token = localStorage.getItem('authToken');
        if (!token) {
          throw new Error('No authentication token found');
        }

        // Fetch folders
        const foldersUrl = 'https://department-mangement-system-97wj.onrender.com/api/hod/content/folders';
        console.log('Fetching folders from:', foldersUrl);

        const foldersResponse = await fetch(foldersUrl, {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        });

        let folders = [];
        if (foldersResponse.ok) {
          const foldersData = await foldersResponse.json();
          console.log('Folders data received:', foldersData);
          folders = foldersData.folders || foldersData || [];
        } else {
          console.error('Failed to fetch folders:', foldersResponse.status);
        }

        // Fetch documents
        const params = new URLSearchParams();
        if (category !== 'all') {
          params.append('category', category);
        }

        const documentsUrl = `https://department-mangement-system-97wj.onrender.com/api/hod/content/documents?${params}`;
        console.log('Fetching documents from:', documentsUrl);

        const documentsResponse = await fetch(documentsUrl, {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        });

        let documentsData = {
          receivedDocuments: [],
          myDocuments: []
        };

        if (documentsResponse.ok) {
          const data = await documentsResponse.json();
          console.log('Documents data received:', data);
          
          // Handle different possible response structures
          if (data.receivedDocuments && data.myDocuments) {
            documentsData = {
              receivedDocuments: data.receivedDocuments,
              myDocuments: data.myDocuments
            };
          } else if (data.documents) {
            // If documents are not categorized, put them in myDocuments
            documentsData = {
              receivedDocuments: [],
              myDocuments: data.documents
            };
          } else if (Array.isArray(data)) {
            // If response is directly an array
            documentsData = {
              receivedDocuments: [],
              myDocuments: data
            };
          }
        } else {
          console.error('Failed to fetch documents:', documentsResponse.status);
        }
        
        return {
          folders: folders,
          files: [], // Keep for compatibility
          receivedDocuments: documentsData.receivedDocuments,
          myDocuments: documentsData.myDocuments
        };
      } catch (error) {
        console.error('Error fetching documents:', error);
        return {
          folders: [],
          files: [],
          receivedDocuments: [],
          myDocuments: []
        };
      }
    }

    // Function to populate folder dropdown
    async function populateFolderDropdown() {
      try {
        const token = localStorage.getItem('authToken');
        if (!token) {
          return;
        }

        const foldersUrl = 'https://department-mangement-system-97wj.onrender.com/api/hod/content/folders';
        const response = await fetch(foldersUrl, {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        });

        if (response.ok) {
          const foldersData = await response.json();
          const folders = foldersData.folders || foldersData || [];
          
          const folderSelect = document.getElementById('upload-folder-select');
          if (folderSelect) {
            // Clear existing options except the first one
            folderSelect.innerHTML = '<option value="">Root Directory</option>';
            
            folders.forEach(folder => {
              const option = document.createElement('option');
              option.value = folder._id;
              option.textContent = folder.name;
              folderSelect.appendChild(option);
            });
          }
        }
      } catch (error) {
        console.error('Error populating folder dropdown:', error);
      }
    }

    // Display folders and files with categorization
    function displayCategorizedDocuments(documentsData) {
      const { receivedDocuments, myDocuments, folders } = documentsData;
      
      // Update the display to show categorized documents
      displayDocumentCategory('Received Documents', receivedDocuments, 'received-documents');
      displayMyDocumentsWithFolders('My Documents', myDocuments, folders, 'my-documents');
      
      // Update stats
      updateEmptyState(folders, [...receivedDocuments, ...myDocuments]);
    }

    function displayMyDocumentsWithFolders(categoryTitle, documents, folders, containerId) {
      // Create or update category section
      let categorySection = document.getElementById(containerId);
      
      if (!categorySection) {
        // Create new category section
        categorySection = document.createElement('div');
        categorySection.id = containerId;
        categorySection.className = 'document-category';
        
        const documentsContainer = document.querySelector('.documents-container');
        documentsContainer.appendChild(categorySection);
      }

      categorySection.innerHTML = `
        <h3 class="section-title">
          <i class="fas fa-file"></i> ${categoryTitle}
          <span class="item-count">${documents.length + folders.length} item${(documents.length + folders.length) !== 1 ? 's' : ''}</span>
        </h3>
        
        <!-- Folders Grid -->
        <div class="folders-subsection" style="margin-bottom: 2rem;">
          <h4 class="subsection-title">
            <i class="fas fa-folder"></i> Folders
            <span class="item-count">${folders.length} folder${folders.length !== 1 ? 's' : ''}</span>
          </h4>
          <div class="folders-grid" id="my-folders-grid">
            <!-- Folders will be loaded here -->
          </div>
        </div>
        
        <!-- Documents Grid -->
        <div class="documents-subsection">
          <h4 class="subsection-title">
            <i class="fas fa-file-alt"></i> Documents
            <span class="item-count">${documents.length} document${documents.length !== 1 ? 's' : ''}</span>
          </h4>
          <div class="files-grid" id="${containerId}-grid">
            <!-- Documents will be loaded here -->
          </div>
        </div>
      `;

      // Display folders in the my documents section
      const foldersGrid = document.getElementById('my-folders-grid');
      folders.forEach(folder => {
        const folderCard = document.createElement('div');
        folderCard.className = 'folder-card';
        folderCard.innerHTML = `
          <div class="folder-icon">
            <i class="fas fa-folder"></i>
          </div>
          <div class="folder-name">${folder.name}</div>
          <div class="folder-info">
            Created ${formatDate(folder.createdAt)}
          </div>
          <div class="item-actions">
            <button class="item-action" onclick="openFolder('${folder._id}', '${folder.name}')" title="Open folder">
              <i class="fas fa-folder-open"></i>
            </button>
          </div>
        `;
        foldersGrid.appendChild(folderCard);
      });

      // Display documents
      const documentsGrid = document.getElementById(`${containerId}-grid`);
      
      documents.forEach(doc => {
        const fileExtension = (doc.fileName || doc.name || '').split('.').pop().toLowerCase();
        const fileIcon = getFileIcon(fileExtension);
        
        const docCard = document.createElement('div');
        docCard.className = 'file-card';
        docCard.innerHTML = `
          <div class="file-icon">
            <i class="${fileIcon}"></i>
          </div>
          <div class="file-name">${doc.title || doc.fileName || doc.name || 'Untitled'}</div>
          <div class="file-info">
            Created ${formatDate(doc.createdAt || doc.uploadedAt)}
          </div>
          <div class="item-actions">
            <button class="item-action" onclick="shareDocument('${doc.id || doc._id}')" title="Share document">
              <i class="fas fa-share"></i>
            </button>
            <button class="item-action delete-btn" onclick="deleteFile('${doc.id || doc._id}')" title="Delete document">
              <i class="fas fa-trash"></i>
            </button>
          </div>
        `;
        documentsGrid.appendChild(docCard);
      });

      // Show message if no items in category
      if (documents.length === 0 && folders.length === 0) {
        const emptyMessage = document.createElement('div');
        emptyMessage.className = 'category-empty';
        emptyMessage.innerHTML = `
          <p>No documents or folders found. Create a folder or upload a document to get started.</p>
        `;
        categorySection.appendChild(emptyMessage);
      }
    }

    function displayDocumentCategory(categoryTitle, documents, containerId) {
      // Create or update category section
      let categorySection = document.getElementById(containerId);
      
      if (!categorySection) {
        // Create new category section
        categorySection = document.createElement('div');
        categorySection.id = containerId;
        categorySection.className = 'document-category';
        
        const documentsContainer = document.querySelector('.documents-container');
        const filesSection = document.querySelector('.files-section');
        
        if (filesSection) {
          documentsContainer.insertBefore(categorySection, filesSection);
        } else {
          documentsContainer.appendChild(categorySection);
        }
      }

      categorySection.innerHTML = `
        <h3 class="section-title">
          <i class="fas fa-${containerId === 'received-documents' ? 'inbox' : 'file'}"></i> ${categoryTitle}
          <span class="item-count">${documents.length} document${documents.length !== 1 ? 's' : ''}</span>
        </h3>
        <div class="files-grid" id="${containerId}-grid">
          <!-- Documents will be loaded here -->
        </div>
      `;

      const documentsGrid = document.getElementById(`${containerId}-grid`);
      
      documents.forEach(doc => {
        const fileExtension = (doc.fileName || doc.name || '').split('.').pop().toLowerCase();
        const fileIcon = getFileIcon(fileExtension);
        
        const docCard = document.createElement('div');
        docCard.className = 'file-card';
        docCard.innerHTML = `
          <div class="file-icon">
            <i class="${fileIcon}"></i>
          </div>
          <div class="file-name">${doc.title || doc.fileName || doc.name || 'Untitled'}</div>
          <div class="file-info">
            Created ${formatDate(doc.createdAt || doc.uploadedAt)}
          </div>
          <div class="item-actions">
            ${doc.sender ? `<button class="item-action" onclick="downloadFile('${doc.id || doc._id}', '${doc.fileUrl}')" title="Download file">
              <i class="fas fa-download"></i>
            </button>` : ''}
            <button class="item-action delete-btn" onclick="deleteFile('${doc.id || doc._id}')" title="Delete file">
              <i class="fas fa-trash"></i>
            </button>
          </div>
        `;
        documentsGrid.appendChild(docCard);
      });

      // Show message if no documents in category
      if (documents.length === 0) {
        const emptyMessage = document.createElement('div');
        emptyMessage.className = 'category-empty';
        emptyMessage.innerHTML = `
          <p>No ${categoryTitle.toLowerCase()} found.</p>
        `;
        documentsGrid.appendChild(emptyMessage);
      }
    }

    // Notification form handler
    const sendNotificationForm = document.getElementById('send-notification-form');
    if (sendNotificationForm) {
      sendNotificationForm.addEventListener('submit', function(e) {
        e.preventDefault();
        
        const recipients = Array.from(document.getElementById('notification-recipients').selectedOptions)
          .map(option => option.text);
        const title = document.getElementById('notification-title').value;
        const message = document.getElementById('notification-message').value;
        
        // In a real app, you would send this to your backend
        console.log('Sending notification:', { recipients, title, message });
        
        // For now, just show success message
        showAlert('Notification sent successfully!', 'success');
        
        // Reset form
        this.reset();
      });
    }

    // Notification filter handling
    const notificationFilter = document.getElementById('notification-filter');
    if (notificationFilter) {
      notificationFilter.addEventListener('change', function() {
        loadNotificationsPage(1); // Reset to page 1 when filter changes
      });
    }
  
    // ====================
    // Profile Management
    // ==================== 
    const changePasswordForm = document.getElementById('change-password-form');
    if (changePasswordForm) {
      changePasswordForm.addEventListener('submit', async function(e) {
        e.preventDefault();
        
        const currentPassword = document.getElementById('current-password').value;
        const newPassword = document.getElementById('new-password').value;
        const confirmPassword = document.getElementById('confirm-password').value;
        
        // Validate passwords match
        if (newPassword !== confirmPassword) {
          showAlert('New passwords do not match', 'error');
          return;
        }
        
        // Validate password length
        if (newPassword.length < 6) {
          showAlert('New password must be at least 6 characters long', 'error');
          return;
        }
        
        const submitButton = this.querySelector('button[type="submit"]');
        submitButton.disabled = true;
        submitButton.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Changing Password...';
        
        try {
          const result = await changePassword(currentPassword, newPassword);
          
          // Show success message
          showAlert(result.message || 'Password changed successfully', 'success');
          
          // Reset form
          this.reset();
          
        } catch (error) {
          showAlert(error.message || 'Failed to change password', 'error');
        } finally {
          submitButton.disabled = false;
          submitButton.textContent = 'Change Password';
        }
      });
    }
    
    // All data initialization is now handled by the API calls above
  });