/**
 * Username from localStorage
 */
let username = localStorage.getItem("username");

// Redirect to chat if already logged in (but wait for DOM to be ready to avoid issues)
if (username) {
  console.log('✅ Username found, redirecting to chat...');
  // Use immediate redirect for better mobile experience
  window.location.replace("chat.html");
}

/**
 * Saves the username and navigates to chat
 */
function saveName() {
  const nameInput = document.getElementById("nameInput");
  if (!nameInput) {
    console.error('Name input not found');
    return;
  }
  
  const name = nameInput.value.trim();
  
  if (!name) {
    alert("Please enter a name!");
    return;
  }
  
  // Check if SecurityUtils is available
  if (typeof SecurityUtils === 'undefined') {
    console.error('SecurityUtils not loaded');
    alert('Error: Security module not loaded. Please refresh the page.');
    return;
  }
  
  // Validate username
  const validation = SecurityUtils.validateUsername(name);
  if (!validation.valid) {
    alert(`❌ ${validation.error}`);
    return;
  }
  
  // Sanitize and save
  const sanitizedName = SecurityUtils.sanitizeHTML(name);
  localStorage.setItem("username", sanitizedName);
  console.log('✅ Username saved:', sanitizedName);
  
  // Use replace instead of href for better mobile behavior
  window.location.replace("chat.html");
}

// Handle Enter key in name input
document.addEventListener('DOMContentLoaded', function() {
  const nameInput = document.getElementById('nameInput');
  if (nameInput) {
    nameInput.addEventListener('keypress', function(event) {
      if (event.key === 'Enter') {
        saveName();
      }
    });
    nameInput.focus();
  }
});
