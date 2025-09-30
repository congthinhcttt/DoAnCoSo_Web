// server.js - File chính của server

// Import các module cần thiết
const express = require('express');
const cors = require('cors');
const mysql = require('mysql2/promise');
const path = require('path');
const multer = require('multer');
const fs = require('fs');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const session = require('express-session'); // Thêm vào
const passport = require('passport'); // Thêm vào
const Auth0Strategy = require('passport-auth0'); // Thêm vào
const auth0Config = require('./auth0Config'); // Thêm vào
const profileRoutes = require('./profileRoutes'); // Thêm vào

// Import các route
const { router: authRoutes, authenticateToken } = require('./authRoutes');
const auth0Routes = require('./auth0Routes'); // Thêm vào
const serviceRoutes = require('./serviceRoutes');
const bookingRoutes = require('./bookingRoutes');
const scheduleRoutes = require('./scheduleRoutes');
const userRoutes = require('./userRoutes');
const revenueRoutes = require('./revenueRoutes');
const mechanicsRoutes = require('./mechanicsRoutes');


// Khởi tạo Express app
const app = express();
const PORT = 3001;

// Cấu hình CORS
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// CẤU HÌNH MIDDLEWARE
// Middleware kiểm tra quyền admin
const checkAdminAccess = (req, res, next) => {
  if (req.user && req.user.role === 1) {
    next();
  } else {
    return res.status(403).json({
      success: false,
      message: 'Không có quyền truy cập. Yêu cầu quyền admin.'
    });
  }
};

// Cấu hình parser
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Tạo pool kết nối database
const pool = mysql.createPool({
    host: 'localhost',
    user: 'root',
    password: 'Thinhnguyen1@',
    database: 'websuaxe',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

// Kiểm tra kết nối database
(async () => {
    try {
        const connection = await pool.getConnection();
        console.log('✅ Kết nối MySQL thành công!');
        connection.release();
    } catch (error) {
        console.error('❌ Lỗi kết nối MySQL:', error);
        console.error('Vui lòng kiểm tra thông tin kết nối database');
        process.exit(1); // Thoát ứng dụng nếu không kết nối được database
    }
})();

// Cấu hình lưu trữ hình ảnh với multer
const serviceImageDir = path.join(__dirname, '../Web/images/services');
if (!fs.existsSync(serviceImageDir)) {
  fs.mkdirSync(serviceImageDir, { recursive: true });
  console.log('✅ Đã tạo thư mục images/services');
}

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, serviceImageDir);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  }
});

const fileFilter = (req, file, cb) => {
  if (file.mimetype.startsWith('image/')) {
    cb(null, true);
  } else {
    cb(new Error('Chỉ cho phép upload file hình ảnh!'), false);
  }
};

const upload = multer({ 
  storage: storage,
  fileFilter: fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024 // Giới hạn 5MB
  }
});

app.use(session({
  secret: auth0Config.secret,
  resave: false,
  saveUninitialized: false,
  cookie: { 
    secure: process.env.NODE_ENV === 'production', 
    maxAge: 24 * 60 * 60 * 1000 // 24 giờ
  }
}));


// Khởi tạo Passport
app.use(passport.initialize());
app.use(passport.session());

// Cấu hình Auth0 Strategy (sử dụng giá trị từ file .env)
passport.use(new Auth0Strategy(
  {
    domain: process.env.AUTH0_DOMAIN || 'suaxevqt.us.auth0.com',
    clientID: process.env.AUTH0_CLIENT_ID || 'Tx9OAiBl5gdRMWGCMNVxXzOS7cbtLwHi',
    clientSecret: process.env.AUTH0_CLIENT_SECRET || 'DkOcRDVlown4Em3ajoRwALgLOeHAttn2_ss9Fyuyzr_n6jKdwSOMuGPFQX85MzJ2',
    // Thay đổi dòng này, đừng ghép nối đường dẫn
    callbackURL: 'http://localhost:3001/api/auth0/callback'
  },
  function(accessToken, refreshToken, extraParams, profile, done) {
    return done(null, profile);
  }
));

passport.serializeUser(function(user, done) {
  done(null, user);
});

passport.deserializeUser(function(user, done) {
  done(null, user);
});

// Cấu hình API Routes
app.use('/api/auth', authRoutes);
app.use('/api/services', serviceRoutes);
app.use('/api/booking', bookingRoutes);
app.use('/api/schedules', scheduleRoutes);
app.use('/api/users', userRoutes);
app.use('/api/schedule', scheduleRoutes);
app.use('/api/revenue', revenueRoutes);
app.use('/api/mechanics', mechanicsRoutes); // Thêm routes cho kỹ thuật viên
app.use('/api/auth', authRoutes);
app.use('/api/auth0', auth0Routes); // Thêm route Auth0/Google
app.use('/api/services', serviceRoutes);
app.use('/api/users', profileRoutes); // Thêm route profile

// =================================================
// API ENDPOINTS
// =================================================

// API test
app.get('/api/test', (req, res) => {
    res.json({ message: 'API đang hoạt động!' });
});

// API ví dụ yêu cầu xác thực
app.get('/api/protected-example', authenticateToken, (req, res) => {
    res.json({ 
        success: true, 
        message: 'Bạn đã đăng nhập thành công', 
        user: req.user 
    });
});

app.get('/api/dashboard/data', authenticateToken, async (req, res) => {
    try {
      // Lấy dữ liệu từ database
      const dashboardData = {
        success: true,
        dashboard: {
          totalBookings: 10,  // Thay bằng dữ liệu thực từ database
          completedBookings: 5,
          cancelledBookings: 2
        }
      };
      res.json(dashboardData);
    } catch (error) {
      console.error('Lỗi khi lấy dữ liệu dashboard:', error);
      res.status(500).json({ 
        success: false, 
        message: 'Lỗi server: ' + error.message 
      });
    }
}); 

// API admin dashboard - tổng quan
app.get('/api/admin/dashboard/summary', authenticateToken, checkAdminAccess, async (req, res) => {
  try {
    // Lấy ngày và năm hiện tại
    const today = new Date().toISOString().split('T')[0];
    const currentMonth = new Date().getMonth() + 1;
    const currentYear = new Date().getFullYear();
    
    // Lấy thông tin lịch hẹn hôm nay
    const [todayAppointments] = await pool.query(
      'SELECT COUNT(*) as count FROM Appointments WHERE DATE(AppointmentDate) = ?',
      [today]
    );
    
    // Lấy tổng doanh thu tháng
    const [monthlyRevenue] = await pool.query(
      'SELECT SUM(Amount) as total FROM Payments WHERE MONTH(PaymentDate) = ? AND YEAR(PaymentDate) = ? AND Status = "Completed"',
      [currentMonth, currentYear]
    );
    
    // Lấy tổng số khách hàng
    const [customersCount] = await pool.query(
      'SELECT COUNT(*) as count FROM Users WHERE RoleID = 2'
    );
    
    // Lấy số lịch hẹn đang chờ xử lý
    const [pendingAppointments] = await pool.query(
      'SELECT COUNT(*) as count FROM Appointments WHERE Status = "Pending"'
    );
    
    // Lấy doanh thu theo tháng trong năm hiện tại
    const [revenueData] = await pool.query(`
      SELECT 
        MONTH(p.PaymentDate) as month,
        SUM(p.Amount) as revenue
      FROM Payments p
      WHERE p.Status = "Completed"
      AND YEAR(p.PaymentDate) = ?
      GROUP BY MONTH(p.PaymentDate)
      ORDER BY month
    `, [currentYear]);
    
    // Tạo mảng doanh thu theo tháng
    const monthlyRevenueData = Array(12).fill(0);
    revenueData.forEach(item => {
      if (item.month >= 1 && item.month <= 12) {
        monthlyRevenueData[item.month - 1] = parseFloat(item.revenue || 0);
      }
    });
    
    // Lấy dữ liệu dịch vụ phổ biến
    const [servicesData] = await pool.query(`
      SELECT 
        s.ServiceName,
        COUNT(aps.AppointmentServiceID) as serviceCount
      FROM Services s
      JOIN AppointmentServices aps ON s.ServiceID = aps.ServiceID
      JOIN Appointments a ON aps.AppointmentID = a.AppointmentID
      WHERE a.Status = 'Completed'
      GROUP BY s.ServiceID
      ORDER BY serviceCount DESC
      LIMIT 5
    `);
    
    // Tạo dữ liệu cho biểu đồ dịch vụ
    const serviceLabels = servicesData.map(item => item.ServiceName);
    const serviceValues = servicesData.map(item => item.serviceCount);
    
    res.json({
      success: true,
      data: {
        todayAppointments: todayAppointments[0].count,
        monthlyRevenue: monthlyRevenue[0].total || 0,
        totalCustomers: customersCount[0].count,
        pendingAppointments: pendingAppointments[0].count,
        revenueData: {
          values: monthlyRevenueData
        },
        serviceData: {
          labels: serviceLabels,
          values: serviceValues
        }
      }
    });
  } catch (error) {
    console.error('Lỗi khi lấy dữ liệu dashboard:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Lỗi server: ' + error.message 
    });
  }
});



// Thêm middleware log để debug
app.use((req, res, next) => {
    console.log(`${new Date().toISOString()} - ${req.method} ${req.url}`);
    next();
});

// API lịch hẹn gần đây cho dashboard
app.get('/api/admin/dashboard/recent-booking', authenticateToken, checkAdminAccess, async (req, res) => {
    try {
        // Kiểm tra quyền admin
        /*
        if (req.user.role !== 1) {
            return res.status(403).json({ 
                success: false, 
                message: 'Không có quyền truy cập' 
            });
        }
            */
        
        // Lấy 5 lịch hẹn gần đây nhất
        const [bookings] = await pool.query(`
            SELECT a.*, u.FullName, u.PhoneNumber, 
                   (SELECT GROUP_CONCAT(s.ServiceName SEPARATOR ', ') 
                    FROM AppointmentServices ap 
                    JOIN Services s ON ap.ServiceID = s.ServiceID 
                    WHERE ap.AppointmentID = a.AppointmentID) AS Services
            FROM Appointments a
            LEFT JOIN Users u ON a.UserID = u.UserID
            ORDER BY a.AppointmentDate DESC
            LIMIT 5
        `);
        
        res.json({
            success: true,
            bookings: bookings
        });
    } catch (error) {
        console.error('Lỗi khi lấy lịch hẹn gần đây:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Lỗi server: ' + error.message 
        });
    }
});
  
// API lịch hẹn gần đây cho trang admin-booking
app.get('/api/booking/admin/recent-bookings', authenticateToken, async (req, res) => {
    try {
        // Kiểm tra quyền admin
        if (req.user.role !== 1) {
            return res.status(403).json({ 
                success: false, 
                message: 'Không có quyền truy cập' 
            });
        }
        
        // Lấy số lượng lịch hẹn (mặc định 10)
        const limit = req.query.limit || 10;
        
        // Lấy lịch hẹn gần đây
        const [bookings] = await pool.query(`
            SELECT a.*, u.FullName, u.PhoneNumber, v.LicensePlate, v.Brand, v.Model,
                   (SELECT GROUP_CONCAT(s.ServiceName SEPARATOR ', ') 
                    FROM AppointmentServices ap 
                    JOIN Services s ON ap.ServiceID = s.ServiceID 
                    WHERE ap.AppointmentID = a.AppointmentID) AS Services
            FROM Appointments a
            LEFT JOIN Users u ON a.UserID = u.UserID
            LEFT JOIN Vehicles v ON a.VehicleID = v.VehicleID
            ORDER BY a.AppointmentDate DESC
            LIMIT ?
        `, [parseInt(limit)]);
        
        res.json({
            success: true,
            bookings: bookings
        });
    } catch (error) {
        console.error('Lỗi khi lấy lịch hẹn gần đây:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Lỗi server: ' + error.message 
        });
    }
});

// API admin dashboard - tổng quan
app.get('/api/admin/dashboard/summary', authenticateToken, async (req, res) => {
    try {
        // Kiểm tra quyền admin
        if (req.user.role !== 1) {
            return res.status(403).json({ 
                success: false, 
                message: 'Không có quyền truy cập' 
            });
        }
        
        // Lấy thông tin lịch hẹn hôm nay
        const today = new Date().toISOString().split('T')[0];
        const [todayAppointments] = await pool.query(
            'SELECT COUNT(*) as count FROM Appointments WHERE DATE(AppointmentDate) = ?',
            [today]
        );
        
        // Lấy tổng doanh thu tháng
        const currentMonth = new Date().getMonth() + 1;
        const currentYear = new Date().getFullYear();
        const [monthlyRevenue] = await pool.query(
            'SELECT SUM(Amount) as total FROM Payments WHERE MONTH(PaymentDate) = ? AND YEAR(PaymentDate) = ? AND Status = "Completed"',
            [currentMonth, currentYear]
        );
        
        // Lấy tổng số khách hàng
        const [customersCount] = await pool.query(
            'SELECT COUNT(*) as count FROM Users WHERE RoleID = 2'
        );
        
        // Lấy số lịch hẹn đang chờ xử lý
        const [pendingAppointments] = await pool.query(
            'SELECT COUNT(*) as count FROM Appointments WHERE Status = "Pending"'
        );
        
        res.json({
            success: true,
            data: {
                todayAppointments: todayAppointments[0].count,
                monthlyRevenue: monthlyRevenue[0].total || 0,
                totalCustomers: customersCount[0].count,
                pendingAppointments: pendingAppointments[0].count
            }
        });
    } catch (error) {
        console.error('Lỗi khi lấy dữ liệu dashboard:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Lỗi server: ' + error.message 
        });
    }
});

// API lấy danh sách kỹ thuật viên cho trang admin-booking
app.get('/api/admin/mechanics', authenticateToken, async (req, res) => {
    try {
        // Kiểm tra quyền admin
        if (req.user.role !== 1) {
            return res.status(403).json({ 
                success: false, 
                message: 'Không có quyền truy cập' 
            });
        }
        
        // Lấy danh sách kỹ thuật viên (RoleID = 3)
        const [mechanics] = await pool.query(`
            SELECT UserID, FullName, Email, PhoneNumber, CreatedAt
            FROM Users
            WHERE RoleID = 3
            ORDER BY FullName
        `);
        
        res.json({
            success: true,
            mechanics: mechanics
        });
    } catch (error) {
        console.error('Lỗi khi lấy danh sách kỹ thuật viên:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Lỗi server: ' + error.message 
        });
    }
});

// API admin dashboard
app.get('/api/admin/dashboard', authenticateToken, async (req, res) => {
  try {
      // Kiểm tra quyền admin
      if (req.user.role !== 1) {
          return res.status(403).json({ 
              success: false, 
              message: 'Không có quyền truy cập' 
          });
      }
      
      // Lấy thông tin lịch hẹn hôm nay
      const today = new Date().toISOString().split('T')[0];
      const [todayAppointments] = await pool.query(
          'SELECT COUNT(*) as count FROM Appointments WHERE DATE(AppointmentDate) = ?',
          [today]
      );
      
      // Lấy tổng doanh thu tháng
      const currentMonth = new Date().getMonth() + 1;
      const currentYear = new Date().getFullYear();
      const [monthlyRevenue] = await pool.query(
          'SELECT SUM(Amount) as total FROM Payments WHERE MONTH(PaymentDate) = ? AND YEAR(PaymentDate) = ? AND Status = "Completed"',
          [currentMonth, currentYear]
      );
      
      // Lấy tổng số khách hàng
      const [customersCount] = await pool.query(
          'SELECT COUNT(*) as count FROM Users WHERE RoleID = 2'
      );
      
      // Lấy số lịch hẹn đang chờ xử lý
      const [pendingAppointments] = await pool.query(
          'SELECT COUNT(*) as count FROM Appointments WHERE Status = "Pending"'
      );
      
      res.json({
          success: true,
          data: {
              todayAppointments: todayAppointments[0].count,
              monthlyRevenue: monthlyRevenue[0].total || 0,
              totalCustomers: customersCount[0].count,
              pendingAppointments: pendingAppointments[0].count
          }
      });
  } catch (error) {
      console.error('Lỗi khi lấy dữ liệu dashboard:', error);
      res.status(500).json({ 
          success: false, 
          message: 'Lỗi server: ' + error.message 
      });
  }
});

// API lấy danh sách dịch vụ
app.get('/api/services', async (req, res) => {
    try {
        const [rows] = await pool.query('SELECT * FROM Services');
        res.json(rows);
    } catch (error) {
        console.error('Lỗi khi lấy dịch vụ:', error);
        res.status(500).json({ error: error.message });
    }
});

// API upload hình ảnh dịch vụ
app.post('/api/services/upload-image/:id', upload.single('serviceImage'), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ success: false, error: 'Không có file nào được upload' });
      }
      
      const serviceId = req.params.id;
      
      // Kiểm tra serviceId có hợp lệ không
      if (!serviceId || isNaN(parseInt(serviceId))) {
        return res.status(400).json({ success: false, error: 'ID dịch vụ không hợp lệ' });
      }
      
      // Kiểm tra dịch vụ có tồn tại không
      const [serviceRows] = await pool.query('SELECT ServiceID FROM Services WHERE ServiceID = ?', [serviceId]);
      if (serviceRows.length === 0) {
        return res.status(404).json({ success: false, error: 'Không tìm thấy dịch vụ' });
      }
      
      // Đường dẫn tương đối để lưu vào cơ sở dữ liệu
      const imagePath = `images/services/${req.file.filename}`;
      
      // Cập nhật cơ sở dữ liệu
      await pool.query('UPDATE Services SET ServiceImage = ? WHERE ServiceID = ?', [imagePath, serviceId]);
      
      res.json({ 
        success: true, 
        message: 'Upload hình ảnh thành công', 
        path: imagePath 
      });
    } catch (error) {
      console.error('Lỗi khi upload hình ảnh:', error);
      res.status(500).json({ success: false, error: error.message });
    }
});

// API cập nhật thông tin dịch vụ
app.put('/api/services/:id', async (req, res) => {
  try {
    const serviceId = req.params.id;
    const { ServiceName, Description, Price, EstimatedTime, EstimatedTimeHours } = req.body;
    
    await pool.query(
      'UPDATE Services SET ServiceName = ?, Description = ?, Price = ?, EstimatedTime = ?, EstimatedTimeHours = ? WHERE ServiceID = ?',
      [ServiceName, Description, Price, EstimatedTime, EstimatedTimeHours, serviceId]
    );
    
    res.json({ success: true, message: 'Cập nhật dịch vụ thành công' });
  } catch (error) {
    console.error('Lỗi khi cập nhật dịch vụ:', error);
    res.status(500).json({ error: error.message });
  }
});

// API xóa dịch vụ
app.delete('/api/services/:id', async (req, res) => {
  try {
    const serviceId = req.params.id;
    
    // Xóa dịch vụ từ database
    await pool.query('DELETE FROM Services WHERE ServiceID = ?', [serviceId]);
    
    res.json({ success: true, message: 'Xóa dịch vụ thành công' });
  } catch (error) {
    console.error('Lỗi khi xóa dịch vụ:', error);
    res.status(500).json({ error: error.message });
  }
});

// API tạo dịch vụ mới
app.post('/api/services', async (req, res) => {
  try {
    const { ServiceName, Description, Price, EstimatedTime, EstimatedTimeHours } = req.body;
    
    const [result] = await pool.query(
      'INSERT INTO Services (ServiceName, Description, Price, EstimatedTime, EstimatedTimeHours) VALUES (?, ?, ?, ?, ?)',
      [ServiceName, Description, Price, EstimatedTime, EstimatedTimeHours]
    );
    
    res.status(201).json({
      success: true,
      message: 'Thêm dịch vụ thành công',
      ServiceID: result.insertId
    });
  } catch (error) {
    console.error('Lỗi khi thêm dịch vụ:', error);
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/booking/appointments', authenticateToken, async (req, res) => {
    try {
        // Kiểm tra quyền admin
        if (req.user.role !== 1) {
            return res.status(403).json({
                success: false,
                message: 'Không có quyền truy cập'
            });
        }

        console.log("Nhận tham số lọc:", req.query);

        // Xử lý tham số lọc
        const { dateFrom, dateTo, status } = req.query;
        let queryConditions = [];
        let queryParams = [];

        if (dateFrom) {
            queryConditions.push('DATE(a.AppointmentDate) >= ?');
            queryParams.push(dateFrom);
        }

        if (dateTo) {
            queryConditions.push('DATE(a.AppointmentDate) <= ?');
            queryParams.push(dateTo);
        }

        if (status) {
            queryConditions.push('a.Status = ?');
            queryParams.push(status);
        }

        // Xây dựng câu truy vấn
        let query = `
            SELECT a.*, u.FullName, u.PhoneNumber, v.LicensePlate, v.Brand, v.Model,
                (SELECT GROUP_CONCAT(s.ServiceName SEPARATOR ', ') 
                FROM AppointmentServices ap 
                JOIN Services s ON ap.ServiceID = s.ServiceID 
                WHERE ap.AppointmentID = a.AppointmentID) AS Services
            FROM Appointments a
            LEFT JOIN Users u ON a.UserID = u.UserID
            LEFT JOIN Vehicles v ON a.VehicleID = v.VehicleID
        `;

        // Thêm điều kiện lọc nếu có
        if (queryConditions.length > 0) {
            query += ' WHERE ' + queryConditions.join(' AND ');
        }

        // Thêm sắp xếp
        query += ' ORDER BY a.AppointmentDate DESC';

        console.log("SQL Query:", query);
        console.log("Query Params:", queryParams);

        // Thực hiện query
        const [appointments] = await pool.query(query, queryParams);

        res.json({
            success: true,
            appointments
        });
    } catch (error) {
        console.error('Lỗi khi lấy danh sách lịch hẹn:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi server: ' + error.message
        });
    }
});

// API lấy chi tiết lịch hẹn
app.get('/api/booking/appointments/:id', authenticateToken, async (req, res) => {
    try {
        const appointmentId = req.params.id;

        // Lấy thông tin lịch hẹn từ database
        const [appointments] = await pool.query(`
            SELECT a.*, u.FullName, u.PhoneNumber, u.Email, v.LicensePlate, v.Brand, v.Model
            FROM Appointments a
            LEFT JOIN Users u ON a.UserID = u.UserID
            LEFT JOIN Vehicles v ON a.VehicleID = v.VehicleID
            WHERE a.AppointmentID = ?
        `, [appointmentId]);

        if (appointments.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy lịch hẹn'
            });
        }

        const appointment = appointments[0];

        // Kiểm tra quyền truy cập - chỉ admin hoặc chủ lịch hẹn mới được xem
        if (req.user.role !== 1 && req.user.userId !== appointment.UserID) {
            return res.status(403).json({
                success: false,
                message: 'Không có quyền truy cập lịch hẹn này'
            });
        }

        // Lấy thông tin dịch vụ của lịch hẹn
        const [services] = await pool.query(`
            SELECT as2.*, s.ServiceName, s.Price, s.EstimatedTime 
            FROM AppointmentServices as2
            JOIN Services s ON as2.ServiceID = s.ServiceID
            WHERE as2.AppointmentID = ?
        `, [appointmentId]);

        appointment.services = services;

        res.json({
            success: true,
            appointment
        });
    } catch (error) {
        console.error('Lỗi khi lấy chi tiết lịch hẹn:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi server: ' + error.message
        });
    }
});

// API cập nhật lịch hẹn
app.put('/api/booking/appointments/:id', authenticateToken, async (req, res) => {
    try {
        const appointmentId = req.params.id;
        const { status, notes, mechanicId, appointmentDate } = req.body;

        // Kiểm tra lịch hẹn có tồn tại không
        const [appointments] = await pool.query('SELECT * FROM Appointments WHERE AppointmentID = ?', [appointmentId]);
        
        if (appointments.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy lịch hẹn'
            });
        }

        const appointment = appointments[0];

        // Kiểm tra quyền - chỉ admin hoặc chủ lịch hẹn mới được cập nhật
        if (req.user.role !== 1 && req.user.userId !== appointment.UserID) {
            return res.status(403).json({
                success: false,
                message: 'Không có quyền cập nhật lịch hẹn này'
            });
        }

        // Cập nhật thông tin
        const updateFields = [];
        const updateParams = [];

        if (status) {
            updateFields.push('Status = ?');
            updateParams.push(status);
        }

        if (notes !== undefined) {
            updateFields.push('Notes = ?');
            updateParams.push(notes);
        }

        // Admin có thể cập nhật thêm
        if (req.user.role === 1) {
            if (mechanicId !== undefined) {
                updateFields.push('MechanicID = ?');
                updateParams.push(mechanicId || null);
            }

            if (appointmentDate) {
                updateFields.push('AppointmentDate = ?');
                updateParams.push(appointmentDate);
            }
        }

        // Thêm ID lịch hẹn vào danh sách tham số
        updateParams.push(appointmentId);

        // Thực hiện cập nhật
        if (updateFields.length > 0) {
            await pool.query(
                `UPDATE Appointments SET ${updateFields.join(', ')} WHERE AppointmentID = ?`,
                updateParams
            );
        }

        res.json({
            success: true,
            message: 'Cập nhật lịch hẹn thành công'
        });
    } catch (error) {
        console.error('Lỗi khi cập nhật lịch hẹn:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi server: ' + error.message
        });
    }
});

// API hủy lịch hẹn
app.post('/api/booking/appointments/:id/cancel', authenticateToken, async (req, res) => {
    try {
        const appointmentId = req.params.id;
        
        // Kiểm tra lịch hẹn có tồn tại không
        const [appointments] = await pool.query('SELECT * FROM Appointments WHERE AppointmentID = ?', [appointmentId]);
        
        if (appointments.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy lịch hẹn'
            });
        }

        const appointment = appointments[0];

        // Kiểm tra quyền - chỉ admin hoặc chủ lịch hẹn mới được hủy
        if (req.user.role !== 1 && req.user.userId !== appointment.UserID) {
            return res.status(403).json({
                success: false,
                message: 'Không có quyền hủy lịch hẹn này'
            });
        }

        // Kiểm tra trạng thái hiện tại
        if (appointment.Status === 'Completed') {
            return res.status(400).json({
                success: false,
                message: 'Không thể hủy lịch hẹn đã hoàn thành'
            });
        }

        // Cập nhật trạng thái
        await pool.query('UPDATE Appointments SET Status = ? WHERE AppointmentID = ?', ['Canceled', appointmentId]);

        res.json({
            success: true,
            message: 'Hủy lịch hẹn thành công'
        });
    } catch (error) {
        console.error('Lỗi khi hủy lịch hẹn:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi server: ' + error.message
        });
    }
});




// =================================================
// STATIC ROUTES - TRANG NGƯỜI DÙNG
// =================================================

// Phục vụ file tĩnh từ thư mục Web
app.use(express.static(path.join(__dirname, '../Web')));
app.use('/SuaXe', express.static(path.join(__dirname, '../Web')));

// Root route
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '../Web/index.html'));
});

// Route cho trang đăng nhập/đăng ký
app.get('/login.html', (req, res) => {
    res.sendFile(path.join(__dirname, '../Web/login.html'));
});

app.get('/register.html', (req, res) => {
    res.sendFile(path.join(__dirname, '../Web/register.html'));
});

// Route cho trang đặt lịch
app.get('/booking.html', (req, res) => {
    res.sendFile(path.join(__dirname, '../Web/booking.html'));
});

app.get('/dat-lich.html', (req, res) => {
    res.sendFile(path.join(__dirname, '../Web/booking.html'));
});

// Route cho trang lịch sử đặt lịch
app.get('/booking-history.html', (req, res) => {
    res.sendFile(path.join(__dirname, '../Web/booking-history.html'));
});

app.get('/lich-su-dat-lich.html', (req, res) => {
    res.sendFile(path.join(__dirname, '../Web/booking-history.html'));
});

// Route cho trang dịch vụ
app.get('/dichvu.html', (req, res) => {
    res.sendFile(path.join(__dirname, '../Web/dichvu.html'));
});

// Route cho trang tin tức
app.get('/tintuc.html', (req, res) => {
    res.sendFile(path.join(__dirname, '../Web/tintuc.html'));
});

// Route cho trang liên hệ
app.get('/lienhe.html', (req, res) => {
    res.sendFile(path.join(__dirname, '../Web/lienhe.html'));
});

// Route cho trang upload
app.get('/upload-frame.html', (req, res) => {
    res.sendFile(path.join(__dirname, '../Web/upload-frame.html'));
});

// =================================================
// ADMIN ROUTES - TRANG QUẢN TRỊ
// =================================================

// Route cho trang admin chính
app.get('/admin', (req, res) => {
    res.sendFile(path.join(__dirname, '../Web/admin.html'));
});

app.get('/admin.html', (req, res) => {
    res.sendFile(path.join(__dirname, '../Web/admin.html'));
});

// Route cho trang quản lý dịch vụ (admin)
app.get('/admin-services', (req, res) => {
    res.sendFile(path.join(__dirname, '../Web/admin-services.html'));
});

app.get('/admin-services.html', (req, res) => {
    res.sendFile(path.join(__dirname, '../Web/admin-services.html'));
});

app.get('/admin/services', (req, res) => {
    res.sendFile(path.join(__dirname, '../Web/admin-services.html'));
});

// Route cho trang quản lý đặt lịch (admin)
app.get('/admin-booking', (req, res) => {
    res.sendFile(path.join(__dirname, '../Web/admin-booking.html'));
});

app.get('/admin-booking.html', (req, res) => {
    res.sendFile(path.join(__dirname, '../Web/admin-booking.html'));
});

app.get('/admin/booking', (req, res) => {
    res.sendFile(path.join(__dirname, '../Web/admin-booking.html'));
});

// Route cho trang quản lý lịch làm việc (admin)
app.get('/admin-schedules', (req, res) => {
    res.sendFile(path.join(__dirname, '../Web/admin-schedules.html'));
});

app.get('/admin-schedules.html', (req, res) => {
    res.sendFile(path.join(__dirname, '../Web/admin-schedules.html'));
});

app.get('/admin/schedules', (req, res) => {
    res.sendFile(path.join(__dirname, '../Web/admin-schedules.html'));
});

// Route cho trang quản lý người dùng (admin)
app.get('/admin-users', (req, res) => {
    res.sendFile(path.join(__dirname, '../Web/admin-users.html'));
});

app.get('/admin-users.html', (req, res) => {
    res.sendFile(path.join(__dirname, '../Web/admin-users.html'));
});

app.get('/admin/users', (req, res) => {
    res.sendFile(path.join(__dirname, '../Web/admin-users.html'));
});

// =================================================
// SUAXE ROUTES - ROUTES VỚI PREFIX /SUAXE
// =================================================

// Route cho /SuaXe
app.get('/SuaXe', (req, res) => {
    res.sendFile(path.join(__dirname, '../Web/index.html'));
});

app.get('/SuaXe/index.html', (req, res) => {
    res.sendFile(path.join(__dirname, '../Web/index.html'));
});

// Route cho /SuaXe/login.html
app.get('/SuaXe/login.html', (req, res) => {
    res.sendFile(path.join(__dirname, '../Web/login.html'));
});

// Route cho /SuaXe/admin
app.get('/SuaXe/admin', (req, res) => {
    res.sendFile(path.join(__dirname, '../Web/admin.html'));
});

app.get('/SuaXe/admin.html', (req, res) => {
    res.sendFile(path.join(__dirname, '../Web/admin.html'));
});

// Route cho /SuaXe/admin/services
app.get('/SuaXe/admin/services', (req, res) => {
    res.sendFile(path.join(__dirname, '../Web/admin-services.html'));
});

app.get('/SuaXe/admin-services.html', (req, res) => {
    res.sendFile(path.join(__dirname, '../Web/admin-services.html'));
});

// Route cho /SuaXe/Web/admin
app.get('/SuaXe/Web/admin', (req, res) => {
    res.sendFile(path.join(__dirname, '../Web/admin.html'));
});

app.get('/SuaXe/Web/admin.html', (req, res) => {
    res.sendFile(path.join(__dirname, '../Web/admin.html'));
});

// Route cho /SuaXe/Web/admin/services
app.get('/SuaXe/Web/admin/services', (req, res) => {
    res.sendFile(path.join(__dirname, '../Web/admin-services.html'));
});

// =================================================
// ERROR HANDLING
// =================================================

// Middleware log cho bookingRoutes.js

// Xử lý lỗi 404
app.use((req, res) => {
    console.log(`404 Not Found: ${req.url}`);
    res.status(404).send('Trang không tồn tại');
});

// Xử lý lỗi chung
app.use((err, req, res, next) => {
    console.error('Server error:', err);
    res.status(500).send('Lỗi server: ' + (err.message || 'Unknown error'));
});

// Thêm vào cuối file server.js, trước các route cuối cùng
app.use((req, res, next) => {
    console.log(`${new Date().toISOString()} - ${req.method} ${req.url}`);
    next();
});
// =================================================
// SERVER START
// =================================================

// Khởi động server
app.listen(PORT, () => {
    console.log(`
    ===============================================
    ✅ Server đang chạy tại http://localhost:${PORT}
    
    📌 API endpoints:
    - API test: http://localhost:${PORT}/api/test
    - Dịch vụ: http://localhost:${PORT}/api/services
    - Xác thực: http://localhost:${PORT}/api/auth/login, /register
    - Đặt lịch: http://localhost:${PORT}/api/booking/...
    
    📄 Trang web:
    - Trang chủ: http://localhost:${PORT}
    - Đặt lịch: http://localhost:${PORT}/dat-lich.html
    - Lịch sử đặt lịch: http://localhost:${PORT}/lich-su-dat-lich.html
    - Admin: http://localhost:${PORT}/admin
    ===============================================
    `);
});

module.exports = app;
