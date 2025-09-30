const mysql = require('mysql2/promise');  // Sử dụng mysql2 thay vì mssql

const config = {
    host: 'localhost',
    user: 'root',      // Thay bằng tên người dùng MySQL của bạn
    password: 'Thinhnguyen1@', // Thay bằng mật khẩu MySQL của bạn
    database: 'websuaxe', // Tên database của MySQL
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
};

// Tạo một pool connection
const pool = mysql.createPool(config);

// Kiểm tra kết nối
async function connectDB() {
    try {
        const connection = await pool.getConnection();
        console.log("✅ Kết nối MySQL thành công!");
        connection.release();
        return pool;
    } catch (err) {
        console.error("❌ Lỗi kết nối MySQL:", err);
        throw err;
    }
}

// Thêm hàm xử lý lỗi kết nối
async function executeQuery(query, params = []) {
    try {
        const [rows] = await pool.query(query, params);
        return rows;
    } catch (error) {
        console.error("Lỗi thực thi truy vấn:", error);
        console.error("Query:", query);
        console.error("Params:", params);
        throw error;
    }
}

module.exports = { mysql, connectDB, pool, executeQuery };