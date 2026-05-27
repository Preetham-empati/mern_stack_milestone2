import express from 'express';
import mongoose from 'mongoose';
import Document from '../models/Document.js';

const router = express.Router();

// Middleware to check database connection status before handling CRUD
router.use((req, res, next) => {
  if (mongoose.connection.readyState !== 1) {
    return res.status(503).json({
      message: 'Database is currently offline',
      error: 'The Express server is running, but MongoDB connection is down. Please start MongoDB locally or configure a correct connection string in backend/.env'
    });
  }
  next();
});

// @desc    Get all documents (with optional search and category filters)
// @route   GET /api/documents
// @access  Public
router.get('/', async (req, res) => {
  try {
    const { category, search } = req.query;
    let query = {};

    // 1. Filter by category if provided
    if (category) {
      query.category = category;
    }

    // 2. Search by title or content (case-insensitive regex) if search query is provided
    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { content: { $regex: search, $options: 'i' } }
      ];
    }

    // Fetch documents matching the query, sorted by creation date (newest first)
    const documents = await Document.find(query).sort({ createdAt: -1 });
    res.json(documents);
  } catch (error) {
    res.status(500).json({ message: 'Server Error fetching documents', error: error.message });
  }
});

// @desc    Get a single document by ID
// @route   GET /api/documents/:id
// @access  Public
router.get('/:id', async (req, res) => {
  try {
    const document = await Document.findById(req.params.id);
    if (!document) {
      return res.status(404).json({ message: 'Document not found' });
    }
    res.json(document);
  } catch (error) {
    if (error.kind === 'ObjectId') {
      return res.status(404).json({ message: 'Document not found (Invalid ID format)' });
    }
    res.status(500).json({ message: 'Server Error fetching document', error: error.message });
  }
});

// @desc    Create a new document (Insert)
// @route   POST /api/documents
// @access  Public
router.post('/', async (req, res) => {
  try {
    const { title, content, category, tags } = req.body;

    // Validate request inputs (Mongoose schema also does this, but manual checks keep API clean)
    if (!title || !content || !category) {
      return res.status(400).json({ message: 'Please include title, content, and category' });
    }

    // Insert new document using Mongoose
    const newDocument = await Document.create({
      title,
      content,
      category,
      tags: Array.isArray(tags) ? tags : []
    });

    res.status(201).json(newDocument);
  } catch (error) {
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(val => val.message);
      return res.status(400).json({ message: 'Validation Error', errors: messages });
    }
    res.status(500).json({ message: 'Server Error inserting document', error: error.message });
  }
});

// @desc    Update a document by ID
// @route   PUT /api/documents/:id
// @access  Public
router.put('/:id', async (req, res) => {
  try {
    const { title, content, category, tags } = req.body;

    // Find the document to check existence
    let document = await Document.findById(req.params.id);
    if (!document) {
      return res.status(404).json({ message: 'Document not found' });
    }

    // Update fields using Mongoose (runValidators ensures validations are enforced on update)
    const updatedDocument = await Document.findByIdAndUpdate(
      req.params.id,
      { title, content, category, tags },
      { new: true, runValidators: true }
    );

    res.json(updatedDocument);
  } catch (error) {
    if (error.kind === 'ObjectId') {
      return res.status(404).json({ message: 'Document not found (Invalid ID format)' });
    }
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(val => val.message);
      return res.status(400).json({ message: 'Validation Error', errors: messages });
    }
    res.status(500).json({ message: 'Server Error updating document', error: error.message });
  }
});

// @desc    Delete a document by ID
// @route   DELETE /api/documents/:id
// @access  Public
router.delete('/:id', async (req, res) => {
  try {
    const document = await Document.findById(req.params.id);
    if (!document) {
      return res.status(404).json({ message: 'Document not found' });
    }

    // Delete using Mongoose
    await document.deleteOne();
    res.json({ message: 'Document removed successfully', id: req.params.id });
  } catch (error) {
    if (error.kind === 'ObjectId') {
      return res.status(404).json({ message: 'Document not found (Invalid ID format)' });
    }
    res.status(500).json({ message: 'Server Error deleting document', error: error.message });
  }
});

export default router;
