// ===================================
// EMERGENCY RESPONSE MANUAL - SCRIPT
// ===================================

// Language Switching Functionality
let currentLang = 'en';

function switchLanguage(lang) {
    currentLang = lang;
    document.body.setAttribute('data-lang', lang);
    
    // Update all elements with language attributes
    const elements = document.querySelectorAll('[data-en]');
    elements.forEach(el => {
        const text = el.getAttribute(`data-${lang}`);
        if (text) {
            // Handle HTML content in alert banner
            if (el.innerHTML.includes('<strong>')) {
                el.innerHTML = text;
            } else {
                el.textContent = text;
            }
        }
    });
    
    // Update active language button
    document.querySelectorAll('.lang-btn').forEach(btn => {
        btn.classList.remove('active');
        if (btn.getAttribute('data-lang') === lang) {
            btn.classList.add('active');
        }
    });
    
    // Save language preference
    localStorage.setItem('preferredLanguage', lang);
}

// Initialize language on page load
document.addEventListener('DOMContentLoaded', () => {
    // Load saved language preference
    const savedLang = localStorage.getItem('preferredLanguage') || 'en';
    switchLanguage(savedLang);
    
    // Add event listeners to language buttons
    document.querySelectorAll('.lang-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const lang = btn.getAttribute('data-lang');
            switchLanguage(lang);
        });
    });
});

// Mobile Navigation Toggle
const navToggle = document.getElementById('navToggle');
const navMenu = document.getElementById('navMenu');

if (navToggle) {
    navToggle.addEventListener('click', () => {
        navMenu.classList.toggle('active');
    });
}

// Close mobile menu when clicking a link
const navLinks = document.querySelectorAll('.nav-menu a');
navLinks.forEach(link => {
    link.addEventListener('click', () => {
        navMenu.classList.remove('active');
    });
});

// Smooth Scrolling
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
        e.preventDefault();
        const target = document.querySelector(this.getAttribute('href'));
        if (target) {
            target.scrollIntoView({
                behavior: 'smooth',
                block: 'start'
            });
        }
    });
});

// Modal Functions
const modal = document.getElementById('manualModal');
const modalTitle = document.getElementById('modalTitle');
const modalBody = document.getElementById('modalBody');

function openModal() {
    modal.classList.add('active');
    document.body.style.overflow = 'hidden';
}

function closeModal() {
    modal.classList.remove('active');
    document.body.style.overflow = 'auto';
}

// Close modal when clicking outside
modal.addEventListener('click', (e) => {
    if (e.target === modal) {
        closeModal();
    }
});

// Close modal with Escape key
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal.classList.contains('active')) {
        closeModal();
    }
});

// Load Manual Function
async function loadManual(filename) {
    try {
        // Show loading state
        modalBody.innerHTML = '<div class="loading">Loading manual</div>';
        openModal();
        
        // Fetch the markdown file
        const response = await fetch(filename);
        if (!response.ok) {
            throw new Error('Manual not found');
        }
        
        const markdown = await response.text();
        
        // Convert markdown to HTML (basic conversion)
        const html = convertMarkdownToHTML(markdown);
        
        // Set modal content
        const title = filename.replace('.md', '').replace(/-/g, ' ').replace(/^\d+-/, '');
        modalTitle.textContent = title.split(' ').map(word => 
            word.charAt(0).toUpperCase() + word.slice(1)
        ).join(' ');
        
        modalBody.innerHTML = html;
        
        // Scroll to top of modal
        modalBody.scrollTop = 0;
        
    } catch (error) {
        console.error('Error loading manual:', error);
        modalBody.innerHTML = `
            <div style="text-align: center; padding: 2rem; color: var(--danger-color);">
                <h2>⚠️ Error Loading Manual</h2>
                <p>Unable to load the manual. Please try again.</p>
                <p style="color: var(--gray-600); font-size: 0.9rem;">Error: ${error.message}</p>
            </div>
        `;
    }
}

// Basic Markdown to HTML Converter
function convertMarkdownToHTML(markdown) {
    let html = markdown;
    
    // Headers
    html = html.replace(/^### (.*$)/gim, '<h3>$1</h3>');
    html = html.replace(/^## (.*$)/gim, '<h2>$1</h2>');
    html = html.replace(/^# (.*$)/gim, '<h1>$1</h1>');
    
    // Bold
    html = html.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
    
    // Italic
    html = html.replace(/\*(.*?)\*/g, '<em>$1</em>');
    
    // Links
    html = html.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank">$1</a>');
    
    // Code blocks
    html = html.replace(/```([\s\S]*?)```/g, '<pre><code>$1</code></pre>');
    
    // Inline code
    html = html.replace(/`([^`]+)`/g, '<code>$1</code>');
    
    // Unordered lists
    html = html.replace(/^\- (.*$)/gim, '<li>$1</li>');
    html = html.replace(/(<li>.*<\/li>)/s, '<ul>$1</ul>');
    
    // Ordered lists
    html = html.replace(/^\d+\. (.*$)/gim, '<li>$1</li>');
    
    // Tables (basic support)
    html = html.replace(/\|(.+)\|/g, function(match) {
        const cells = match.split('|').filter(cell => cell.trim());
        const cellTags = cells.map(cell => `<td>${cell.trim()}</td>`).join('');
        return `<tr>${cellTags}</tr>`;
    });
    html = html.replace(/(<tr>.*<\/tr>)/s, '<table>$1</table>');
    
    // Blockquotes
    html = html.replace(/^> (.*$)/gim, '<blockquote>$1</blockquote>');
    
    // Horizontal rules
    html = html.replace(/^---$/gim, '<hr>');
    
    // Paragraphs
    html = html.split('\n\n').map(para => {
        if (!para.match(/^<[h|u|o|p|b|t|d]/)) {
            return `<p>${para}</p>`;
        }
        return para;
    }).join('\n');
    
    // Line breaks
    html = html.replace(/\n/g, '<br>');
    
    // Clean up multiple br tags
    html = html.replace(/(<br>){3,}/g, '<br><br>');
    
    return html;
}

// Print Function
function printManual() {
    window.print();
}

// Download Function
function downloadManual() {
    const content = modalBody.innerHTML;
    const title = modalTitle.textContent;
    
    const blob = new Blob([`
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="UTF-8">
            <title>${title}</title>
            <style>
                body { font-family: Arial, sans-serif; max-width: 800px; margin: 0 auto; padding: 20px; }
                h1 { color: #10b981; border-bottom: 3px solid #10b981; padding-bottom: 10px; }
                h2 { color: #10b981; margin-top: 30px; }
                h3 { margin-top: 20px; }
                table { border-collapse: collapse; width: 100%; margin: 20px 0; }
                th, td { border: 1px solid #ddd; padding: 12px; text-align: left; }
                th { background: #f3f4f6; font-weight: bold; }
                code { background: #f3f4f6; padding: 2px 6px; border-radius: 3px; }
                pre { background: #1f2937; color: #f3f4f6; padding: 15px; border-radius: 5px; overflow-x: auto; }
                blockquote { border-left: 4px solid #10b981; padding-left: 15px; color: #6b7280; font-style: italic; }
            </style>
        </head>
        <body>
            <h1>${title}</h1>
            ${content}
            <hr>
            <p style="color: #6b7280; font-size: 0.9em;">
                Emergency Response Manual - For educational purposes only<br>
                Always call 911 for actual emergencies<br>
                Last Updated: February 2026
            </p>
        </body>
        </html>
    `], { type: 'text/html' });
    
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${title.replace(/\s+/g, '-').toLowerCase()}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

// Search Functionality (if implemented)
function searchManuals(query) {
    const cards = document.querySelectorAll('.manual-card');
    const searchTerm = query.toLowerCase();
    
    cards.forEach(card => {
        const title = card.querySelector('.manual-title').textContent.toLowerCase();
        const description = card.querySelector('.manual-description').textContent.toLowerCase();
        const tags = Array.from(card.querySelectorAll('.tag')).map(tag => tag.textContent.toLowerCase()).join(' ');
        
        if (title.includes(searchTerm) || description.includes(searchTerm) || tags.includes(searchTerm)) {
            card.style.display = 'block';
        } else {
            card.style.display = 'none';
        }
    });
}

// Analytics (Page Views)
function trackPageView(manualName) {
    console.log(`Manual viewed: ${manualName}`);
    // Add analytics tracking here if needed
}

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    console.log('Emergency Response Manual loaded');
    console.log('⚠️ Remember: Always call 911 for actual emergencies');
    
    // Add event listeners for manual cards
    const manualButtons = document.querySelectorAll('.manual-card .btn');
    manualButtons.forEach(button => {
        button.addEventListener('click', () => {
            const manualName = button.getAttribute('onclick').match(/'([^']+)'/)[1];
            trackPageView(manualName);
        });
    });
});

// Service Worker Registration (for offline access - optional)
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        // Uncomment to enable offline access
        // navigator.serviceWorker.register('/sw.js')
        //     .then(reg => console.log('Service Worker registered'))
        //     .catch(err => console.log('Service Worker registration failed'));
    });
}

// Keyboard Shortcuts
document.addEventListener('keydown', (e) => {
    // Ctrl/Cmd + K to focus search (if implemented)
    if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        // Focus search input if exists
        const searchInput = document.getElementById('searchInput');
        if (searchInput) {
            searchInput.focus();
        }
    }
    
    // Ctrl/Cmd + P to print manual (when modal is open)
    if ((e.ctrlKey || e.metaKey) && e.key === 'p' && modal.classList.contains('active')) {
        e.preventDefault();
        printManual();
    }
});

// Scroll to Top Button (optional enhancement)
function createScrollToTopButton() {
    const button = document.createElement('button');
    button.innerHTML = '↑';
    button.className = 'scroll-to-top';
    button.style.cssText = `
        position: fixed;
        bottom: 2rem;
        right: 2rem;
        width: 50px;
        height: 50px;
        border-radius: 50%;
        background: var(--primary-color);
        color: white;
        border: none;
        font-size: 1.5rem;
        cursor: pointer;
        display: none;
        box-shadow: var(--shadow-lg);
        transition: var(--transition);
        z-index: 1000;
    `;
    
    button.addEventListener('click', () => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
    });
    
    window.addEventListener('scroll', () => {
        if (window.pageYOffset > 300) {
            button.style.display = 'block';
        } else {
            button.style.display = 'none';
        }
    });
    
    document.body.appendChild(button);
}

// Initialize scroll to top button
createScrollToTopButton();

// Export functions for use in HTML
window.loadManual = loadManual;
window.closeModal = closeModal;
window.printManual = printManual;
window.downloadManual = downloadManual;
window.searchManuals = searchManuals;
