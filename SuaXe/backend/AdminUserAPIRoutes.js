const express = require('express');
const router = express.Router();
const Service = require('./admin-user');


// API lấy thông tin tất cả tài khoản
router.get('/api/users', authenticateToken, async (req, res) => {
    try {
        // Chỉ cho phép admin truy cập danh sách tài khoản
        if (req.user.role !== 1) {
            return res.status(403).json({
                success: false,
                message: 'Không có quyền truy cập danh sách tài khoản'
            });
        }

        const [users] = await pool.query('SELECT UserID FROM Users');

        res.json({
            success: true,
            data: users
        });
    } catch (error) {
        console.error('Lỗi khi lấy danh sách tài khoản:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi server: ' + error.message
        });
    }
});
module.exports = router;

