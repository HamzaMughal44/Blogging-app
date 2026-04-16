// Require authentication
requireAuth();

let editingBlogId = null;

document.addEventListener('DOMContentLoaded', function() {
    const blogForm = document.getElementById('blogForm');
    const blogBodyInput = document.getElementById('blogBody');
    const charCountElement = document.getElementById('charCount');
    const submitBtn = document.getElementById('submitBtn');
    const cancelEditBtn = document.getElementById('cancelEdit');
    const logoutBtn = document.getElementById('logoutBtn');
    const deleteModal = new bootstrap.Modal(document.getElementById('deleteModal'));
    let blogToDelete = null;

    // Character counter
    blogBodyInput.addEventListener('input', function() {
        const count = this.value.length;
        charCountElement.textContent = count;
    });

    // Load user info and blogs
    auth.onAuthStateChanged(async (user) => {
        if (user) {
            console.log('Auth state changed - User logged in:', user.uid);
            try {
                const userDoc = await db.collection('users').doc(user.uid).get();
                if (userDoc.exists) {
                    const userData = userDoc.data();
                    const displayName = userData?.displayName || user.email.split('@')[0] || 'User';
                    
                    const userNameElement = document.getElementById('userName');
                    const userNameNavElement = document.getElementById('userNameNav');
                    
                    if (userNameElement) {
                        userNameElement.textContent = displayName;
                    }
                    if (userNameNavElement) {
                        userNameNavElement.textContent = displayName;
                    }
                } else {
                    // If user document doesn't exist, create it
                    await db.collection('users').doc(user.uid).set({
                        email: user.email,
                        displayName: user.email.split('@')[0],
                        profileImage: '',
                        createdAt: firebase.firestore.FieldValue.serverTimestamp()
                    });
                    
                    const displayName = user.email.split('@')[0];
                    const userNameElement = document.getElementById('userName');
                    const userNameNavElement = document.getElementById('userNameNav');
                    
                    if (userNameElement) {
                        userNameElement.textContent = displayName;
                    }
                    if (userNameNavElement) {
                        userNameNavElement.textContent = displayName;
                    }
                }
                
                // Load blogs after user is confirmed
                loadUserBlogs();
                
            } catch (error) {
                console.error('Error loading user data:', error);
                // Fallback if there's any error
                const displayName = user.email.split('@')[0];
                const userNameElement = document.getElementById('userName');
                const userNameNavElement = document.getElementById('userNameNav');
                
                if (userNameElement) {
                    userNameElement.textContent = displayName;
                }
                if (userNameNavElement) {
                    userNameNavElement.textContent = displayName;
                }
                
                // Still try to load blogs
                loadUserBlogs();
            }
        } else {
            console.log('No user logged in, redirecting...');
            // User not logged in, redirect to login
            window.location.href = 'login.html';
        }
    });

    // Blog form submission
    blogForm.addEventListener('submit', async function(e) {
        e.preventDefault();
        
        if (!blogForm.checkValidity()) {
            blogForm.classList.add('was-validated');
            return;
        }

        const title = document.getElementById('blogTitle').value.trim();
        const body = document.getElementById('blogBody').value.trim();
        const user = auth.currentUser;

        if (!user) return;

        try {
            submitBtn.disabled = true;
            submitBtn.textContent = editingBlogId ? 'Updating...' : 'Publishing...';

            const userDoc = await db.collection('users').doc(user.uid).get();
            const userData = userDoc.exists ? userDoc.data() : null;

            const blogData = {
                title: title,
                body: body,
                authorId: user.uid,
                authorName: userData?.displayName || user.email.split('@')[0] || 'Anonymous',
                authorEmail: user.email,
                authorImage: userData?.profileImage || '',
                updatedAt: firebase.firestore.FieldValue.serverTimestamp()
            };

            console.log('Creating/updating blog with data:', blogData);

            if (editingBlogId) {
                // Update existing blog
                await db.collection('blogs').doc(editingBlogId).update(blogData);
                console.log('Blog updated:', editingBlogId);
                editingBlogId = null;
                submitBtn.textContent = 'Publish Blog';
                cancelEditBtn.classList.add('d-none');
            } else {
                // Create new blog
                blogData.createdAt = firebase.firestore.FieldValue.serverTimestamp();
                const docRef = await db.collection('blogs').add(blogData);
                console.log('New blog created with ID:', docRef.id);
                submitBtn.textContent = 'Publish Blog';
            }

            // Reset form
            blogForm.reset();
            blogForm.classList.remove('was-validated');
            charCountElement.textContent = '0';
            
            // Reload blogs immediately
            loadUserBlogs();

        } catch (error) {
            console.error('Error saving blog:', error);
            alert('Error saving blog. Please try again.');
        } finally {
            submitBtn.disabled = false;
        }
    });

    // Cancel edit
    cancelEditBtn.addEventListener('click', function() {
        editingBlogId = null;
        blogForm.reset();
        blogForm.classList.remove('was-validated');
        charCountElement.textContent = '0';
        submitBtn.textContent = 'Publish Blog';
        cancelEditBtn.classList.add('d-none');
    });

    // Logout
    logoutBtn.addEventListener('click', async function() {
        try {
            await auth.signOut();
            window.location.href = 'index.html';
        } catch (error) {
            console.error('Logout error:', error);
        }
    });

    // Delete confirmation
    document.getElementById('confirmDelete').addEventListener('click', async function() {
        if (blogToDelete) {
            try {
                await db.collection('blogs').doc(blogToDelete).delete();
                deleteModal.hide();
                loadUserBlogs();
                blogToDelete = null;
            } catch (error) {
                console.error('Error deleting blog:', error);
                alert('Error deleting blog. Please try again.');
            }
        }
    });

    // Load user's blogs - simplified version
    async function loadUserBlogs() {
        console.log('Starting to load user blogs...');
        
        const blogsContainer = document.getElementById('blogsContainer');
        if (!blogsContainer) {
            console.log('Blogs container not found');
            return;
        }

        blogsContainer.innerHTML = '<div class="text-center"><div class="spinner-border" role="status"></div><p class="mt-2">Loading your blogs...</p></div>';

        // Wait for user to be available
        let user = auth.currentUser;
        let attempts = 0;
        
        while (!user && attempts < 10) {
            console.log('Waiting for user auth... attempt', attempts + 1);
            await new Promise(resolve => setTimeout(resolve, 500));
            user = auth.currentUser;
            attempts++;
        }

        if (!user) {
            console.log('No user found after waiting');
            blogsContainer.innerHTML = '<div class="alert alert-warning">Please refresh the page and try again.</div>';
            return;
        }

        console.log('Loading blogs for user:', user.uid);

        try {
            const blogsSnapshot = await db.collection('blogs')
                .where('authorId', '==', user.uid)
                .get();

            console.log('Query completed. Found blogs:', blogsSnapshot.size);

            if (blogsSnapshot.empty) {
                blogsContainer.innerHTML = '<div class="text-center text-muted"><p>No blog posts yet. Create your first blog post above!</p></div>';
                return;
            }

            let blogs = [];
            blogsSnapshot.forEach(doc => {
                const blogData = doc.data();
                console.log('Blog found:', doc.id, blogData.title);
                blogs.push({
                    id: doc.id,
                    ...blogData
                });
            });

            // Sort by createdAt (latest first)
            blogs.sort((a, b) => {
                if (!a.createdAt || !b.createdAt) return 0;
                return b.createdAt.toDate() - a.createdAt.toDate();
            });

            let blogsHTML = '';
            blogs.forEach(blog => {
                blogsHTML += `
                    <div class="card mb-3 blog-card">
                        <div class="card-body">
                            <h5 class="card-title">${blog.title}</h5>
                            <p class="blog-meta">
                                Published on ${formatDate(blog.createdAt)}
                            </p>
                            <p class="card-text blog-content">${blog.body}</p>
                            <div class="blog-actions">
                                <button class="btn btn-outline-primary btn-sm" onclick="editBlog('${blog.id}', '${blog.title.replace(/'/g, "\\'")}', \`${blog.body.replace(/`/g, '\\`')}\`)">
                                    <i class="bi bi-pencil me-1"></i>Edit
                                </button>
                                <button class="btn btn-outline-danger btn-sm" onclick="deleteBlog('${blog.id}')">
                                    <i class="bi bi-trash me-1"></i>Delete
                                </button>
                            </div>
                        </div>
                    </div>
                `;
            });

            blogsContainer.innerHTML = blogsHTML;
            console.log('Blogs displayed successfully');

        } catch (error) {
            console.error('Error loading blogs:', error);
            blogsContainer.innerHTML = '<div class="alert alert-danger">Error loading blogs: ' + error.message + '</div>';
        }
    }

    // Global functions for blog actions
    window.editBlog = function(blogId, title, body) {
        editingBlogId = blogId;
        document.getElementById('blogTitle').value = title;
        document.getElementById('blogBody').value = body;
        charCountElement.textContent = body.length;
        submitBtn.textContent = 'Update Blog';
        cancelEditBtn.classList.remove('d-none');
        
        // Scroll to form
        document.getElementById('blogForm').scrollIntoView({ behavior: 'smooth' });
    };

    window.deleteBlog = function(blogId) {
        blogToDelete = blogId;
        deleteModal.show();
    };

    // Test function to manually load blogs
    window.testLoadBlogs = function() {
        console.log('Manual blog load test...');
        loadUserBlogs();
    };
});