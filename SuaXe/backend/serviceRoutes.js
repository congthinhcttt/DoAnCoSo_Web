const express = require('express');
const router = express.Router();
const Service = require('./models/Service');

// API: Lấy tất cả dịch vụ
router.get('/', async (req, res) => {
    try {
        const services = await Service.getAllServices();
        res.json(services);
    } catch (err) {
        res.status(500).send(err.message);
    }
});

// API: Lấy dịch vụ theo ID
router.get('/:id', async (req, res) => {
    try {
        const service = await Service.getServiceById(req.params.id);
        if (!service) return res.status(404).json({ message: 'Không tìm thấy dịch vụ' });
        res.json(service);
    } catch (err) {
        res.status(500).send(err.message);
    }
});

module.exports = router;
