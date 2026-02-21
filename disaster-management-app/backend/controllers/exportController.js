const Report = require('../models/Report');
const SosRequest = require('../models/SosRequest');
const PDFDocument = require('pdfkit');
const fastcsv = require('fast-csv');

// @route GET /api/export/csv
const exportCSV = async (req, res) => {
    try {
        const reports = await Report.find().populate('user', 'name');
        
        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', 'attachment; filename="disaster_reports.csv"');

        const csvStream = fastcsv.format({ headers: true });
        csvStream.pipe(res);

        reports.forEach(report => {
            csvStream.write({
                ID: report._id,
                User: report.user ? report.user.name : 'Unknown',
                Type: report.type,
                Description: report.description,
                Status: report.verification_status,
                Date: new Date(report.createdAt).toLocaleString()
            });
        });

        csvStream.end();

    } catch (error) {
        console.error('CSV Export Error:', error);
        res.status(500).json({ message: 'Error generating CSV' });
    }
};

// @route GET /api/export/pdf
const exportPDF = async (req, res) => {
    try {
        const sosRequests = await SosRequest.find().populate('user', 'name email').sort({ createdAt: -1 }).limit(50);
        
        const doc = new PDFDocument();
        
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', 'attachment; filename="sos_history.pdf"');
        
        doc.pipe(res);
        
        // Header
        doc.fontSize(20).text('Emergency Operations Center', { align: 'center' });
        doc.moveDown();
        doc.fontSize(16).text('Recent SOS History Report', { align: 'center' });
        doc.moveDown(2);
        
        // Content
        sosRequests.forEach((sos, index) => {
            doc.fontSize(12).text(`${index + 1}. User: ${sos.user ? sos.user.name : 'Unknown'}`);
            doc.text(`Status: ${sos.status}`);
            doc.text(`Location: [${sos.latitude}, ${sos.longitude}]`);
            doc.text(`Date: ${new Date(sos.createdAt).toLocaleString()}`);
            doc.moveDown();
        });
        
        doc.end();

    } catch (error) {
        console.error('PDF Export Error:', error);
        res.status(500).json({ message: 'Error generating PDF' });
    }
};

module.exports = { exportCSV, exportPDF };
