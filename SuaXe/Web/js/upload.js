// upload.js - Xử lý chức năng cho trang upload hình ảnh

document.addEventListener('DOMContentLoaded', function() {
    const API_URL = 'http://localhost:3001/api';
    const serviceSelect = document.getElementById('serviceSelect');
    const imageFile = document.getElementById('imageFile');
    const imagePreview = document.getElementById('imagePreview');
    const noImageText = document.getElementById('noImageText');
    const uploadForm = document.getElementById('uploadForm');
    const successMessage = document.getElementById('successMessage');
    
    // Tải danh sách dịch vụ
    loadServices();
    
    // Xem trước hình ảnh khi chọn file
    imageFile.addEventListener('change', function() {
        const file = this.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = function(e) {
                imagePreview.src = e.target.result;
                imagePreview.style.display = 'block';
                noImageText.style.display = 'none';
            }
            reader.readAsDataURL(file);
        } else {
            imagePreview.style.display = 'none';
            noImageText.style.display = 'block';
        }
    });
    
    // Xử lý form submit
    uploadForm.addEventListener('submit', async function(e) {
        e.preventDefault();
        
        const serviceId = serviceSelect.value;
        const file = imageFile.files[0];
        
        if (!serviceId) {
            alert('Vui lòng chọn dịch vụ!');
            return;
        }
        
        if (!file) {
            alert('Vui lòng chọn hình ảnh!');
            return;
        }
        
        const formData = new FormData();
        formData.append('serviceImage', file);
        
        try {
            const response = await fetch(`${API_URL}/services/upload-image/${serviceId}`, {
                method: 'POST',
                body: formData
            });
            
            if (!response.ok) {
                throw new Error(`HTTP error! Status: ${response.status}`);
            }
            
            const data = await response.json();
            
            // Hiển thị thông báo thành công
            successMessage.style.display = 'block';
            
            // Reset form
            uploadForm.reset();
            imagePreview.style.display = 'none';
            noImageText.style.display = 'block';
            
            // Tự động ẩn thông báo sau 3 giây
            setTimeout(() => {
                successMessage.style.display = 'none';
            }, 3000);
        } catch (error) {
            console.error('Lỗi khi upload hình ảnh:', error);
            alert(`Lỗi khi upload hình ảnh: ${error.message}`);
        }
    });
    
    /**
     * Tải danh sách dịch vụ từ API
     */
    async function loadServices() {
        try {
            const response = await fetch(`${API_URL}/services`);
            if (!response.ok) {
                throw new Error(`HTTP error! Status: ${response.status}`);
            }
            
            const services = await response.json();
            
            // Xóa options cũ
            while (serviceSelect.options.length > 1) {
                serviceSelect.remove(1);
            }
            
            // Thêm options mới
            services.forEach(service => {
                const option = document.createElement('option');
                option.value = service.ServiceID;
                option.textContent = service.ServiceName;
                serviceSelect.appendChild(option);
            });
        } catch (error) {
            console.error('Lỗi khi tải dịch vụ:', error);
            alert(`Lỗi khi tải danh sách dịch vụ: ${error.message}`);
        }
    }
});