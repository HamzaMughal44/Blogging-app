// Redirect if already authenticated
redirectIfAuthenticated();

document.addEventListener('DOMContentLoaded', function() {
    const signupForm = document.getElementById('signupForm');

    signupForm.addEventListener('submit', async function(e) {
        e.preventDefault();
        
        hideError('errorMessage');
        
        // Validate form
        if (!signupForm.checkValidity()) {
            signupForm.classList.add('was-validated');
            return;
        }

        const email = document.getElementById('email').value.trim();
        const password = document.getElementById('password').value;

        console.log('Starting signup with:', email);

        try {
            // Create user account
            const userCredential = await auth.createUserWithEmailAndPassword(email, password);
            const user = userCredential.user;
            
            console.log('User created successfully:', user.uid);

            // Save basic user profile to Firestore
            await db.collection('users').doc(user.uid).set({
                email: email,
                displayName: email.split('@')[0], // Use email prefix as display name
                profileImage: '',
                createdAt: firebase.firestore.FieldValue.serverTimestamp()
            });
            
            console.log('User data saved to Firestore');

            // Update display name
            await user.updateProfile({
                displayName: email.split('@')[0]
            });
            
            console.log('Profile updated successfully');

            // Show success message and redirect to login
            showSuccess('successMessage', 'Account created successfully! Please login to continue.');
            
            // Clear form
            signupForm.reset();
            signupForm.classList.remove('was-validated');
            
            // Redirect to login page after 2 seconds
            setTimeout(() => {
                window.location.href = 'login.html';
            }, 2000);

        } catch (error) {
            console.error('Signup error:', error);
            let errorMessage = 'An error occurred during signup.';
            
            switch (error.code) {
                case 'auth/email-already-in-use':
                    errorMessage = 'This email is already registered.';
                    break;
                case 'auth/weak-password':
                    errorMessage = 'Password is too weak.';
                    break;
                case 'auth/invalid-email':
                    errorMessage = 'Invalid email address.';
                    break;
                default:
                    errorMessage = error.message;
            }
            
            showError('errorMessage', errorMessage);
        }
    });

    // Bootstrap form validation
    const forms = document.querySelectorAll('.needs-validation');
    Array.from(forms).forEach(form => {
        form.addEventListener('submit', event => {
            if (!form.checkValidity()) {
                event.preventDefault();
                event.stopPropagation();
            }
            form.classList.add('was-validated');
        });
    });
});