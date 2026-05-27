import mongoose from 'mongoose';

const documentSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Please provide a document title'],
      trim: true,
      maxlength: [100, 'Title cannot be more than 100 characters'],
    },
    content: {
      type: String,
      required: [true, 'Please provide document content'],
      trim: true,
    },
    category: {
      type: String,
      required: [true, 'Please select a category'],
      enum: {
        values: ['Work', 'Personal', 'Ideas', 'Drafts'],
        message: '{VALUE} is not a valid category. Choose Work, Personal, Ideas, or Drafts.',
      },
    },
    tags: {
      type: [String],
      default: [],
    },
  },
  {
    timestamps: true, // Automatically handles createdAt and updatedAt fields
  }
);

// Create the model based on the schema
const Document = mongoose.model('Document', documentSchema);

export default Document;
