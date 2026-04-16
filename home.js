document.addEventListener('DOMContentLoaded', function() {
    const greetingElement = document.getElementById('greeting');
    const authButtons = document.getElementById('authButtons');
    const userInfo = document.getElementById('userInfo');
    const logoutBtn = document.getElementById('logoutBtn');

    // Set greeting
    greetingElement.textContent = getGreeting() + '! Welcome to BlogApp';

    // Auth state observer
    auth.onAuthStateChanged(async (user) => {
        if (user) {
            // User is logged in
            try {
                const userDoc = await db.collection('users').doc(user.uid).get();
                if (userDoc.exists) {
                    const userData = userDoc.data();
                    const displayName = userData?.displayName || user.email.split('@')[0] || 'User';
                    document.getElementById('userName').textContent = displayName;
                }
                authButtons.classList.add('d-none');
                userInfo.classList.remove('d-none');
            } catch (error) {
                console.error('Error loading user data:', error);
            }
        } else {
            // User is not logged in
            authButtons.classList.remove('d-none');
            userInfo.classList.add('d-none');
        }
        
        // Load all blogs
        loadAllBlogs();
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

    // Load all blogs from all users
    async function loadAllBlogs() {
        try {
            const blogsContainer = document.getElementById('blogsContainer');
            blogsContainer.innerHTML = '<div class="text-center"><div class="spinner-border" role="status"></div></div>';

            const blogsSnapshot = await db.collection('blogs').get();

            if (blogsSnapshot.empty) {
                blogsContainer.innerHTML = '<div class="text-center text-muted"><p>No blog posts available yet.</p></div>';
                return;
            }

            // Get blogs and sort them manually
            let blogs = [];
            blogsSnapshot.forEach(doc => {
                const blog = doc.data();
                blogs.push({
                    id: doc.id,
                    ...blog
                });
            });

            // Sort by createdAt manually (latest first)
            blogs.sort((a, b) => {
                if (!a.createdAt || !b.createdAt) return 0;
                return b.createdAt.toDate() - a.createdAt.toDate();
            });

            let blogsHTML = '';
            blogs.forEach(blog => {
                
                blogsHTML += `
                    <div class="card mb-4 blog-card">
                        <div class="card-body">
                            <h5 class="card-title">${blog.title}</h5>
                            <div class="author-info mb-2">
                                <img src="${blog.authorImage || `https://ui-avatars.com/api/?name=${encodeURIComponent(blog.authorName || 'User')}&background=667eea&color=fff&size=40`}" 
                                     class="author-avatar rounded-circle" alt="Author">
                                <div>
                                    <p class="mb-0 fw-semibold">${blog.authorName}</p>
                                    <small class="text-muted">${formatDate(blog.createdAt)}</small>
                                </div>
                            </div>
                            <p class="card-text text-truncate-3">${blog.body}</p>
                            <div class="d-flex justify-content-between align-items-center">
                                <a href="author.html?authorId=${blog.authorId}" class="btn btn-outline-primary btn-sm">
                                    See all blogs from this author
                                </a>
                            </div>
                                </a>
                            </div>
                        </div>
                    </div>
                `;
            });

            blogsContainer.innerHTML = blogsHTML;

        } catch (error) {
            console.error('Error loading blogs:', error);
            document.getElementById('blogsContainer').innerHTML = 
                '<div class="alert alert-danger">Error loading blogs. Please refresh the page.</div>';
        }
    }
});