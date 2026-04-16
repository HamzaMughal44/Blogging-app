// ========================================
// SIMPLE BLOG APP - COMPLETE SCRIPT
// ========================================

// Firebase Configuration (Replace with your config)
const firebaseConfig = {
    apiKey: "AIzaSyA_lU01cG0UOLFLCHKynbGxRcv8se62Dvg",
    authDomain: "blogging-445fa.firebaseapp.com",
    projectId: "blogging-445fa",
    storageBucket: "blogging-445fa.firebasestorage.app",
    messagingSenderId: "93869121003",
    appId: "1:93869121003:web:61db2e1dd2c742a991cdae"
};

// Initialize Firebase
firebase.initializeApp(firebaseConfig);
const auth = firebase.auth();
const db = firebase.firestore();

// ========================================
// UTILITY FUNCTIONS
// ========================================

// Show error message
function showError(message) {
    const errorDiv = document.getElementById('errorMessage');
    if (errorDiv) {
        errorDiv.textContent = message;
        errorDiv.classList.remove('d-none');
    }
}

// Hide error message
function hideError() {
    const errorDiv = document.getElementById('errorMessage');
    if (errorDiv) {
        errorDiv.classList.add('d-none');
    }
}

// Show success message
function showSuccess(message) {
    const successDiv = document.getElementById('successMessage');
    if (successDiv) {
        successDiv.textContent = message;
        successDiv.classList.remove('d-none');
    }
}

// Format date for display
function formatDate(timestamp) {
    if (!timestamp) return '';
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

// Get greeting based on time
function getGreeting() {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good Morning';
    if (hour < 17) return 'Good Afternoon';
    if (hour < 21) return 'Good Evening';
    return 'Good Night';
}

// ========================================
// AUTHENTICATION FUNCTIONS
// ========================================

// Sign Up Function
async function signUp(email, password) {
    try {
        console.log('Creating user account...');
        const userCredential = await auth.createUserWithEmailAndPassword(email, password);
        const user = userCredential.user;
        
        console.log('User created:', user.uid);
        
        // Save user data to Firestore
        await db.collection('users').doc(user.uid).set({
            email: email,
            displayName: email.split('@')[0],
            profileImage: '',
            createdAt: firebase.firestore.FieldValue.serverTimestamp()
        });
        
        console.log('User data saved to Firestore');
        return { success: true, user: user };
        
    } catch (error) {
        console.error('Sign up error:', error);
        return { success: false, error: error.message };
    }
}

// Login Function
async function login(email, password) {
    try {
        console.log('Signing in user...');
        const userCredential = await auth.signInWithEmailAndPassword(email, password);
        const user = userCredential.user;
        
        console.log('User signed in:', user.uid);
        return { success: true, user: user };
        
    } catch (error) {
        console.error('Login error:', error);
        return { success: false, error: error.message };
    }
}

// Logout Function
async function logout() {
    try {
        // Show loading state
        const logoutBtn = document.getElementById('logoutBtn');
        if (logoutBtn) {
            logoutBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Logging out...';
            logoutBtn.disabled = true;
        }
        
        await auth.signOut();
        console.log('User signed out');
        
        // Show success message briefly
        if (logoutBtn) {
            logoutBtn.innerHTML = 'Logged out!';
            logoutBtn.classList.remove('btn-outline-light');
            logoutBtn.classList.add('btn-success');
        }
        
        // Redirect to index page after short delay
        setTimeout(() => {
            window.location.href = 'index.html';
        }, 1000);
        
    } catch (error) {
        console.error('Logout error:', error);
        
        // Reset button state
        const logoutBtn = document.getElementById('logoutBtn');
        if (logoutBtn) {
            logoutBtn.innerHTML = 'Logout';
            logoutBtn.disabled = false;
        }
        
        // Show error message
        alert('Error logging out. Please try again.');
    }
}

// ========================================
// BLOG FUNCTIONS
// ========================================

// Create Blog Post
async function createBlog(title, content) {
    const user = auth.currentUser;
    if (!user) {
        return { success: false, error: 'User not authenticated' };
    }
    
    try {
        // Get user data
        const userDoc = await db.collection('users').doc(user.uid).get();
        const userData = userDoc.exists ? userDoc.data() : null;
        
        // Create blog post
        const blogData = {
            title: title,
            body: content,
            authorId: user.uid,
            authorName: userData?.displayName || user.email.split('@')[0] || 'Anonymous',
            authorEmail: user.email,
            authorImage: userData?.profileImage || '',
            createdAt: firebase.firestore.FieldValue.serverTimestamp(),
            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
        };
        
        await db.collection('blogs').add(blogData);
        console.log('Blog created successfully');
        return { success: true };
        
    } catch (error) {
        console.error('Error creating blog:', error);
        return { success: false, error: error.message };
    }
}

// Update Blog Post
async function updateBlog(blogId, title, content) {
    try {
        await db.collection('blogs').doc(blogId).update({
            title: title,
            body: content,
            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
        });
        
        console.log('Blog updated successfully');
        return { success: true };
        
    } catch (error) {
        console.error('Error updating blog:', error);
        return { success: false, error: error.message };
    }
}

// Delete Blog Post
async function deleteBlog(blogId) {
    try {
        await db.collection('blogs').doc(blogId).delete();
        console.log('Blog deleted successfully');
        return { success: true };
        
    } catch (error) {
        console.error('Error deleting blog:', error);
        return { success: false, error: error.message };
    }
}

// Get All Blogs
async function getAllBlogs() {
    try {
        const blogsSnapshot = await db.collection('blogs')
            .orderBy('createdAt', 'desc')
            .get();
        
        const blogs = [];
        blogsSnapshot.forEach(doc => {
            blogs.push({
                id: doc.id,
                ...doc.data()
            });
        });
        
        return { success: true, blogs: blogs };
        
    } catch (error) {
        console.error('Error getting blogs:', error);
        return { success: false, error: error.message };
    }
}

// Get User's Blogs
async function getUserBlogs(userId) {
    try {
        const blogsSnapshot = await db.collection('blogs')
            .where('authorId', '==', userId)
            .orderBy('createdAt', 'desc')
            .get();
        
        const blogs = [];
        blogsSnapshot.forEach(doc => {
            blogs.push({
                id: doc.id,
                ...doc.data()
            });
        });
        
        return { success: true, blogs: blogs };
        
    } catch (error) {
        console.error('Error getting user blogs:', error);
        return { success: false, error: error.message };
    }
}

// ========================================
// UI FUNCTIONS
// ========================================

// Display Blogs in Container
function displayBlogs(blogs, containerId, showActions = false) {
    const container = document.getElementById(containerId);
    if (!container) return;
    
    if (blogs.length === 0) {
        container.innerHTML = '<div class="text-center text-muted"><p>No blog posts available.</p></div>';
        return;
    }
    
    let blogsHTML = '';
    blogs.forEach(blog => {
        blogsHTML += `
            <div class="card mb-4 blog-card">
                <div class="card-body">
                    <h5 class="card-title">${blog.title}</h5>
                    <div class="author-info mb-2">
                        <img src="${blog.authorImage || `https://ui-avatars.com/api/?name=${encodeURIComponent(blog.authorName || 'User')}&background=667eea&color=fff&size=40`}" 
                             class="author-avatar rounded-circle" alt="Author" width="40" height="40">
                        <div class="ms-2">
                            <p class="mb-0 fw-semibold">${blog.authorName}</p>
                            <small class="text-muted">${formatDate(blog.createdAt)}</small>
                        </div>
                    </div>
                    <p class="card-text">${blog.body}</p>
                    ${showActions ? `
                        <div class="blog-actions">
                            <button class="btn btn-outline-primary btn-sm" onclick="editBlog('${blog.id}', '${blog.title.replace(/'/g, "\\'")}', \`${blog.body.replace(/`/g, '\\`')}\`)">
                                Edit
                            </button>
                            <button class="btn btn-outline-danger btn-sm" onclick="confirmDeleteBlog('${blog.id}')">
                                Delete
                            </button>
                        </div>
                    ` : `
                        <a href="author.html?authorId=${blog.authorId}" class="btn btn-outline-primary btn-sm">
                            See all blogs from this author
                        </a>
                    `}
                </div>
            </div>
        `;
    });
    
    container.innerHTML = blogsHTML;
}

// Update Navigation for Logged In User
function updateNavigation(user, userData) {
    const authButtons = document.getElementById('authButtons');
    const userInfo = document.getElementById('userInfo');
    const userName = document.getElementById('userName');
    const userNameNav = document.getElementById('userNameNav');
    
    if (user) {
        // User is logged in
        if (authButtons) authButtons.classList.add('d-none');
        if (userInfo) userInfo.classList.remove('d-none');
        
        const displayName = userData?.displayName || user.email.split('@')[0];
        if (userName) userName.textContent = displayName;
        if (userNameNav) userNameNav.textContent = displayName;
    } else {
        // User is not logged in
        if (authButtons) authButtons.classList.remove('d-none');
        if (userInfo) userInfo.classList.add('d-none');
    }
}

// ========================================
// PAGE-SPECIFIC FUNCTIONS
// ========================================

// Initialize Home Page
function initHomePage() {
    const greetingElement = document.getElementById('greeting');
    if (greetingElement) {
        greetingElement.textContent = getGreeting() + '! Welcome to BlogApp';
    }
    
    // Load all blogs
    loadAllBlogs();
    
    // Setup logout button
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', logout);
    }
}

// Load All Blogs for Home Page
async function loadAllBlogs() {
    const result = await getAllBlogs();
    if (result.success) {
        displayBlogs(result.blogs, 'blogsContainer', false);
    } else {
        document.getElementById('blogsContainer').innerHTML = 
            '<div class="alert alert-danger">Error loading blogs.</div>';
    }
}

// Initialize Sign Up Page
function initSignUpPage() {
    const signupForm = document.getElementById('signupForm');
    if (!signupForm) return;
    
    signupForm.addEventListener('submit', async function(e) {
        e.preventDefault();
        hideError();
        
        const email = document.getElementById('email').value.trim();
        const password = document.getElementById('password').value;
        
        const result = await signUp(email, password);
        if (result.success) {
            window.location.href = 'dashboard.html';
        } else {
            showError(result.error);
        }
    });
}

// Initialize Login Page
function initLoginPage() {
    const loginForm = document.getElementById('loginForm');
    if (!loginForm) return;
    
    loginForm.addEventListener('submit', async function(e) {
        e.preventDefault();
        hideError();
        
        const email = document.getElementById('email').value.trim();
        const password = document.getElementById('password').value;
        
        const result = await login(email, password);
        if (result.success) {
            window.location.href = 'dashboard.html';
        } else {
            showError(result.error);
        }
    });
}

// Initialize Dashboard Page
function initDashboardPage() {
    let editingBlogId = null;
    
    // Blog form submission
    const blogForm = document.getElementById('blogForm');
    if (blogForm) {
        blogForm.addEventListener('submit', async function(e) {
            e.preventDefault();
            
            const title = document.getElementById('blogTitle').value.trim();
            const content = document.getElementById('blogBody').value.trim();
            
            let result;
            if (editingBlogId) {
                result = await updateBlog(editingBlogId, title, content);
            } else {
                result = await createBlog(title, content);
            }
            
            if (result.success) {
                blogForm.reset();
                editingBlogId = null;
                document.getElementById('submitBtn').textContent = 'Publish Blog';
                loadUserBlogs();
            } else {
                alert('Error: ' + result.error);
            }
        });
    }
    
    // Character counter
    const blogBodyInput = document.getElementById('blogBody');
    const charCountElement = document.getElementById('charCount');
    if (blogBodyInput && charCountElement) {
        blogBodyInput.addEventListener('input', function() {
            charCountElement.textContent = this.value.length;
        });
    }
    
    // Load user's blogs
    loadUserBlogs();
    
    // Setup logout button
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', logout);
    }
    
    // Global functions for blog actions
    window.editBlog = function(blogId, title, body) {
        editingBlogId = blogId;
        document.getElementById('blogTitle').value = title;
        document.getElementById('blogBody').value = body;
        document.getElementById('submitBtn').textContent = 'Update Blog';
        document.getElementById('blogForm').scrollIntoView({ behavior: 'smooth' });
    };
    
    window.confirmDeleteBlog = function(blogId) {
        if (confirm('Are you sure you want to delete this blog post?')) {
            deleteBlogPost(blogId);
        }
    };
    
    async function deleteBlogPost(blogId) {
        const result = await deleteBlog(blogId);
        if (result.success) {
            loadUserBlogs();
        } else {
            alert('Error deleting blog: ' + result.error);
        }
    }
}

// Load User's Blogs for Dashboard
async function loadUserBlogs() {
    const user = auth.currentUser;
    if (!user) return;
    
    const result = await getUserBlogs(user.uid);
    if (result.success) {
        displayBlogs(result.blogs, 'blogsContainer', true);
    } else {
        document.getElementById('blogsContainer').innerHTML = 
            '<div class="alert alert-danger">Error loading blogs.</div>';
    }
}

// ========================================
// AUTH STATE OBSERVER
// ========================================

auth.onAuthStateChanged(async (user) => {
    if (user) {
        console.log('User signed in:', user.uid);
        
        // Get user data
        try {
            const userDoc = await db.collection('users').doc(user.uid).get();
            const userData = userDoc.exists ? userDoc.data() : null;
            updateNavigation(user, userData);
        } catch (error) {
            console.error('Error loading user data:', error);
            updateNavigation(user, null);
        }
    } else {
        console.log('User signed out');
        updateNavigation(null, null);
    }
});

// ========================================
// PAGE INITIALIZATION
// ========================================

document.addEventListener('DOMContentLoaded', function() {
    const currentPage = window.location.pathname.split('/').pop();
    
    switch (currentPage) {
        case 'index.html':
        case '':
            initHomePage();
            break;
        case 'signup.html':
            initSignUpPage();
            break;
        case 'login.html':
            initLoginPage();
            break;
        case 'dashboard.html':
            initDashboardPage();
            break;
    }
});

console.log('Blog App Script Loaded Successfully!');