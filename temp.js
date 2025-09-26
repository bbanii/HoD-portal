async function openFolder(folderId, folderName) {
    currentFolder = { id: folderId, name: folderName };
    updateBreadcrumb();
    
    // Show loading state
    const myDocumentsContainer = document.getElementById('my-documents');
    if (myDocumentsContainer) {
        const loadingDiv = createLoadingState();
        myDocumentsContainer.innerHTML = '';
        myDocumentsContainer.appendChild(loadingDiv);
    }
    
    try {
        const response = await fetchFolderDocuments(folderId);
        displayFolderContents(folderId, response);
    } catch (error) {
        console.error('Error loading folder contents:', error);
        if (myDocumentsContainer) {
            myDocumentsContainer.innerHTML = `
                <div class="error-state">
                    <i class="fas fa-exclamation-triangle"></i>
                    <p>Failed to load folder contents. Please try again.</p>
                    <button class="action-btn primary" onclick="goToRoot()">Back to Folders</button>
                </div>
            `;
        }
    }
}

function displayFolderContents(folderId, response) {
    const myDocumentsContainer = document.getElementById('my-documents');
    if (!myDocumentsContainer) return;

    const { folder, documents } = response;
    const totalDocs = response.total || documents.length || 0;

    if (!documents || documents.length === 0) {
        myDocumentsContainer.innerHTML = `
            <div class="folder-empty-state">
                <div class="empty-icon">
                    <i class="fas fa-file-alt"></i>
                </div>
                <h3>No Documents in This Folder</h3>
                <p>This folder is empty.</p>
                <div class="empty-actions">
                    <button class="action-btn secondary" onclick="goToRoot()">
                        <i class="fas fa-arrow-left"></i> Back to Folders
                    </button>
                    <button class="action-btn primary" onclick="uploadToFolder('${folderId}')">
                        <i class="fas fa-upload"></i> Upload Documents
                    </button>
                </div>
            </div>
        `;
        return;
    }

    myDocumentsContainer.innerHTML = `
        <div class="folder-header">
            <div class="folder-info">
                <h3><i class="fas fa-folder-open"></i> ${folder.name}</h3>
                <div class="folder-meta">
                    <span class="folder-status ${folder.status?.toLowerCase()}">
                        <i class="fas fa-circle"></i> ${folder.status || 'Active'}
                    </span>
                    <span class="folder-date">
                        <i class="fas fa-calendar"></i> Created ${new Date(folder.createdAt).toLocaleDateString()}
                    </span>
                    <span class="folder-owner">
                        <i class="fas fa-user"></i> ${folder.owner_id?.name || 'Unknown'}
                    </span>
                </div>
            </div>
            <div class="folder-actions">
                <button class="action-btn secondary" onclick="goToRoot()">
                    <i class="fas fa-arrow-left"></i> Back to Folders
                </button>
                <button class="action-btn primary" onclick="uploadToFolder('${folderId}')">
                    <i class="fas fa-upload"></i> Upload Documents
                </button>
            </div>
        </div>
        <div class="folder-content">
            <div class="folder-stats">
                <span class="document-count">
                    <i class="fas fa-file"></i> ${totalDocs} document${totalDocs !== 1 ? 's' : ''}
                </span>
                ${response.totalPages > 1 ? `<span class="page-info">Page ${response.currentPage} of ${response.totalPages}</span>` : ''}
            </div>
            <div class="documents-grid">
                ${documents.map(doc => createSimplifiedDocumentCard(doc)).join('')}
            </div>
            ${response.totalPages > 1 ? createPaginationControls(response.currentPage, response.totalPages, folderId) : ''}
        </div>
    `;
}

function createSimplifiedDocumentCard(doc) {
    // Extract document details from the nested structure
    const documentInfo = doc.document_id;
    if (!documentInfo) return '';

    const fileInfo = documentInfo.fileInfo || {};
    const fileExtension = fileInfo.originalName?.split('.').pop()?.toLowerCase() || 'file';
    const iconClass = getFileIcon(fileExtension);
    const uploadDate = new Date(documentInfo.created_at).toLocaleDateString();
    const fileSize = formatFileSize(fileInfo.size);
    const ownerInfo = documentInfo.owner_id || {};
    
    return `
        <div class="document-item">
            <div class="document-icon">
                <i class="${iconClass}"></i>
            </div>
            <div class="document-info">
                <h4 class="document-title">${documentInfo.title || 'Untitled'}</h4>
                <p class="document-meta">
                    <span title="Original filename"><i class="fas fa-file"></i> ${fileInfo.originalName || 'Unknown file'}</span>
                    <span title="File size"><i class="fas fa-hdd"></i> ${fileSize}</span>
                    <span title="Upload date"><i class="fas fa-clock"></i> ${uploadDate}</span>
                </p>
                <p class="document-owner">
                    <i class="fas fa-user"></i> ${ownerInfo.name || 'Unknown'}
                    ${ownerInfo.role ? `<span class="owner-role">(${ownerInfo.role})</span>` : ''}
                </p>
                <p class="document-status ${documentInfo.status?.toLowerCase()}">
                    <i class="fas fa-circle"></i> ${documentInfo.status || 'Unknown'}
                </p>
            </div>
            <div class="document-actions">
                <button class="item-action" onclick="downloadDocument('${documentInfo._id}')" title="Download">
                    <i class="fas fa-download"></i>
                </button>
                <button class="item-action" onclick="shareDocument('${documentInfo._id}')" title="Share">
                    <i class="fas fa-share"></i>
                </button>
                <button class="item-action delete-btn" onclick="deleteDocument('${documentInfo._id}')" title="Delete">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        </div>
    `;
}

// Helper function to create pagination controls
function createPaginationControls(currentPage, totalPages, folderId) {
    return `
        <div class="pagination-controls">
            <button class="pagination-btn" 
                    onclick="loadFolderPage('${folderId}', 1)" 
                    ${currentPage === 1 ? 'disabled' : ''}>
                <i class="fas fa-angle-double-left"></i> First
            </button>
            <button class="pagination-btn" 
                    onclick="loadFolderPage('${folderId}', ${currentPage - 1})" 
                    ${currentPage === 1 ? 'disabled' : ''}>
                <i class="fas fa-angle-left"></i> Previous
            </button>
            <span class="page-numbers">
                ${generatePageNumbers(currentPage, totalPages, folderId)}
            </span>
            <button class="pagination-btn" 
                    onclick="loadFolderPage('${folderId}', ${currentPage + 1})" 
                    ${currentPage === totalPages ? 'disabled' : ''}>
                Next <i class="fas fa-angle-right"></i>
            </button>
            <button class="pagination-btn" 
                    onclick="loadFolderPage('${folderId}', ${totalPages})" 
                    ${currentPage === totalPages ? 'disabled' : ''}>
                Last <i class="fas fa-angle-double-right"></i>
            </button>
        </div>
    `;
}

// Helper function to generate page numbers
function generatePageNumbers(currentPage, totalPages, folderId) {
    let pages = '';
    const maxVisiblePages = 5;
    let startPage = Math.max(1, currentPage - Math.floor(maxVisiblePages / 2));
    let endPage = Math.min(totalPages, startPage + maxVisiblePages - 1);
    
    if (endPage - startPage + 1 < maxVisiblePages) {
        startPage = Math.max(1, endPage - maxVisiblePages + 1);
    }
    
    for (let i = startPage; i <= endPage; i++) {
        pages += `
            <button class="page-number ${i === currentPage ? 'active' : ''}" 
                    onclick="loadFolderPage('${folderId}', ${i})">
                ${i}
            </button>
        `;
    }
    
    return pages;
}

// Function to load a specific page of folder contents
async function loadFolderPage(folderId, page) {
    const myDocumentsContainer = document.getElementById('my-documents');
    if (!myDocumentsContainer) return;

    const loadingDiv = createLoadingState();
    myDocumentsContainer.appendChild(loadingDiv);
    
    try {
        const response = await fetchFolderDocuments(folderId, page);
        displayFolderContents(folderId, response);
    } catch (error) {
        console.error('Error loading folder page:', error);
        showAlert('Failed to load documents. Please try again.', 'error');
    } finally {
        loadingDiv.remove();
    }
}