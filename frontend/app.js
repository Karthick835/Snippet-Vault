const API_URL = '/api';

const snippetGrid = document.getElementById('snippetGrid');
const tagCloud = document.getElementById('tagCloud');
const searchInput = document.getElementById('searchInput');
const modal = document.getElementById('modal');
const addBtn = document.getElementById('addBtn');
const closeModal = document.getElementById('closeModal');
const snippetForm = document.getElementById('snippetForm');
const activeFilterText = document.getElementById('activeFilter');
const clearFilterBtn = document.getElementById('clearFilter');

let currentTag = '';
let searchTimeout;

// View Modal Elements
const viewModal = document.getElementById('viewModal');
const viewTitle = document.getElementById('viewTitle');
const viewLang = document.getElementById('viewLang');
const viewCode = document.getElementById('viewCode');
const viewTags = document.getElementById('viewTags');
const closeViewModal = document.getElementById('closeViewModal');
const copyBtn = document.getElementById('copyBtn');
const editBtn = document.getElementById('editBtn');

// Create/Edit Modal Elements
const modalTitle = document.getElementById('modalTitle');
const snippetIdInput = document.getElementById('snippetId');
const saveBtn = snippetForm.querySelector('button[type="submit"]');

document.addEventListener('DOMContentLoaded', () => {
    fetchSnippets();
    fetchTags();
});

async function fetchSnippets(search = '', tag = '') {
    try {
        let url = `${API_URL}/snippets?`;
        if (search) url += `search=${encodeURIComponent(search)}&`;
        if (tag) url += `tag=${encodeURIComponent(tag)}`;

        const res = await fetch(url);
        const snippets = await res.json();
        renderSnippets(snippets);
    } catch (err) {
        console.error('Error fetching snippets:', err);
    }
}

async function fetchTags() {
    try {
        const res = await fetch(`${API_URL}/tags`);
        const tags = await res.json();
        renderTags(tags);
    } catch (err) {
        console.error('Error fetching tags:', err);
    }
}

function renderSnippets(snippets) {
    snippetGrid.innerHTML = '';
    if (snippets.length === 0) {
        snippetGrid.innerHTML = '<div class="no-results">No snippets found. Start by creating one!</div>';
        return;
    }

    snippets.forEach(snippet => {
        const card = document.createElement('div');
        card.className = 'snippet-card';
        card.innerHTML = `
            <div class="snippet-header">
                <h2>${snippet.title}</h2>
                <span class="lang-badge">${snippet.programmingLanguage}</span>
            </div>
            <div class="code-preview">
                <pre><code>${escapeHtml(snippet.code)}</code></pre>
            </div>
            <div class="card-footer">
                <div class="card-tags">
                    ${snippet.tags.map(t => `<span class="mini-tag">#${t}</span>`).join('')}
                </div>
            </div>
        `;
        
        // Simple card click for viewing
        card.addEventListener('click', () => viewSnippet(snippet));

        snippetGrid.appendChild(card);
    });
}

function viewSnippet(snippet) {
    viewTitle.textContent = snippet.title;
    viewLang.textContent = snippet.programmingLanguage;
    viewCode.textContent = snippet.code;
    viewTags.innerHTML = snippet.tags.map(t => `<span class="tag-badge">#${t}</span>`).join('');
    
    copyBtn.onclick = () => {
        navigator.clipboard.writeText(snippet.code).then(() => {
            alert('Code copied to clipboard! 📋');
        });
    };

    editBtn.onclick = () => {
        viewModal.style.display = 'none';
        openEditModal(snippet);
    };
    
    viewModal.style.display = 'block';
}

function openEditModal(snippet) {
    modalTitle.textContent = 'Edit Snippet';
    saveBtn.textContent = 'Save Changes';
    snippetIdInput.value = snippet._id;
    
    document.getElementById('title').value = snippet.title;
    document.getElementById('language').value = snippet.programmingLanguage;
    document.getElementById('code').value = snippet.code;
    document.getElementById('tags').value = snippet.tags.join(', ');
    
    modal.style.display = 'block';
}

function renderTags(tags) {
    tagCloud.innerHTML = '';
    tags.forEach(tag => {
        const badge = document.createElement('span');
        badge.className = `tag-badge ${currentTag === tag._id ? 'active' : ''}`;
        badge.textContent = `${tag._id} (${tag.count})`;
        badge.onclick = () => filterByTag(tag._id);
        tagCloud.appendChild(badge);
    });
}

function validateLanguage(code, lang) {
    if (lang === 'other') return true;
    
    const codeLower = code.toLowerCase();
    const languages = {
        javascript: {
            strong: ['const ', 'let ', 'var ', 'function', '=>', 'console.', 'async ', 'await ', 'window.', 'document.'],
            weak: ['{', '}', ';', '(', ')', '[', ']', '.', '=']
        },
        python: {
            strong: ['def ', 'import ', 'from ', 'print(', 'elif ', 'if __name__', 'True', 'False', 'None'],
            weak: [':', '#', '    ', '\t']
        },
        html: {
            strong: ['<html', '</div>', '</a>', ' href=', '</p>', '</li>', '<body>', 'onclick=', '<div', '<section'],
            weak: ['<', '>', '/', '=']
        },
        css: {
            strong: ['margin:', 'padding:', 'color:', 'display:', 'background:', 'border:', '@media', 'font-family:', 'width:'],
            weak: ['{', '}', ':', ';', '.', '#']
        },
        sql: {
            strong: ['select ', 'from ', 'where ', 'insert into', 'update ', 'delete ', 'create table', 'join ', 'group by', 'order by'],
            weak: ['*', ';', '=', '(', ')']
        },
        bash: {
            strong: ['#!', 'echo ', 'sudo ', 'grep ', 'mkdir ', 'chmod ', 'export ', 'if [', 'then', 'else', 'fi'],
            weak: ['$', '|', '>', '&&']
        }
    };

    const getScores = (codeText) => {
        const results = {};
        for (const l in languages) {
            const config = languages[l];
            let strongScore = 0;
            let weakScore = 0;
            config.strong.forEach(kw => { if (codeText.includes(kw) || codeText.toLowerCase().includes(kw)) strongScore += 1; });
            config.weak.forEach(kw => { if (codeText.includes(kw) || codeText.toLowerCase().includes(kw)) weakScore += 1; });
            results[l] = { strong: strongScore, total: (strongScore * 5) + weakScore };
        }
        return results;
    };

    const allScores = getScores(code);
    const selected = allScores[lang];
    
    // Find highest score among others
    let bestOther = { name: '', score: 0 };
    for (const l in allScores) {
        if (l === lang) continue;
        if (allScores[l].total > bestOther.score) {
            bestOther.score = allScores[l].total;
            bestOther.name = l;
        }
    }

    // STRICT RULES:
    // 1. If another language has a significantly higher score
    if (bestOther.score > selected.total + 5 && selected.strong < 2) return false;
    
    // 2. If selected language has ZERO strong matches but another has strong matches
    if (selected.strong === 0 && bestOther.score > 2) return false;

    // 3. Minimum confidence requirement
    if (selected.total < 5 && selected.strong === 0) return false;

    // 4. Absolute mismatch check (e.g. Python def in JS)
    const codeSnippet = code.trim();
    if (lang === 'javascript' && (codeSnippet.startsWith('def ') || codeSnippet.includes('\ndef '))) return false;
    if (lang === 'python' && (codeSnippet.includes('const ') || codeSnippet.includes('let ') || codeSnippet.includes('function '))) return false;

    return true;
}

async function createSnippet(e) {
    e.preventDefault();
    const title = document.getElementById('title').value;
    const language = document.getElementById('language').value;
    const code = document.getElementById('code').value;
    const tagsInput = document.getElementById('tags').value;

    // Language Validation
    if (!validateLanguage(code, language)) {
        alert(`⚠️ The code doesn't look like ${language.toUpperCase()}. Please check your selection.`);
        return;
    }

    const formData = {
        title,
        programmingLanguage: language,
        code,
        tags: tagsInput.split(',').map(t => t.trim()).filter(t => t !== '')
    };

    const id = snippetIdInput.value;
    const method = id ? 'PUT' : 'POST';
    const url = id ? `${API_URL}/snippets/${id}` : `${API_URL}/snippets`;

    try {
        const res = await fetch(url, {
            method,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(formData)
        });

        if (res.ok) {
            closeModalFunc();
            fetchSnippets(searchInput.value, currentTag);
            fetchTags();
        }
    } catch (err) {
        console.error('Error saving snippet:', err);
    }
}

window.deleteSnippet = async (id, event) => {
    if (event) {
        event.preventDefault();
        event.stopPropagation();
    }
    
    try {
        await fetch(`${API_URL}/snippets/${id}`, { method: 'DELETE' });
        fetchSnippets(searchInput.value, currentTag);
        fetchTags();
    } catch (err) {
        console.error('Error deleting snippet:', err);
    }
};

function filterByTag(tag) {
    if (currentTag === tag) {
        currentTag = '';
        activeFilterText.textContent = 'All Snippets';
        clearFilterBtn.style.display = 'none';
    } else {
        currentTag = tag;
        activeFilterText.textContent = `Tag: ${tag}`;
        clearFilterBtn.style.display = 'inline-block';
    }
    fetchSnippets(searchInput.value, currentTag);
    fetchTags();
}

searchInput.addEventListener('input', (e) => {
    clearTimeout(searchTimeout);
    searchTimeout = setTimeout(() => {
        fetchSnippets(e.target.value, currentTag);
    }, 400);
});

addBtn.onclick = () => {
    modalTitle.textContent = 'Create New Snippet';
    saveBtn.textContent = 'Save Snippet';
    snippetIdInput.value = '';
    snippetForm.reset();
    modal.style.display = 'block';
};

closeModal.onclick = closeModalFunc;

function closeModalFunc() {
    modal.style.display = 'none';
    snippetForm.reset();
}

clearFilterBtn.onclick = () => {
    currentTag = '';
    activeFilterText.textContent = 'All Snippets';
    clearFilterBtn.style.display = 'none';
    fetchSnippets(searchInput.value);
    fetchTags();
};

closeViewModal.onclick = () => viewModal.style.display = 'none';

window.addEventListener('click', (e) => {
    if (e.target === modal) closeModalFunc();
    if (e.target === viewModal) viewModal.style.display = 'none';
});

snippetForm.onsubmit = createSnippet;

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}
