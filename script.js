// Save editor content to localStorage
function saveContent() {
    if (typeof(Storage) !== 'undefined') {
        localStorage.setItem('editorContent', editor.innerHTML);
    }
}

// Load saved content from localStorage
function loadContent() {
    if (typeof(Storage) !== 'undefined') {
        const savedContent = localStorage.getItem('editorContent');
        if (savedContent) {
            editor.innerHTML = savedContent;
            updatePreview();
        }
    }
}

document.addEventListener('DOMContentLoaded', function() {
    const htmlOutput = document.getElementById('htmlOutput');
    const copyBtn = document.getElementById('copyBtn');
    const preview = document.getElementById('preview');
    const editor = document.getElementById('editor');
    const updatePreviewBtn = document.getElementById('updatePreview');
    
    // Text color and background color elements
    const textColorPicker = document.getElementById('textColor');
    const bgColorPicker = document.getElementById('bgColor');
    
    // Handle text color changes
    textColorPicker.addEventListener('input', function(e) {
        document.execCommand('foreColor', false, this.value);
        editor.focus();
    });
    
    // Handle background color changes
    bgColorPicker.addEventListener('input', function(e) {
        document.execCommand('hiliteColor', false, this.value);
        editor.focus();
    });
    
    // Format buttons functionality
    const formatButtons = document.querySelectorAll('.format-btn, .dropdown-content a');
    
    formatButtons.forEach(button => {
        button.addEventListener('mousedown', function(e) {
            e.preventDefault();
            const command = this.dataset.command;
            const value = this.dataset.value;
            
            if (!command) return;
            
            // Handle different commands
            if (command === 'formatBlock' || command === 'fontName' || command === 'fontSize') {
                document.execCommand(command, false, value);
            } else if (command === 'createLink') {
                const url = prompt('Enter the URL:');
                if (url) document.execCommand(command, false, url);
            } else {
                document.execCommand(command, false, null);
            }
            
            // Update button active states
            updateButtonStates();
            
            // Update preview after format changes
            setTimeout(updatePreview, 0);
            
            // Refocus the editor
            editor.focus();
        });
    });
    
    // Close dropdowns when clicking outside
    document.addEventListener('click', function(e) {
        if (!e.target.matches('.format-btn')) {
            const dropdowns = document.querySelectorAll('.dropdown-content');
            dropdowns.forEach(dropdown => {
                if (dropdown.style.display === 'block') {
                    dropdown.style.display = 'none';
                }
            });
        }
    });
    
    // Update button active states based on selection
    function updateButtonStates() {
        if (!window.getSelection) return;
        
        const selection = window.getSelection();
        if (!selection.rangeCount) return;
        
        const range = selection.getRangeAt(0);
        const parentElement = range.startContainer.parentElement;
        const currentBlock = parentElement.nodeName.toLowerCase();
        
        formatButtons.forEach(button => {
            const command = button.dataset.command;
            const value = button.dataset.value;
            
            if (!command) return;
            
            if (command === 'formatBlock') {
                button.classList.toggle('active', value === currentBlock);
            } 
            else if (command === 'fontName') {
                const fontFamily = document.queryCommandValue('fontName') || '';
                button.classList.toggle('active', fontFamily.includes(value.split(',')[0].replace(/'/g, '')));
            }
            else if (command === 'fontSize') {
                const fontSize = document.queryCommandValue('fontSize') || '3';
                button.classList.toggle('active', value === fontSize);
                
                // Update the font size button text
                if (button.id === 'fontSizeBtn' && value === fontSize) {
                    const sizeMap = {'1': '8px', '2': '10px', '3': '12px', '4': '14px', '5': '18px', '6': '24px', '7': '36px'};
                    button.querySelector('span:first-child').textContent = sizeMap[value] || '12px';
                }
            }
            else if (['bold', 'italic', 'underline', 'justifyLeft', 'justifyCenter', 'justifyRight'].includes(command)) {
                button.classList.toggle('active', document.queryCommandState(command));
            }
        });
        
        // Update color pickers
        const textColor = document.queryCommandValue('foreColor');
        if (textColor && textColor !== 'rgb(0, 0, 0)') {
            textColorPicker.value = rgbToHex(textColor);
        } else if (textColor === 'rgb(0, 0, 0)') {
            textColorPicker.value = '#000000';
        }
    }
    
    // Helper function to convert RGB to HEX
    function rgbToHex(rgb) {
        if (rgb.startsWith('#')) return rgb;
        
        // Extract the r, g, b values from rgb(r, g, b) or rgba(r, g, b, a)
        const values = rgb.match(/\d+/g);
        if (!values || values.length < 3) return '#000000';
        
        const r = parseInt(values[0]).toString(16).padStart(2, '0');
        const g = parseInt(values[1]).toString(16).padStart(2, '0');
        const b = parseInt(values[2]).toString(16).padStart(2, '0');
        
        return `#${r}${g}${b}`.toUpperCase();
    }
    
    // Update preview
    function updatePreview() {
        // Get the HTML content from the editor
        const content = editor.innerHTML;
        
        // Display the HTML code
        htmlOutput.textContent = content;
        
        // Update the preview
        preview.innerHTML = content;
        
        // Save the content
        saveContent();
    }
    
    // Update preview when the update button is clicked
    updatePreviewBtn.addEventListener('click', updatePreview);
    
    // Update preview when Enter is pressed (with a small delay to allow the content to update)
    editor.addEventListener('keyup', function(e) {
        if (e.key === 'Enter') {
            setTimeout(updatePreview, 10);
        }
    });
    
    // Update button states when selection changes
    document.addEventListener('selectionchange', updateButtonStates);
    
    // Track all lines data
    let linesData = [
        { id: 0, type: 'p', alignment: 'left', content: '' }
    ];
    
    // Add a new line
    function addNewLine() {
        const newId = linesData.length > 0 ? Math.max(...linesData.map(l => l.id)) + 1 : 0;
        const newLine = { id: newId, type: 'p', alignment: 'left', content: '' };
        linesData.push(newLine);
        createLineElement(newLine);
        updateOutput();
        // Focus the new input
        const newInput = document.querySelector(`.line-input[data-line-id="${newId}"]`);
        if (newInput) newInput.focus();
    }
    
    // Create line element
    function createLineElement(lineData) {
        const lineItem = document.createElement('div');
        lineItem.className = 'line-item';
        lineItem.dataset.id = lineData.id;
        
        // Ensure the line exists in our data model
        if (!linesData.some(l => l.id === lineData.id)) {
            linesData.push({...lineData});
        }
        
        const formatSelect = document.createElement('select');
        formatSelect.className = 'format-select';
        formatSelect.dataset.lineId = lineData.id;
        
        const options = [
            { value: 'p', text: 'Paragraph' },
            { value: 'h1', text: 'Heading 1' },
            { value: 'h2', text: 'Heading 2' },
            { value: 'h3', text: 'Heading 3' },
            { value: 'h4', text: 'Heading 4' },
            { value: 'li', text: 'Bullet Point' }
        ];
        
        options.forEach(opt => {
            const option = document.createElement('option');
            option.value = opt.value;
            option.textContent = opt.text;
            if (opt.value === lineData.type) {
                option.selected = true;
            }
            formatSelect.appendChild(option);
        });
        
        const alignmentButtons = document.createElement('div');
        alignmentButtons.className = 'alignment-buttons';
        
        const alignments = [
            { value: 'left', icon: 'L' },
            { value: 'center', icon: 'C' },
            { value: 'right', icon: 'R' }
        ];
        
        alignments.forEach(align => {
            const btn = document.createElement('button');
            btn.className = `align-btn ${lineData.alignment === align.value ? 'active' : ''}`;
            btn.dataset.align = align.value;
            btn.dataset.lineId = lineData.id;
            btn.title = `Align ${align.value}`;
            btn.textContent = align.icon;
            alignmentButtons.appendChild(btn);
        });
        
        const deleteBtn = document.createElement('button');
        deleteBtn.className = 'delete-line';
        deleteBtn.dataset.lineId = lineData.id;
        deleteBtn.title = 'Remove line';
        deleteBtn.textContent = '×';
        
        const toolbar = document.createElement('div');
        toolbar.className = 'formatting-toolbar';
        toolbar.appendChild(formatSelect);
        toolbar.appendChild(alignmentButtons);
        toolbar.appendChild(deleteBtn);
        
        const input = document.createElement('input');
        input.type = 'text';
        input.className = 'line-input';
        input.placeholder = 'Type your text here...';
        input.value = lineData.content;
        input.dataset.lineId = lineData.id;
        
        lineItem.appendChild(toolbar);
        lineItem.appendChild(input);
        
        // Add event listeners
        formatSelect.addEventListener('change', handleFormatChange);
        input.addEventListener('input', updateLineContent);
        deleteBtn.addEventListener('click', handleDeleteLine);
        
        // Add alignment button click handlers
        alignmentButtons.querySelectorAll('.align-btn').forEach(btn => {
            btn.addEventListener('click', handleAlignmentChange);
        });
        
        linesContainer.appendChild(lineItem);
    }
    
    // Update line content and refresh output
    function updateLineContent(e) {
        const lineId = parseInt(e.target.dataset.lineId);
        const line = linesData.find(l => l.id === lineId);
        if (line) {
            line.content = e.target.value;
            updateOutput();
        }
    }
    
    // Event handlers
    function handleFormatChange(e) {
        const lineId = parseInt(e.target.dataset.lineId);
        const line = linesData.find(l => l.id === lineId);
        if (line) {
            line.type = e.target.value;
            updateOutput();
        }
    }
    
    function handleAlignmentChange(e) {
        const lineId = parseInt(e.currentTarget.dataset.lineId);
        const alignment = e.currentTarget.dataset.align;
        const line = linesData.find(l => l.id === lineId);
        
        if (line) {
            line.alignment = alignment;
            
            // Update active state of alignment buttons
            const lineItem = document.querySelector(`.line-item[data-id="${lineId}"]`);
            lineItem.querySelectorAll('.align-btn').forEach(btn => {
                btn.classList.toggle('active', btn.dataset.align === alignment);
            });
            
            updateOutput();
        }
    }
    
    function handleDeleteLine(e) {
        const lineId = parseInt(e.currentTarget.dataset.lineId);
        if (linesData.length <= 1) return; // Don't delete the last line
        
        linesData = linesData.filter(l => l.id !== lineId);
        document.querySelector(`.line-item[data-id="${lineId}"]`).remove();
        updateOutput();
    }
    
    // Convert lines data to HTML
    function convertToHTML() {
        let html = '';
        let inList = false;
        
        linesData.forEach(line => {
            if (!line.content.trim()) return;
            
            const tag = line.type || 'p';
            const alignment = line.alignment !== 'left' ? ` style="text-align: ${line.alignment};"` : '';
            const content = line.content
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;');
            
            // Handle list items
            if (tag === 'li') {
                if (!inList) {
                    html += `<ul${alignment}>\n`;
                    inList = true;
                }
                html += `    <li>${content}</li>\n`;
            } else {
                // Close any open list
                if (inList) {
                    html += '</ul>\n';
                    inList = false;
                }
                // Add the element
                html += `<${tag}${alignment}>${content}</${tag}>\n`;
            }
        });
        
        // Close any remaining open list
        if (inList) {
            html += '</ul>\n';
        }
        
        return html.trim();
    }
    
    // Function to update the output and preview
    function updateOutput() {
        const html = convertToHTML();
        
        // Display the HTML code
        htmlOutput.textContent = html;
        
        // Update the preview
        preview.innerHTML = html;
    }
    
    // Function to copy HTML to clipboard
    function copyToClipboard() {
        const html = htmlOutput.textContent;
        navigator.clipboard.writeText(html).then(() => {
            copyBtn.textContent = 'Copied!';
            copyBtn.classList.add('copied');
            setTimeout(() => {
                copyBtn.textContent = 'Copy HTML';
                copyBtn.classList.remove('copied');
            }, 2000);
        }).catch(err => {
            console.error('Failed to copy text: ', err);
        });
    }
    
    // Event listeners
    copyBtn.addEventListener('click', copyToClipboard);
    
    // Load saved content and update preview
    loadContent();
    
    // Add input event listener to save content while typing
    editor.addEventListener('input', function() {
        saveContent();
    });
    
    // Initial update
    updatePreview();
});
