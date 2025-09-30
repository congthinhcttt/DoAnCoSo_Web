// login.js - JavaScript cho trang đăng nhập thống nhất

document.addEventListener('DOMContentLoaded', function() {
    const API_URL = 'http://localhost:3001/api';
    
    // Kiểm tra nếu đã đăng nhập
    checkAlreadyLoggedIn();
    
    // Form đăng nhập
    const loginForm = document.getElementById('loginForm');
    const loginButton = document.getElementById('loginButton');
    const loginSpinner = document.getElementById('loginSpinner');
    const errorAlert = document.getElementById('error-alert');
    const successAlert = document.getElementById('success-alert');
    
    // Toggle hiện/ẩn mật khẩu
    const togglePasswordBtn = document.querySelector('.toggle-password');
    
    if (togglePasswordBtn) {
        togglePasswordBtn.addEventListener('click', function() {
            const passwordInput = document.getElementById('password');
            const icon = this.querySelector('i');
            
            // Chuyển đổi type của input password
            if (passwordInput.type === 'password') {
                passwordInput.type = 'text';
                icon.classList.remove('bi-eye');
                icon.classList.add('bi-eye-slash');
            } else {
                passwordInput.type = 'password';
                icon.classList.remove('bi-eye-slash');
                icon.classList.add('bi-eye');
            }
        });
    }
    
    // Xử lý submit form đăng nhập
    if (loginForm) {
        loginForm.addEventListener('submit', async function(e) {
            e.preventDefault();
            
            // Ẩn thông báo cũ
            hideAlerts();
            
            // Lấy giá trị từ form
            const email = document.getElementById('email').value.trim();
            const password = document.getElementById('password').value;
            const rememberMe = document.getElementById('rememberMe').checked;
            
            // Validate
            if (!email || !password) {
                showError('Vui lòng nhập đầy đủ email và mật khẩu');
                return;
            }
            
            // Hiển thị trạng thái đang đăng nhập
            setLoading(true);
            
            try {
                // Gọi API đăng nhập
                const response = await fetch(`${API_URL}/auth/login`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({ email, password })
                });
                
                const data = await response.json();
                
                if (response.ok && data.success) {
                    // Lưu thông tin đăng nhập
                    localStorage.setItem('token', data.token);
                    localStorage.setItem('user', JSON.stringify(data.user));
                    
                    // Lưu trạng thái "ghi nhớ đăng nhập" nếu được chọn
                    if (rememberMe) {
                        localStorage.setItem('rememberLogin', 'true');
                    } else {
                        localStorage.removeItem('rememberLogin');
                    }
                    
                    // Kiểm tra vai trò người dùng để hiển thị thông báo phù hợp
                    let successMessage = 'Đăng nhập thành công! Đang chuyển hướng...';
                    if (data.user.role === 1) {
                        successMessage = 'Đăng nhập Admin thành công! Đang chuyển hướng...';
                    }
                    
                    // Hiển thị thông báo thành công
                    showSuccess(successMessage);
                    
                    // Chuyển hướng dựa trên vai trò người dùng
                    setTimeout(() => {
                        if (data.user.role === 1) {
                            // Admin - Chuyển đến trang quản trị
                            window.location.href = 'admin.html';
                        } else if (data.user.role === 3) {
                            // Thợ sửa xe - Chuyển đến trang thợ (nếu có)
                            window.location.href = 'mechanic-dashboard.html';
                        } else {
                            // Khách hàng thông thường - Chuyển đến trang chủ
                            window.location.href = 'index.html';
                        }
                    }, 1500);
                } else {
                    // Xử lý lỗi
                    const errorMessage = data.message || 'Đăng nhập thất bại';
                    showError(errorMessage);
                    setLoading(false);
                }
            } catch (error) {
                console.error('Lỗi đăng nhập:', error);
                showError('Không thể kết nối đến máy chủ. Vui lòng thử lại sau.');
                setLoading(false);
            }
        });
    }
    
    /**
     * Kiểm tra nếu đã đăng nhập
     */
    function checkAlreadyLoggedIn() {
        const token = localStorage.getItem('token');
        const userInfo = localStorage.getItem('user');
        
        if (token && userInfo) {
            try {
                const user = JSON.parse(userInfo);
                
                // Kiểm tra token hợp lệ bằng cách gọi API
                fetch(`${API_URL}/auth/me`, {
                    headers: {
                        'Authorization': `Bearer ${token}`
                    }
                })
                .then(response => {
                    if (!response.ok) {
                        throw new Error('Token không hợp lệ');
                    }
                    return response.json();
                })
                .then(data => {
                    if (data.success) {
                        // Người dùng đã đăng nhập, chuyển hướng dựa trên vai trò
                        if (user.role === 1) {
                            // Admin - chuyển đến trang quản trị
                            window.location.href = 'admin.html';
                        } else if (user.role === 3) {
                            // Thợ sửa xe - chuyển đến trang thợ (nếu có)
                            window.location.href = 'mechanic-dashboard.html';
                        } else {
                            // Khách hàng thông thường - chuyển đến trang chủ
                            window.location.href = 'index.html';
                        }
                    }
                })
                .catch(error => {
                    // Token không hợp lệ, xóa thông tin đăng nhập
                    console.error('Lỗi xác thực:', error);
                    localStorage.removeItem('token');
                    localStorage.removeItem('user');
                });
            } catch (error) {
                // Xóa thông tin đăng nhập không hợp lệ
                localStorage.removeItem('token');
                localStorage.removeItem('user');
                console.error('Lỗi xác thực:', error);
            }
        }
    }
    
    /**
     * Hiển thị thông báo lỗi
     */
    function showError(message) {
        if (errorAlert) {
            errorAlert.textContent = message;
            errorAlert.style.display = 'block';
            
            // Tự động ẩn sau 5 giây
            setTimeout(() => {
                errorAlert.style.display = 'none';
            }, 5000);
        }
    }
    
    /**
     * Hiển thị thông báo thành công
     */
    function showSuccess(message) {
        if (successAlert) {
            successAlert.textContent = message;
            successAlert.style.display = 'block';
        }
    }
    
    /**
     * Ẩn tất cả thông báo
     */
    function hideAlerts() {
        if (errorAlert) errorAlert.style.display = 'none';
        if (successAlert) successAlert.style.display = 'none';
    }
    
    /**
     * Thay đổi trạng thái đang tải
     */
    function setLoading(isLoading) {
        if (loginButton && loginSpinner) {
            loginButton.disabled = isLoading;
            loginSpinner.style.display = isLoading ? 'inline-block' : 'none';
        }
    }
});



