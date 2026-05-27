import React, { useState, useEffect } from 'react';

// The URL of our Express backend API
const API_URL = 'http://localhost:5000/api/documents';

function App() {
  // 1. STATE DEFINITIONS
  
  // List of all documents fetched from the database
  const [documents, setDocuments] = useState([]);
  
  // Loading state to show a loader during network requests
  const [isLoading, setIsLoading] = useState(false);
  
  // User feedback alerts (success/error messages)
  const [alert, setAlert] = useState({ message: '', type: '' });
  
  // Form input fields state
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState('Work'); // Default category
  const [tagInput, setTagInput] = useState(''); // Comma-separated tags string typed by the user
  
  // Edit mode tracking: holds the document ID if editing, or null if creating a new document
  const [editingId, setEditingId] = useState(null);
  
  // Search & Filter controls state
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState(''); // Empty string means "All Categories"

  // 2. FETCH DOCUMENTS FROM MONGOOSE BACKEND
  const fetchDocuments = async () => {
    setIsLoading(true);
    try {
      // Build the request URL with query parameters for search and filtering
      let url = `${API_URL}?`;
      if (filterCategory) {
        url += `category=${filterCategory}&`;
      }
      if (searchQuery) {
        url += `search=${encodeURIComponent(searchQuery)}&`;
      }

      const response = await fetch(url);
      if (!response.ok) {
        let errMsg = 'Could not fetch documents from backend.';
        try {
          const errData = await response.json();
          if (errData && errData.error) {
            errMsg = errData.error;
          } else if (errData && errData.message) {
            errMsg = errData.message;
          }
        } catch (e) {}
        throw new Error(errMsg);
      }
      const data = await response.json();
      setDocuments(data);
    } catch (err) {
      showAlert(err.message, 'danger');
    } finally {
      setIsLoading(false);
    }
  };

  // Re-run search/fetch whenever category filter or search input changes
  useEffect(() => {
    // We add a tiny delay (debounce) for search query so it doesn't query on every keystroke
    const delayDebounceFn = setTimeout(() => {
      fetchDocuments();
    }, 300);

    return () => clearTimeout(delayDebounceFn);
  }, [filterCategory, searchQuery]);

  // 3. HELPER FUNCTIONS

  // Display alert messages that auto-dismiss after 5 seconds
  const showAlert = (message, type = 'success') => {
    setAlert({ message, type });
    setTimeout(() => {
      setAlert({ message: '', type: '' });
    }, 5000);
  };

  // Reset form inputs back to blank/default values
  const resetForm = () => {
    setTitle('');
    setContent('');
    setCategory('Work');
    setTagInput('');
    setEditingId(null);
  };

  // 4. INSERT (CREATE) & UPDATE OPERATIONS
  const handleSubmit = async (e) => {
    e.preventDefault();

    // Basic frontend validations
    if (!title.trim() || !content.trim()) {
      showAlert('Please enter a title and content.', 'danger');
      return;
    }

    // Process comma-separated tags into an array of trimmed strings
    const tagsArray = tagInput
      .split(',')
      .map(tag => tag.trim())
      .filter(tag => tag.length > 0);

    // Prepare payload data
    const documentData = {
      title: title.trim(),
      content: content.trim(),
      category,
      tags: tagsArray
    };

    try {
      let response;
      if (editingId) {
        // --- UPDATE MODE (PUT request) ---
        response = await fetch(`${API_URL}/${editingId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(documentData)
        });
      } else {
        // --- INSERT MODE (POST request) ---
        response = await fetch(API_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(documentData)
        });
      }

      const result = await response.json();

      if (!response.ok) {
        // Extract validation errors if backend rejected it
        throw new Error(result.message || 'Something went wrong processing document');
      }

      showAlert(
        editingId ? 'Document updated successfully!' : 'Document created successfully!',
        'success'
      );

      resetForm();
      fetchDocuments(); // Refresh the list from the database
    } catch (err) {
      showAlert(err.message, 'danger');
    }
  };

  // Populate the form with document details to prepare for EDITING
  const handleEditClick = (doc) => {
    setEditingId(doc._id);
    setTitle(doc.title);
    setContent(doc.content);
    setCategory(doc.category);
    setTagInput(doc.tags ? doc.tags.join(', ') : '');
    
    // Smooth scroll up to the form for easy editing
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // 5. DELETE OPERATION
  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this document?')) {
      return;
    }

    try {
      const response = await fetch(`${API_URL}/${id}`, {
        method: 'DELETE'
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || 'Could not delete the document');
      }

      showAlert('Document deleted successfully!', 'success');
      fetchDocuments(); // Refresh the list from the database
    } catch (err) {
      showAlert(err.message, 'danger');
    }
  };

  // 6. RENDER THE INTERFACE
  return (
    <div className="app-container">
      {/* Header section */}
      <header className="header">
        <h1>ZenDocs</h1>
        <p>MERN CRUD Document Management System (Learning Version)</p>
      </header>

      {/* Dynamic Feedback Alert Area */}
      {alert.message && (
        <div className={`alert-banner alert-${alert.type}`}>
          <span>{alert.message}</span>
          <button 
            style={{ background: 'transparent', border: 'none', cursor: 'pointer', fontWeight: 'bold' }} 
            onClick={() => setAlert({ message: '', type: '' })}
          >
            ✕
          </button>
        </div>
      )}

      {/* Main split dashboard view */}
      <main className="main-content">
        
        {/* Left Side: Create / Edit Form Card */}
        <section>
          <div className="card">
            <h2 className="card-title">
              {editingId ? '✏️ Edit Document' : '➕ Create Document'}
            </h2>
            
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label htmlFor="doc-title">Document Title</label>
                <input
                  id="doc-title"
                  type="text"
                  className="form-control"
                  placeholder="e.g. Weekly Meeting Notes"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label htmlFor="doc-category">Category</label>
                <select
                  id="doc-category"
                  className="form-control"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                >
                  <option value="Work">Work</option>
                  <option value="Personal">Personal</option>
                  <option value="Ideas">Ideas</option>
                  <option value="Drafts">Drafts</option>
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="doc-tags">Tags (comma-separated)</label>
                <input
                  id="doc-tags"
                  type="text"
                  className="form-control"
                  placeholder="e.g. sprint-2, retro, database"
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                />
                <p className="tags-helper">Separated tags by commas (e.g. tag1, tag2)</p>
              </div>

              <div className="form-group">
                <label htmlFor="doc-content">Content</label>
                <textarea
                  id="doc-content"
                  className="form-control"
                  placeholder="Type your notes or document text here..."
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                />
              </div>

              <div className="button-group">
                <button type="submit" className="btn btn-primary">
                  {editingId ? 'Save Changes' : 'Insert Document'}
                </button>
                
                {editingId && (
                  <button 
                    type="button" 
                    className="btn btn-secondary" 
                    onClick={resetForm}
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>
          </div>
        </section>

        {/* Right Side: Document Controls Panel & Documents List */}
        <section>
          {/* Controls Panel: Search inputs and Category filter */}
          <div className="controls-panel">
            <div className="filter-group">
              <label htmlFor="search-box" style={{ fontWeight: 'bold', color: '#475569' }}>Search:</label>
              <input
                id="search-box"
                type="text"
                placeholder="Search title or content..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            <div className="filter-group">
              <label htmlFor="filter-select" style={{ fontWeight: 'bold', color: '#475569' }}>Filter:</label>
              <select
                id="filter-select"
                value={filterCategory}
                onChange={(e) => setFilterCategory(e.target.value)}
              >
                <option value="">All Categories</option>
                <option value="Work">Work</option>
                <option value="Personal">Personal</option>
                <option value="Ideas">Ideas</option>
                <option value="Drafts">Drafts</option>
              </select>
            </div>
          </div>

          {/* Loading Indicator */}
          {isLoading ? (
            <div className="empty-state">Loading documents...</div>
          ) : (
            <>
              {/* Document List Grid */}
              {documents.length === 0 ? (
                <div className="card empty-state">
                  <h3>No Documents Found</h3>
                  <p>Create a document on the left panel to populate your database!</p>
                </div>
              ) : (
                <div className="documents-grid">
                  {documents.map((doc) => (
                    <article 
                      key={doc._id} 
                      className={`card doc-card category-${doc.category.toLowerCase()}`}
                    >
                      <div className="doc-header">
                        <h3 className="doc-title">{doc.title}</h3>
                        <span className={`badge badge-${doc.category.toLowerCase()}`}>
                          {doc.category}
                        </span>
                      </div>
                      
                      <p className="doc-content">{doc.content}</p>
                      
                      <div className="doc-footer">
                        {/* Render Tag List if any tags exist */}
                        {doc.tags && doc.tags.length > 0 && (
                          <div className="tags-list">
                            {doc.tags.map((tag, idx) => (
                              <span key={idx} className="tag">
                                #{tag}
                              </span>
                            ))}
                          </div>
                        )}

                        <div className="doc-actions">
                          {/* Date and Time formatting */}
                          <span className="doc-date">
                            Created: {new Date(doc.createdAt).toLocaleDateString()}
                          </span>
                          
                          <div className="action-buttons">
                            <button
                              className="btn btn-secondary btn-sm"
                              onClick={() => handleEditClick(doc)}
                            >
                              Edit
                            </button>
                            <button
                              className="btn btn-danger btn-sm"
                              onClick={() => handleDelete(doc._id)}
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </>
          )}
        </section>

      </main>
    </div>
  );
}

export default App;
