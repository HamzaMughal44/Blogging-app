document.addEventListener('DOMContentLoaded', function() {
    // Get author ID from URL parameters
    const urlParams = new URLSearchParams(window.location.search);
    const authorId = urlParams.get('authorId');

    if (!authorId) {
        document.getElementById('blogsContainer').innerHTML = 
            '<div class="alert alert-danger">Invalid author ID.</div>';
        return;
    }

    loadAuthorInfo();
    loadAuthorBlogs();

    async function loadAuthorInfo() {
        try {
            const userDoc = await db.collection('users').doc(authorId).get();
            
            if (!userDoc.exists) {
                document.getElementById('blogsContainer').innerHTML = 
                    '<div class="alert alert-danger">Author not found.</div>';
                return;
            }

            const userData = userDoc.data();
            const displayName = userData?.displayName || userData?.email?.split('@')[0] || 'Unknown User';
            
            document.getElementById('authorName').textContent = displayName;
            document.getElementById('authorNameTitle').textContent = displayName;
            document.getElementById('authorEmail').textContent = userData.email;
            
            if (userData.profileImage) {
                document.getElementById('authorImage').src = userData.profileImage;
            } else {
                document.getElementById('authorImage').src = `https://ui-avatars.com/api/?name=${encodeURIComponent(displayName)}&background=667eea&color=fff&size=100`;
            }

        } catch (error) {
            console.error('Error loading author info:', error);
            document.getElementById('blogsContainer').innerHTML = 
                '<div class="alert alert-danger">Error loading author information.</div>';
        }
    }

    async function loadAuthorBlogs() {
        try {
            const blogsContainer = document.getElementById('blogsContainer');
            blogsContainer.innerHTML = '<div class="text-center"><div class="spinner-border" role="status"></div></div>';

            const blogsSnapshot = await db.collection('blogs')
                .where('authorId', '==', authorId)
                .get();

            if (blogsSnapshot.empty) {
                blogsContainer.innerHTML = '<div class="text-center text-muted"><p>This author hasn\'t published any blogs yet.</p></div>';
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
                            <p class="blog-meta text-muted">
                                Published on ${formatDate(blog.createdAt)}
                                ${blog.updatedAt && blog.updatedAt !== blog.createdAt ? 
                                    `• Updated on ${formatDate(blog.updatedAt)}` : ''}
                            </p>
                            <p class="card-text">${blog.body}</p>
                        </div>
                    </div>
                `;
            });

            blogsContainer.innerHTML = blogsHTML;

        } catch (error) {
            console.error('Error loading author blogs:', error);
            document.getElementById('blogsContainer').innerHTML = 
                '<div class="alert alert-danger">Error loading blogs. Please refresh the page.</div>';
        }
    }
});