// Check if user is authenticated
auth.onAuthStateChanged((user) => {
    if (!user) {
        window.location.href = 'login.html';
    }
});

document.addEventListener('DOMContentLoaded', function() {
    // Utility functions
    function showError(elementId, message) {
        const errorElement = document.getElementById(elementId);
        if (errorElement) {
            errorElement.textContent = message;
            errorElement.classList.remove('d-none');
        }
    }

    function hideError(elementId) {
        const errorElement = document.getElementById(elementId);
        if (errorElement) {
            errorElement.classList.add('d-none');
        }
    }

    function showSuccess(elementId, message) {
        const successElement = document.getElementById(elementId);
        if (successElement) {
            successElement.textContent = message;
            successElement.classList.remove('d-none');
        }
    }

    function hideSuccess(elementId) {
        const successElement = document.getElementById(elementId);
        if (successElement) {
            successElement.classList.add('d-none');
        }
    }

    const profileForm = document.getElementById('profileForm');
    const profileImageInput = document.getElementById('profileImageInput');
    const changePhotoBtn = document.getElementById('changePhotoBtn');
    const profileImage = document.getElementById('profileImage');
    const newPasswordInput = document.getElementById('newPassword');
    const logoutBtn = document.getElementById('logoutBtn');

    // Load user data
    auth.onAuthStateChanged(async (user) => {
        if (user) {
            try {
                const userDoc = await db.collection('users').doc(user.uid).get();
                if (userDoc.exists) {
                    const userData = userDoc.data();
                    const displayName = userData.displayName || user.email.split('@')[0];
                    
                    // Populate form
                    const displayNameElement = document.getElementById('displayName');
                    const emailElement = document.getElementById('email');
                    const userNameNavElement = document.getElementById('userNameNav');
                    
                    if (displayNameElement) {
                        displayNameElement.value = displayName;
                    }
                    if (emailElement) {
                        emailElement.value = userData.email;
                    }
                    if (userNameNavElement) {
                        userNameNavElement.textContent = displayName;
                    }
                    
                    // Set profile image
                    if (userData.profileImage) {
                        profileImage.src = userData.profileImage;
                    } else {
                        // Generate avatar with user's initials
                        profileImage.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(displayName)}&background=667eea&color=fff&size=150`;
                    }
                }
            } catch (error) {
                console.error('Error loading user data:', error);
            }
        }
    });

    // Change photo button
    changePhotoBtn.addEventListener('click', function() {
        profileImageInput.click();
    });

    // Handle profile image upload
    profileImageInput.addEventListener('change', async function(e) {
        const file = e.target.files[0];
        if (!file) return;

        const user = auth.currentUser;
        if (!user) return;

        try {
            if (!storage) {
                showError('errorMessage', 'Image upload not available. Please refresh the page.');
                this.value = '';
                return;
            }

            changePhotoBtn.innerHTML = 'Uploading...';
            
            const storageRef = storage.ref(`profile-images/${user.uid}/${file.name}`);
            await storageRef.put(file);
            const downloadURL = await storageRef.getDownloadURL();
            
            await db.collection('users').doc(user.uid).update({
                profileImage: downloadURL
            });

            profileImage.src = downloadURL;
            changePhotoBtn.innerHTML = 'Change Photo';
            
        } catch (error) {
            console.error('Upload error:', error);
            showError('errorMessage', 'Error uploading image. Please try again.');
            changePhotoBtn.innerHTML = 'Change Photo';
        }
        
        this.value = '';
    });

    // Profile form submission
    profileForm.addEventListener('submit', async function(e) {
        e.preventDefault();
        
        hideError('errorMessage');
        hideSuccess('successMessage');
        
        if (!profileForm.checkValidity()) {
            profileForm.classList.add('was-validated');
            return;
        }

        const user = auth.currentUser;
        if (!user) return;

        const displayName = document.getElementById('displayName').value.trim();
        const newPassword = newPasswordInput.value;

        try {
            const submitBtn = profileForm.querySelector('button[type="submit"]');
            submitBtn.disabled = true;
            submitBtn.textContent = 'Updating...';

            // Update user document in Firestore
            await db.collection('users').doc(user.uid).update({
                displayName: displayName,
                updatedAt: firebase.firestore.FieldValue.serverTimestamp()
            });

            // Update display name
            await user.updateProfile({
                displayName: displayName
            });

            // Update password if provided
            if (newPassword) {
                await user.updatePassword(newPassword);
                newPasswordInput.value = '';
            }

            // Update navbar
            const userNameNavElement = document.getElementById('userNameNav');
            if (userNameNavElement) {
                userNameNavElement.textContent = displayName;
            }

            showSuccess('successMessage', 'Profile updated successfully!');
            profileForm.classList.remove('was-validated');

        } catch (error) {
            console.error('Error updating profile:', error);
            let errorMessage = 'Error updating profile. Please try again.';
            
            switch (error.code) {
                case 'auth/weak-password':
                    errorMessage = 'Password is too weak.';
                    break;
                case 'auth/requires-recent-login':
                    errorMessage = 'Please log out and log back in before changing your password.';
                    break;
                default:
                    errorMessage = error.message;
            }
            
            showError('errorMessage', errorMessage);
        } finally {
            const submitBtn = profileForm.querySelector('button[type="submit"]');
            submitBtn.disabled = false;
            submitBtn.textContent = 'Update Profile';
        }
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
});