// admin-services.js - JavaScript cho trang quản lý dịch vụ

document.addEventListener('DOMContentLoaded', function() {
    const API_URL = 'http://localhost:3001/api';
    
    // Biến lưu trữ dữ liệu
    let services = [];
    let selectedServiceId = null;
    
    // Kiểm tra xác thực admin
    checkAdminAuth();
    
    // Tải danh sách dịch vụ khi trang được load
    loadServices();
    
    // Thêm event listener cho các nút
    document.getElementById('addServiceBtn').addEventListener('click', openAddServiceModal);
    document.getElementById('saveServiceBtn').addEventListener('click', saveService);
    document.getElementById('confirmDeleteBtn').addEventListener('click', deleteService);
    document.getElementById('logout-link').addEventListener('click', logout);
    document.getElementById('dropdown-logout').addEventListener('click', logout);
    
    // Preview hình ảnh khi chọn file
    document.getElementById('serviceImage').addEventListener('change', function(e) {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = function(e) {
                document.getElementById('serviceImagePreview').src = e.target.result;
            }
            reader.readAsDataURL(file);
        }
    });

    /**
     * Kiểm tra xác thực admin
     */
    function checkAdminAuth() {
        const token = localStorage.getItem('token');
        const userInfo = localStorage.getItem('user');
        
        if (!token || !userInfo) {
            window.location.href = 'login.html';
            return;
        }
        
        try {
            const user = JSON.parse(userInfo);
            
            // Kiểm tra quyền admin (role = 1)
            if (user.role !== 1) {
                alert('Bạn không có quyền truy cập trang quản trị');
                window.location.href = 'index.html';
                return;
            }
            
            // Hiển thị thông tin người dùng
            updateUserInfo(user);
            
        } catch (error) {
            console.error('Lỗi phân tích dữ liệu người dùng:', error);
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            window.location.href = 'login.html';
        }
    }
    
    /**
     * Cập nhật thông tin người dùng trên giao diện
     */
    function updateUserInfo(user) {
        // Hiển thị tên người dùng
        const userNameElement = document.getElementById('userName');
        if (userNameElement) {
            userNameElement.textContent = user.fullName.toLowerCase() || user.email || 'Admin';
        }
        
        // Hiển thị avatar với chữ cái đầu tiên của tên
        const userAvatarElement = document.getElementById('userAvatar');
        if (userAvatarElement) {
            // Lấy chữ cái đầu tiên của tên và chuyển thành chữ hoa
            const firstLetter = user.fullName ? user.fullName.charAt(0).toUpperCase() : 'A';
            userAvatarElement.textContent = firstLetter;
            userAvatarElement.style.backgroundColor = generateColorFromName(user.fullName || user.email);
        }
    }
    
    /**
     * Tạo màu ngẫu nhiên từ tên
     */
    function generateColorFromName(name) {
        if (!name) return '#0d6efd';
        
        let hash = 0;
        for (let i = 0; i < name.length; i++) {
            hash = name.charCodeAt(i) + ((hash << 5) - hash);
        }
        
        const colors = [
            '#0d6efd', '#6610f2', '#6f42c1', '#e83e8c', 
            '#dc3545', '#fd7e14', '#ffc107', '#28a745',
            '#20c997', '#17a2b8', '#087990', '#5c636a'
        ];
        
        return colors[Math.abs(hash) % colors.length];
    }
    
    /**
     * Đăng xuất
     */
    function logout(e) {
        e.preventDefault();
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.location.href = 'login.html';
    }
    
    /**
     * Tải danh sách dịch vụ từ API
     */
    async function loadServices() {
        try {
            // Hiển thị loading
            document.getElementById('servicesList').innerHTML = `
                <tr>
                    <td colspan="7" class="text-center">
                        <div class="spinner-border text-primary" role="status">
                            <span class="visually-hidden">Đang tải...</span>
                        </div>
                        <p class="mt-2">Đang tải danh sách dịch vụ...</p>
                    </td>
                </tr>
            `;
            
            // Gọi API
            const response = await fetch(`${API_URL}/services`);
            
            if (!response.ok) {
                throw new Error(`Lỗi HTTP: ${response.status}`);
            }
            
            // Lưu dữ liệu vào biến toàn cục
            services = await response.json();
            
            // Render dữ liệu vào bảng
            renderServicesTable();
            
        } catch (error) {
            console.error('Lỗi khi tải dịch vụ:', error);
            showErrorMessage('Không thể tải danh sách dịch vụ. Vui lòng thử lại sau.');
            
            document.getElementById('servicesList').innerHTML = `
                <tr>
                    <td colspan="7" class="text-center text-danger">
                        <i class="bi bi-exclamation-triangle me-2"></i> Lỗi: ${error.message}
                    </td>
                </tr>
            `;
        }
    }
    
    /**
     * Hiển thị danh sách dịch vụ vào bảng
     */
    function renderServicesTable() {
        const tableBody = document.getElementById('servicesList');
        
        if (!services || services.length === 0) {
            tableBody.innerHTML = `
                <tr>
                    <td colspan="7" class="text-center">Chưa có dịch vụ nào</td>
                </tr>
            `;
            return;
        }
        
        let html = '';
        
        services.forEach(service => {
            const imagePath = service.ServiceImage || 'images/service-placeholder.jpg';
            
            html += `
                <tr>
                    <td>${service.ServiceID}</td>
                    <td>
                        <img src="${imagePath}" alt="${service.ServiceName}" 
                             style="width: 60px; height: 60px; object-fit: cover;" class="rounded">
                    </td>
                    <td>${service.ServiceName}</td>
                    <td>${service.Description || 'Không có mô tả'}</td>
                    <td>${formatCurrency(service.Price)}</td>
                    <td>${service.EstimatedTime || 0} phút</td>
                    <td>
                        <button class="btn btn-sm btn-primary" onclick="editService(${service.ServiceID})">
                            <i class="bi bi-pencil"></i>
                        </button>
                        <button class="btn btn-sm btn-danger" onclick="confirmDeleteService(${service.ServiceID}, '${service.ServiceName}')">
                            <i class="bi bi-trash"></i>
                        </button>
                    </td>
                </tr>
            `;
        });
        
        tableBody.innerHTML = html;
        
        // Khởi tạo DataTable nếu có jQuery
        if ($.fn.DataTable) {
            // Hủy DataTable cũ nếu đã tồn tại
            if ($.fn.DataTable.isDataTable('#servicesTable')) {
                $('#servicesTable').DataTable().destroy();
            }
            
            $('#servicesTable').DataTable({
                language: {
                    url: '//cdn.datatables.net/plug-ins/1.13.6/i18n/vi.json'
                },
                responsive: true
            });
        }
    }
    
    /**
     * Mở modal thêm dịch vụ mới
     */
    function openAddServiceModal() {
        // Reset form
        document.getElementById('serviceForm').reset();
        document.getElementById('serviceModalTitle').textContent = "Thêm dịch vụ mới";
        document.getElementById('serviceId').value = "";
        document.getElementById('serviceImagePreview').src = "images/service-placeholder.jpg";
        
        selectedServiceId = null;
        
        // Hiện modal
        const modal = new bootstrap.Modal(document.getElementById('serviceModal'));
        modal.show();
    }
    
    /**
     * Mở modal chỉnh sửa dịch vụ
     * @param {number} id ID của dịch vụ cần chỉnh sửa
     */
    window.editService = function(id) {
        const service = services.find(s => s.ServiceID === id);
        
        if (!service) {
            showErrorMessage('Không tìm thấy thông tin dịch vụ');
            return;
        }
        
        // Lưu ID dịch vụ đang chỉnh sửa
        selectedServiceId = id;
        
        // Cập nhật tiêu đề modal
        document.getElementById('serviceModalTitle').textContent = "Chỉnh sửa dịch vụ";
        
        // Điền thông tin dịch vụ vào form
        document.getElementById('serviceId').value = service.ServiceID;
        document.getElementById('serviceName').value = service.ServiceName;
        document.getElementById('serviceDescription').value = service.Description || '';
        document.getElementById('servicePrice').value = service.Price;
        document.getElementById('serviceTime').value = service.EstimatedTime || 0;
        
        // Hiển thị hình ảnh dịch vụ
        const imagePath = service.ServiceImage || 'images/service-placeholder.jpg';
        document.getElementById('serviceImagePreview').src = imagePath;
        
        // Hiện modal
        const modal = new bootstrap.Modal(document.getElementById('serviceModal'));
        modal.show();
    }
    
    /**
     * Hiển thị modal xác nhận xóa dịch vụ
     * @param {number} id ID của dịch vụ cần xóa
     * @param {string} name Tên dịch vụ
     */
    window.confirmDeleteService = function(id, name) {
        selectedServiceId = id;
        document.getElementById('deleteServiceName').textContent = name;
        
        const modal = new bootstrap.Modal(document.getElementById('deleteModal'));
        modal.show();
    }
    
    /**
     * Lưu dịch vụ (thêm mới hoặc cập nhật)
     */
    async function saveService() {
        try {
            // Validate form
            const serviceName = document.getElementById('serviceName').value.trim();
            const servicePrice = document.getElementById('servicePrice').value;
            const serviceTime = document.getElementById('serviceTime').value;
            
            if (!serviceName) {
                showErrorMessage('Vui lòng nhập tên dịch vụ');
                return;
            }
            
            if (!servicePrice || isNaN(servicePrice) || parseFloat(servicePrice) < 0) {
                showErrorMessage('Vui lòng nhập giá dịch vụ hợp lệ');
                return;
            }
            
            if (!serviceTime || isNaN(serviceTime) || parseInt(serviceTime) <= 0) {
                showErrorMessage('Vui lòng nhập thời gian dự kiến hợp lệ');
                return;
            }
            
            // Hiển thị trạng thái đang lưu
            const saveBtn = document.getElementById('saveServiceBtn');
            const saveSpinner = document.getElementById('saveSpinner');
            saveBtn.disabled = true;
            saveSpinner.classList.remove('d-none');
            
            // Chuẩn bị dữ liệu
            const serviceData = {
                ServiceName: serviceName,
                Description: document.getElementById('serviceDescription').value,
                Price: parseFloat(servicePrice),
                EstimatedTime: parseInt(serviceTime),
                EstimatedTimeHours: `${serviceTime} phút` // Định dạng cho dễ hiển thị
            };
            
            // Token xác thực
            const token = localStorage.getItem('token');
            const headers = {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            };
            
            let response;
            
            if (selectedServiceId) {
                // Cập nhật dịch vụ
                response = await fetch(`${API_URL}/services/${selectedServiceId}`, {
                    method: 'PUT',
                    headers: headers,
                    body: JSON.stringify(serviceData)
                });
            } else {
                // Thêm mới dịch vụ
                response = await fetch(`${API_URL}/services`, {
                    method: 'POST',
                    headers: headers,
                    body: JSON.stringify(serviceData)
                });
            }
            
            if (!response.ok) {
                throw new Error(`Lỗi HTTP: ${response.status}`);
            }
            
            const result = await response.json();
            
            // Xử lý upload hình ảnh nếu có
            const serviceImage = document.getElementById('serviceImage').files[0];
            if (serviceImage) {
                const formData = new FormData();
                formData.append('serviceImage', serviceImage);
                
                const uploadServiceId = selectedServiceId || result.ServiceID;
                
                const uploadResponse = await fetch(`${API_URL}/services/upload-image/${uploadServiceId}`, {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${token}`
                    },
                    body: formData
                });
                
                if (!uploadResponse.ok) {
                    console.warn('Có lỗi khi upload hình ảnh:', await uploadResponse.text());
                }
            }
            
            // Đóng modal
            const modal = bootstrap.Modal.getInstance(document.getElementById('serviceModal'));
            modal.hide();
            
            // Hiển thị thông báo thành công
            showSuccessMessage(selectedServiceId ? 'Cập nhật dịch vụ thành công' : 'Thêm dịch vụ mới thành công');
            
            // Tải lại danh sách dịch vụ
            loadServices();
            
        } catch (error) {
            console.error('Lỗi khi lưu dịch vụ:', error);
            showErrorMessage('Không thể lưu dịch vụ: ' + error.message);
        } finally {
            // Đặt lại trạng thái nút lưu
            const saveBtn = document.getElementById('saveServiceBtn');
            const saveSpinner = document.getElementById('saveSpinner');
            saveBtn.disabled = false;
            saveSpinner.classList.add('d-none');
        }
    }
    
    /**
     * Xóa dịch vụ
     */
    async function deleteService() {
        if (!selectedServiceId) {
            showErrorMessage('Không có ID dịch vụ để xóa');
            return;
        }
        
        try {
            // Hiển thị trạng thái đang xóa
            const deleteBtn = document.getElementById('confirmDeleteBtn');
            const deleteSpinner = document.getElementById('deleteSpinner');
            deleteBtn.disabled = true;
            deleteSpinner.classList.remove('d-none');
            
            // Gọi API để xóa dịch vụ
            const token = localStorage.getItem('token');
            const response = await fetch(`${API_URL}/services/${selectedServiceId}`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });
            
            if (!response.ok) {
                throw new Error(`Lỗi HTTP: ${response.status}`);
            }
            
            // Đóng modal
            const modal = bootstrap.Modal.getInstance(document.getElementById('deleteModal'));
            modal.hide();
            
            // Hiển thị thông báo thành công
            showSuccessMessage('Xóa dịch vụ thành công');
            
            // Tải lại danh sách dịch vụ
            loadServices();
            
        } catch (error) {
            console.error('Lỗi khi xóa dịch vụ:', error);
            showErrorMessage('Không thể xóa dịch vụ: ' + error.message);
        } finally {
            // Đặt lại trạng thái nút xóa
            const deleteBtn = document.getElementById('confirmDeleteBtn');
            const deleteSpinner = document.getElementById('deleteSpinner');
            deleteBtn.disabled = false;
            deleteSpinner.classList.add('d-none');
        }
    }
    
    /**
     * Hiển thị thông báo lỗi
     * @param {string} message Nội dung thông báo
     */
    function showErrorMessage(message) {
        const errorAlert = document.getElementById('errorAlert');
        errorAlert.textContent = message;
        errorAlert.style.display = 'block';
        
        // Tự động ẩn sau 5 giây
        setTimeout(() => {
            errorAlert.style.display = 'none';
        }, 5000);
    }
    
    /**
     * Hiển thị thông báo thành công
     * @param {string} message Nội dung thông báo
     */
    function showSuccessMessage(message) {
        const successAlert = document.getElementById('successAlert');
        successAlert.textContent = message;
        successAlert.style.display = 'block';
        
        // Tự động ẩn sau 5 giây
        setTimeout(() => {
            successAlert.style.display = 'none';
        }, 5000);
    }
    
    /**
     * Format số thành định dạng tiền tệ VNĐ
     * @param {number} amount Số tiền cần format
     * @returns {string} Chuỗi tiền tệ đã được format
     */
    function formatCurrency(amount) {
        return new Intl.NumberFormat('vi-VN', {
            style: 'currency',
            currency: 'VND',
            maximumFractionDigits: 0
        }).format(amount);
    }
});