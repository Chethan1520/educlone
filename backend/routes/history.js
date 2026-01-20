const express = require('express');
const authMiddleware = require('../middleware/auth');
const { generatePDF } = require('../services/pdfService');
const User = require('../models/User');

const router = express.Router();

router.get('/', authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('history');
    
    // Ensure all history items have _id
    let hasChanges = false;
    const history = user.history.map(item => {
      if (!item._id) {
        hasChanges = true;
        return {
          ...item.toObject(),
          _id: new require('mongoose').Types.ObjectId()
        };
      }
      return item;
    });
    
    if (hasChanges) {
      user.history = history;
      await user.save();
    }
    
    const sortedHistory = user.history.sort((a, b) => new Date(b.date) - new Date(a.date));
    
    res.json(sortedHistory);
  } catch (error) {
    console.error('History fetch error:', error);
    res.status(500).json({ message: 'Failed to fetch history' });
  }
});

router.post('/download-pdf', authMiddleware, async (req, res) => {
  try {
    const { type, data } = req.body;

    const pdfArrayBuffer = await generatePDF(type, data);
    const pdfNodeBuffer = Buffer.from(pdfArrayBuffer);

    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${type}-export.pdf"`,
      'Content-Length': pdfNodeBuffer.length
    });

    res.send(pdfNodeBuffer);
  } catch (error) {
    console.error('PDF generation error:', error);
    res.status(500).json({ message: 'Failed to generate PDF' });
  }
});


// DELETE /api/history/:id - delete a single history item by id
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      console.log('User not found for delete operation:', req.user._id);
      return res.status(404).json({ message: 'User not found' });
    }

    const itemId = req.params.id;
    console.log('Attempting to delete history item:', itemId);
    console.log('User has', user.history.length, 'history items');
    
    const initialLength = user.history.length;
    user.history = user.history.filter(item => {
      const matches = item._id.toString() === itemId;
      if (matches) {
        console.log('Found matching history item to delete:', item._id);
      }
      return !matches;
    });
    
    if (user.history.length === initialLength) {
      console.log('No history item found with ID:', itemId);
      return res.status(404).json({ message: 'History item not found' });
    }
    
    await user.save();
    console.log('Successfully deleted history item:', itemId);
    res.json({ success: true, message: 'History item deleted successfully' });
  } catch (error) {
    console.error('Delete history error:', error);
    res.status(500).json({ message: 'Failed to delete history item', error: error.message });
  }
});

module.exports = router;