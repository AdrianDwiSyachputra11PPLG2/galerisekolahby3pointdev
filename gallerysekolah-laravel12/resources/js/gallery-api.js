const API_URL = 'https://your-api.com/api/gallery';

// GET - Fetch all items
async function fetchGalleryItems() {
    const response = await fetch(`${API_URL}`);
    return await response.json();
}

// POST - Create new item
async function createItem(formData) {
    const response = await fetch(`${API_URL}`, {
        method: 'POST',
        body: formData // FormData untuk file upload
    });
    return await response.json();
}

// PUT - Update item
async function updateItem(id, formData) {
    const response = await fetch(`${API_URL}/${id}`, {
        method: 'PUT',
        body: formData
    });
    return await response.json();
}

// DELETE - Delete item
async function deleteItem(id) {
    const response = await fetch(`${API_URL}/${id}`, {
        method: 'DELETE'
    });
    return await response.json();
}
