// Firebase Firestore client (initialized in firebaseClient.js)
// db is the global Firestore instance

let username = localStorage.getItem("username");
const renderedMessageIds = new Set();
let replyingTo = null; // Stores the message being replied to

// Security
let messageRateLimiter = null;
let reactionRateLimiter = null;

/**
 * Throttle function to limit how often a function can be called
 * Improves performance by reducing unnecessary function calls
 */
function throttle(func, delay) {
  let lastCall = 0;
  return function(...args) {
    const now = Date.now();
    if (now - lastCall >= delay) {
      lastCall = now;
      return func.apply(this, args);
    }
  };
}

/**
 * Hide splash screen with smooth transition
 */
function hideSplashScreen() {
  const splashScreen = document.getElementById('splashScreen');
  if (splashScreen) {
    splashScreen.classList.add('hide');
    // Remove from DOM after animation completes
    setTimeout(() => {
      splashScreen.remove();
    }, 500);
  }
}

/**
 * Fix for iOS viewport height issues
 * Sets custom CSS variable for accurate viewport height on mobile devices
 */
function setIOSHeight() {
  const vh = window.innerHeight * 0.01;
  document.documentElement.style.setProperty('--vh', `${vh}px`);
}

/**
 * Triggers a celebration animation with falling emojis
 */
function triggerCelebration() {
  const overlay = document.getElementById('celebrationOverlay');
  if (!overlay) return;
  
  // Clear any existing emojis
  overlay.innerHTML = '';
  
  // Create 30 celebration emojis
  const emojis = ['🎉', '🎊', '✨', '🎈', '🎆', '🥳', '🎇', '⭐'];
  
  for (let i = 0; i < 30; i++) {
    const emoji = document.createElement('div');
    emoji.className = 'celebration-emoji';
    emoji.textContent = emojis[Math.floor(Math.random() * emojis.length)];
    emoji.style.left = Math.random() * 100 + '%';
    emoji.style.animationDelay = Math.random() * 0.5 + 's';
    emoji.style.animationDuration = (2 + Math.random() * 2) + 's';
    overlay.appendChild(emoji);
  }
  
  // Show overlay
  overlay.classList.add('active');
  
  // Hide after animation
  setTimeout(() => {
    overlay.classList.remove('active');
    setTimeout(() => overlay.innerHTML = '', 500);
  }, 4000);
}

// Animal Wheel Functions
const animals = ['🐔', '🦊', '🐵', '🐷', '🐸', '🐼', '🦁', '🐨'];
let userAnimals = {}; // Cache of active user animals
let lastSpinTime = localStorage.getItem('lastSpinTime') ? parseInt(localStorage.getItem('lastSpinTime')) : 0;
let cooldownInterval = null;
let animalTimerInterval = null;

/**
 * Opens the animal wheel modal with cooldown management
 */
function openAnimalWheel() {
  const now = Date.now();
  const timeSinceLastSpin = now - lastSpinTime;
  const cooldownMs = 5 * 60 * 1000; // 5 minutes
  
  const modal = document.getElementById('wheelModal');
  const cooldownDiv = document.getElementById('wheelCooldown');
  const spinBtn = document.getElementById('spinBtn');
  
  if (!modal || !cooldownDiv || !spinBtn) {
    console.error("Wheel modal elements not found");
    return;
  }
  
  if (timeSinceLastSpin < cooldownMs) {
    // Still in cooldown
    const remainingMs = cooldownMs - timeSinceLastSpin;
    spinBtn.disabled = true;
    updateCooldownDisplay(remainingMs);
    
    // Start countdown
    if (cooldownInterval) clearInterval(cooldownInterval);
    cooldownInterval = setInterval(() => {
      const timeLeft = cooldownMs - (Date.now() - lastSpinTime);
      if (timeLeft <= 0) {
        clearInterval(cooldownInterval);
        cooldownDiv.textContent = '';
        spinBtn.disabled = false;
      } else {
        updateCooldownDisplay(timeLeft);
      }
    }, 1000);
  } else {
    spinBtn.disabled = false;
    cooldownDiv.textContent = '';
  }
  
  modal.classList.add('active');
}

/**
 * Updates the cooldown display for the wheel
 * @param {number} ms - Remaining cooldown time in milliseconds
 */
function updateCooldownDisplay(ms) {
  const cooldownDiv = document.getElementById('wheelCooldown');
  if (!cooldownDiv) return;
  const minutes = Math.floor(ms / 60000);
  const seconds = Math.floor((ms % 60000) / 1000);
  cooldownDiv.textContent = `⏳ Cooldown: ${minutes}:${seconds.toString().padStart(2, '0')}`;
  cooldownDiv.style.color = '#ff6b6b';
  cooldownDiv.style.fontWeight = 'bold';
}

/**
 * Closes the animal wheel modal and cleans up intervals
 */
function closeAnimalWheel() {
  const modal = document.getElementById('wheelModal');
  if (!modal) return;
  modal.classList.remove('active');
  
  // Clear cooldown interval
  if (cooldownInterval) {
    clearInterval(cooldownInterval);
    cooldownInterval = null;
  }
  
  // Reset wheel
  const wheel = document.getElementById('wheelCircle');
  if (wheel) wheel.style.transform = 'rotate(0deg)';
  
  const result = document.getElementById('wheelResult');
  if (result) result.textContent = '';
}

/**
 * Spins the wheel and assigns a random animal to the user
 */
async function spinWheel() {
  const wheel = document.getElementById('wheelCircle');
  const spinBtn = document.getElementById('spinBtn');
  const result = document.getElementById('wheelResult');
  
  if (!wheel || !spinBtn || !result) return;
  
  // Disable button during spin
  spinBtn.disabled = true;
  result.textContent = '';
  
  // Random rotation (5-10 full spins + random position)
  const spins = 5 + Math.floor(Math.random() * 5);
  const randomDegree = Math.floor(Math.random() * 360);
  const totalRotation = (spins * 360) + randomDegree;
  
  // Apply rotation
  wheel.style.transition = 'transform 4s cubic-bezier(0.17, 0.67, 0.12, 0.99)';
  wheel.style.transform = `rotate(${totalRotation}deg)`;
  
  // Calculate which animal was selected
  setTimeout(async () => {
    const normalizedDegree = (360 - (randomDegree % 360)) % 360;
    const sliceAngle = 360 / animals.length;
    const selectedIndex = Math.floor(normalizedDegree / sliceAngle);
    const selectedAnimal = animals[selectedIndex];
    
    result.textContent = `You got: ${selectedAnimal}!`;
    result.style.animation = 'bounce 0.6s ease';
    
    // Save animal to Firestore with 5-minute expiry
    await setUserAnimal(selectedAnimal);
    
    // Update last spin time
    lastSpinTime = Date.now();
    localStorage.setItem('lastSpinTime', lastSpinTime.toString());
    
    // Close modal after 2 seconds
    setTimeout(() => {
      closeAnimalWheel();
      spinBtn.disabled = false;
    }, 2000);
  }, 4000);
}

/**
 * Sets a user's animal in Firestore with expiration
 * @param {string} animal - The animal emoji to assign
 */
async function setUserAnimal(animal) {
  try {
    const expiresAt = new Date();
    expiresAt.setMinutes(expiresAt.getMinutes() + 5);
    
    await db.collection('_animals').doc(username).set({
      username: username,
      animal: animal,
      expiresAt: firebase.firestore.Timestamp.fromDate(expiresAt),
      timestamp: firebase.firestore.FieldValue.serverTimestamp()
    });
    
    userAnimals[username] = animal;
    console.log(`✅ Animal set: ${animal} (expires in 5 minutes)`);
    
    // Update all existing messages from this user
    updateUserMessagesWithAnimal(username, animal);
    
    // Start timer display for own animal
    if (username === localStorage.getItem('username')) {
      startAnimalTimer(expiresAt);
    }
  } catch (err) {
    console.error('❌ Error setting animal:', err);
  }
}

function updateUserMessagesWithAnimal(username, animal) {
  const messages = document.querySelectorAll('.message');
  messages.forEach(msg => {
    const author = msg.querySelector('.message-author');
    if (author) {
      // Check if this message is from the user
      const currentText = author.textContent;
      
      // Remove all animal emojis and extra spaces, then extract just the username
      const cleanUsername = currentText
        .replace(/[🐔🦊🐵🐷🐸🐼🦁🐨]/g, '')
        .trim();
      
      // Only update if this is the correct user's message
      if (cleanUsername === username) {
        author.textContent = animal ? `${animal} ${username}` : username;
      }
    }
  });
}

function subscribeToAnimalUpdates() {
  if (!db) return;
  
  db.collection('_animals').onSnapshot((snapshot) => {
    snapshot.forEach(doc => {
      const data = doc.data();
      const now = new Date();
      const expiresAt = data.expiresAt ? data.expiresAt.toDate() : null;
      
      if (expiresAt && expiresAt > now) {
        // Animal is still active
        userAnimals[data.username] = data.animal;
        updateUserMessagesWithAnimal(data.username, data.animal);
        
        // Start timer for own animal
        if (data.username === username) {
          startAnimalTimer(expiresAt);
        }
      } else {
        // Animal expired
        delete userAnimals[data.username];
        updateUserMessagesWithAnimal(data.username, null);
        
        // Clear timer if it's the current user
        if (data.username === username) {
          if (animalTimerInterval) clearInterval(animalTimerInterval);
          const timerDisplay = document.getElementById('animalTimer');
          if (timerDisplay) timerDisplay.textContent = '';
        }
        
        // Clean up expired document
        if (expiresAt && expiresAt <= now) {
          db.collection('_animals').doc(doc.id).delete().catch(() => {});
        }
      }
    });
  });
}

async function getUserAnimal(username) {
  if (userAnimals[username]) {
    return userAnimals[username];
  }
  
  try {
    const doc = await db.collection('_animals').doc(username).get();
    if (doc.exists) {
      const data = doc.data();
      const expiresAt = data.expiresAt.toDate();
      
      if (expiresAt > new Date()) {
        userAnimals[username] = data.animal;
        return data.animal;
      } else {
        // Expired, clean up
        await db.collection('_animals').doc(username).delete();
      }
    }
  } catch (err) {
    console.error('Error getting user animal:', err);
  }
  
  return null;
}

function startAnimalTimer(expiresAt) {
  const timerDisplay = document.getElementById('animalTimer');
  if (!timerDisplay) return;
  
  if (animalTimerInterval) clearInterval(animalTimerInterval);
  
  animalTimerInterval = setInterval(() => {
    const now = new Date();
    const timeLeft = expiresAt - now;
    
    if (timeLeft <= 0) {
      clearInterval(animalTimerInterval);
      timerDisplay.textContent = '';
      
      // Remove animal from cache and update all messages
      delete userAnimals[username];
      updateUserMessagesWithAnimal(username, null);
      
      // Delete from Firestore
      db.collection('_animals').doc(username).delete().catch(() => {});
      
      return;
    }
    
    const minutes = Math.floor(timeLeft / 60000);
    const seconds = Math.floor((timeLeft % 60000) / 1000);
    timerDisplay.textContent = `${userAnimals[username] || ''} ${minutes}:${seconds.toString().padStart(2, '0')}`;
  }, 1000);
}

// Schedule midnight cleanup
/**
 * Schedules automatic cleanup of all messages at midnight
 */
function scheduleMidnightCleanup() {
  const now = new Date();
  const nextMidnight = new Date(now);
  
  // Set to next day at 00:00:00
  nextMidnight.setDate(nextMidnight.getDate() + 1);
  nextMidnight.setHours(0, 0, 0, 0);
  
  const msUntilMidnight = nextMidnight.getTime() - now.getTime();
  
  console.log(`🕛 Midnight cleanup scheduled in ${Math.floor(msUntilMidnight / 3600000)}h ${Math.floor((msUntilMidnight % 3600000) / 60000)}m`);
  
  setTimeout(async () => {
    console.log('🕛 Midnight! Deleting all messages...');
    await deleteAllMessages();
    
    // Schedule next midnight cleanup
    scheduleMidnightCleanup();
  }, msUntilMidnight);
}

// Update 24-hour clock
/**
 * Updates the 24-hour clock display (minutes only for performance)
 */
function updateClock() {
  const clockDisplay = document.getElementById('currentTime');
  if (!clockDisplay) return;
  
  const now = new Date();
  const hours = now.getHours().toString().padStart(2, '0');
  const minutes = now.getMinutes().toString().padStart(2, '0');
  
  clockDisplay.textContent = `${hours}:${minutes}`;
}

/**
 * Deletes all messages at midnight
 */
async function deleteAllMessages() {
  if (!db) return;
  
  try {
    const snapshot = await db.collection('messages').get();
    
    if (snapshot.empty) {
      console.log('✅ No messages to delete');
      return;
    }
    
    console.log(`🗑️ Deleting ${snapshot.size} messages at midnight...`);
    
    const batch = db.batch();
    snapshot.docs.forEach(doc => {
      batch.delete(doc.ref);
    });
    
    await batch.commit();
    
    // Clear UI
    renderedMessageIds.clear();
    const container = document.getElementById('messages');
    if (container) {
      container.innerHTML = '<div class="empty-state"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm0 14H6l-2 2V4h16v12z"/></svg><p>No messages yet. Be the first to say something!</p></div>';
    }
    
    console.log('✅ All messages deleted at midnight');
  } catch (err) {
    console.error('❌ Error deleting messages at midnight:', err);
  }
}

// Set on load and resize with throttling for performance
setIOSHeight();
const throttledSetIOSHeight = throttle(setIOSHeight, 200);
window.addEventListener('resize', throttledSetIOSHeight);
window.addEventListener('orientationchange', setIOSHeight); // Immediate for orientation

// Failsafe: Always hide splash screen after max 3 seconds (set immediately, not in DOMContentLoaded)
let splashTimeout = setTimeout(() => {
  console.log('⏰ Splash screen failsafe timeout triggered');
  const splashScreen = document.getElementById('splashScreen');
  if (splashScreen) {
    splashScreen.classList.add('hide');
    setTimeout(() => splashScreen.remove(), 500);
  }
}, 3000);

// Start clock immediately before any redirects
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    setInterval(updateClock, 30000); // Update every 30 seconds for performance
    updateClock();
  });
} else {
  setInterval(updateClock, 30000); // Update every 30 seconds for performance
  updateClock();
}

// Redirect to index if no username
if (!username) {
  console.log('❌ No username found, redirecting to index...');
  window.location.replace("index.html");
  // Stop execution to prevent errors
  throw new Error('No username - redirecting');
}

// Active Users Presence Tracking
let presenceUpdateInterval = null;

/**
 * Updates user presence in Firestore
 */
async function updateUserPresence() {
  if (!db || !username) return;
  
  try {
    await db.collection('_presence').doc(username).set({
      username: username,
      lastActive: firebase.firestore.FieldValue.serverTimestamp()
    });
  } catch (err) {
    console.error("Error updating presence:", err);
  }
}

function subscribeToActiveUsers() {
  if (!db) return;
  
  // Listen to all presence documents
  db.collection('_presence').onSnapshot((snapshot) => {
    const now = Date.now();
    const twoMinutesAgo = now - (2 * 60 * 1000); // 2 minutes threshold
    
    let activeCount = 0;
    
    snapshot.forEach((doc) => {
      const data = doc.data();
      if (data.lastActive) {
        const lastActiveTime = data.lastActive.toMillis();
        if (lastActiveTime > twoMinutesAgo) {
          activeCount++;
        } else {
          // Clean up old presence documents
          db.collection('_presence').doc(doc.id).delete().catch(() => {});
        }
      }
    });
    
    // Update the display
    const activeUserCount = document.getElementById('activeUserCount');
    if (activeUserCount) {
      activeUserCount.textContent = activeCount;
    }
  });
}

/**
 * Cleans up user presence when leaving the page
 */
async function cleanupUserPresence() {
  if (!db || !username) return;
  
  try {
    await db.collection('_presence').doc(username).delete();
  } catch (err) {
    console.error("Error cleaning up presence:", err);
  }
}

// Initialize on DOM ready
document.addEventListener('DOMContentLoaded', async () => {
  console.log('📱 DOMContentLoaded fired');
  
  if (!username) {
    // Hide splash immediately if no username (redirect already happened)
    console.log('❌ No username, hiding splash');
    hideSplashScreen();
    if (splashTimeout) clearTimeout(splashTimeout);
    return;
  }
  
  console.log(`🔄 Page loaded. Cached message IDs before clear: ${renderedMessageIds.size}`);
  
  // Clear any cached data and DOM for fresh load
  renderedMessageIds.clear();
  
  console.log(`✅ Cache cleared. Current size: ${renderedMessageIds.size}`);
  
  const messagesContainer = document.getElementById("messages");
  if (messagesContainer) {
    messagesContainer.innerHTML = '<div class="empty-state"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm0 14H6l-2 2V4h16v12z"/></svg><p>Loading messages...</p></div>';
  }
  
  const usernameDisplay = document.getElementById("usernameDisplay");
  if (usernameDisplay) {
    usernameDisplay.textContent = username;
    // Make username clickable to change name
    usernameDisplay.style.cursor = 'pointer';
    usernameDisplay.title = 'Click to change your name';
    usernameDisplay.onclick = logout;
  }
  
  // Test Firebase connection
  if (db) {
    console.log("Testing Firebase connection...");
    testConnection();
    
    // Initialize rate limiters
    messageRateLimiter = SecurityUtils.createRateLimiter(10, 60000); // 10 messages per minute
    reactionRateLimiter = SecurityUtils.createRateLimiter(20, 60000); // 20 reactions per minute
    console.log("✅ Rate limiters initialized");
    
    // Clean up messages older than 24 hours (wait for it to complete)
    await cleanupOldMessages();
    
    console.log("📦 Starting message subscription...");
    
    // Note: subscribeToMessages handles both initial load and real-time updates
    subscribeToMessages();
    subscribeToTypingIndicators();
    subscribeToAnimalUpdates();
    subscribeToActiveUsers();
    scheduleMidnightCleanup();
    
    // Update user presence immediately and every 60 seconds (reduced for performance)
    updateUserPresence();
    presenceUpdateInterval = setInterval(updateUserPresence, 60000);
  } else {
    console.error("Firebase not initialized. Cannot load messages.");
  }
  
  // Focus on input
  const messageInput = document.getElementById("messageInput");
  if (messageInput) messageInput.focus();
  
  // Clean up typing status and presence on page unload
  window.addEventListener('beforeunload', () => {
    clearTypingStatus();
    cleanupUserPresence();
    if (presenceUpdateInterval) {
      clearInterval(presenceUpdateInterval);
    }
  });
  
  // Initialize scroll button functionality after DOM is ready
  const scrollBtn = document.getElementById("scrollToTop");
  
  if (messagesContainer && scrollBtn) {
    messagesContainer.addEventListener("scroll", updateScrollButton);
  }
  
  // Hide splash screen after everything is loaded (clear the failsafe timeout)
  if (splashTimeout) {
    clearTimeout(splashTimeout);
  }
  setTimeout(() => {
    console.log('✅ Hiding splash screen after successful load');
    hideSplashScreen();
  }, 800); // Show splash for at least 800ms
});

// Handle script errors
window.addEventListener('error', (event) => {
  console.error('❌ Script error:', event.error);
  // Hide splash on error to prevent getting stuck
  const splashScreen = document.getElementById('splashScreen');
  if (splashScreen) {
    splashScreen.classList.add('hide');
    setTimeout(() => splashScreen.remove(), 500);
  }
});

/**
 * Tests the Firebase connection and updates status display
 * @param {boolean} showAlert - Whether to show an alert on failure
 * @returns {Promise<boolean>} - Connection status
 */
async function testConnection(showAlert = false) {
  const statusDot = document.getElementById("statusDot");
  const statusText = document.getElementById("statusText");
  
  if (!statusDot || !statusText) return false;
  
  if (!db) {
    console.error("❌ Firebase Firestore not initialized.");
    if (statusDot && statusText) {
      statusDot.className = "status-dot error";
      statusText.textContent = "Firebase Not Ready";
    }
    if (showAlert) {
      alert("❌ Firebase client failed to initialize.\n\nCheck the browser console (F12) for errors.");
    }
    return false;
  }
  
  if (statusDot && statusText) {
    statusDot.className = "status-dot connecting";
    statusText.textContent = "Testing...";
  }
  
  try {
    console.log("🔍 Testing Firebase Firestore connection...");
    console.log("Project:", firebaseConfig.projectId);
    
    // Try to read from messages collection
    const snapshot = await db.collection("messages").limit(1).get();
    
    console.log("✅ Firebase connection successful!");
    
    statusDot.className = "status-dot connected";
    statusText.textContent = "Connected";
    
    if (showAlert) {
      alert("✅ Connection Successful!\n\nFirebase Firestore is working correctly.");
    }
    
    return true;
  } catch (err) {
    console.error("❌ Connection test error:", err);
    
    statusDot.className = "status-dot error";
    statusText.textContent = "Connection Error";
    
    if (showAlert) {
      alert(`❌ Connection Error!\n\n${err.message}\n\nCheck console (F12) for details.\n\nPossible fixes:\n1. Make sure Firestore is enabled in Firebase Console\n2. Check security rules allow read/write\n3. Verify your Firebase config is correct`);
    }
    
    return false;
  }
}



/**
 * Logs out the user and returns to the name entry page
 */
function logout() {
  const nextName = prompt("Enter your new name:", username || "");

  if (nextName === null) {
    return;
  }

  const trimmedName = nextName.trim();
  if (!trimmedName) {
    alert("Name cannot be empty.");
    return;
  }

  username = trimmedName;
  localStorage.setItem("username", username);
  const usernameDisplay = document.getElementById("usernameDisplay");
  if (usernameDisplay) {
    usernameDisplay.textContent = username;
    // Make username clickable to change name
    usernameDisplay.style.cursor = 'pointer';
    usernameDisplay.title = 'Click to change your name';
    usernameDisplay.onclick = logout;
  }
}

function handleKeyPress(event) {
  if (event.key === 'Enter') {
    sendMessage();
  }
}

/**
 * Sends a message to the chat
 */
async function sendMessage() {
  if (!db) {
    alert("❌ Firebase not connected. Please refresh and try again.");
    return;
  }

  const input = document.getElementById("messageInput");
  if (!input) {
    console.error("Message input not found");
    return;
  }
  
  const message = input.value.trim();
  
  if (!message) {
    input.focus();
    return;
  }

  // Validate message content
  const validation = SecurityUtils.validateMessage(message);
  if (!validation.valid) {
    alert(`❌ ${validation.error}`);
    return;
  }

  // Check rate limit
  if (messageRateLimiter && !messageRateLimiter.canPerformAction()) {
    const remainingTime = Math.ceil(messageRateLimiter.getRemainingTime() / 1000);
    alert(`⏰ Slow down! Please wait ${remainingTime} seconds before sending another message.`);
    return;
  }

  const sendBtn = document.querySelector(".send-btn");
  if (!sendBtn) return;
  const originalText = sendBtn.textContent;
  sendBtn.textContent = "Sending...";
  sendBtn.disabled = true;

  // Clear typing indicator
  clearTypingStatus();

  try {
    // Sanitize username for storage
    const sanitizedUsername = SecurityUtils.sanitizeHTML(username);
    
    const messageData = {
      username: sanitizedUsername,
      message: message,
      timestamp: firebase.firestore.FieldValue.serverTimestamp(),
      reactions: { heart: [], laugh: [], sad: [] }
    };
    
    // Add reply context if replying to a message
    if (replyingTo) {
      messageData.replyTo = {
        id: replyingTo.id,
        username: SecurityUtils.sanitizeHTML(replyingTo.username),
        message: typeof replyingTo.message === 'string' ? 
                 SecurityUtils.sanitizeHTML(replyingTo.message.substring(0, 100)) : 
                 '[Reply]'
      };

    }
    
    const docRef = await db.collection("messages").add(messageData);

    console.log("✅ Message sent successfully! ID:", docRef.id);

    // Update user presence
    updateUserPresence();
    
    // Clear reply context
    cancelReply();

    input.value = "";
    input.focus();
    sendBtn.textContent = originalText;
    sendBtn.disabled = false;
  } catch (err) {
    console.error("❌ Error sending message:", err);
    alert(`Failed to send message!\n\n${err.message}\n\nPossible fixes:\n1. Check Firestore security rules\n2. Make sure Firestore is enabled\n3. Check console (F12) for more details`);
    sendBtn.textContent = originalText;
    sendBtn.disabled = false;
  }
}

// Reply functionality
function startReply(messageId, replyUsername, replyMessage) {
  replyingTo = {
    id: messageId,
    username: replyUsername,
    message: replyMessage
  };
  
  // Show reply preview
  const replyPreview = document.getElementById('replyPreview');
  const replyToUser = document.getElementById('replyToUser');
  const replyToMessage = document.getElementById('replyToMessage');
  
  if (replyPreview && replyToUser && replyToMessage) {
    replyToUser.textContent = replyUsername;
    replyToMessage.textContent = replyMessage.length > 50 ? replyMessage.substring(0, 50) + '...' : replyMessage;
    replyPreview.style.display = 'flex';
  }
  
  // Focus input
  const input = document.getElementById('messageInput');
  if (input) input.focus();
}

function cancelReply() {
  replyingTo = null;
  const replyPreview = document.getElementById('replyPreview');
  if (replyPreview) {
    replyPreview.style.display = 'none';
  }
}

// Typing indicator functionality with throttling
let typingTimeout;
let isCurrentlyTyping = false;

const handleTyping = throttle(() => {
  if (!db) return;
  
  const input = document.getElementById("messageInput");
  if (!input) return;
  const hasText = input.value.trim().length > 0;
  
  if (hasText && !isCurrentlyTyping) {
    // Start typing
    setTypingStatus(true);
    isCurrentlyTyping = true;
  }
  
  // Reset timeout
  clearTimeout(typingTimeout);
  
  if (hasText) {
    typingTimeout = setTimeout(() => {
      setTypingStatus(false);
      isCurrentlyTyping = false;
    }, 3000); // Increased to 3 seconds
  } else {
    setTypingStatus(false);
    isCurrentlyTyping = false;
  }
}, 1000); // Throttle typing indicator updates to once every 1000ms (reduced frequency)

async function setTypingStatus(isTyping) {
  try {
    const typingRef = db.collection("_typing").doc(username);
    
    if (isTyping) {
      await typingRef.set({
        username: username,
        timestamp: firebase.firestore.FieldValue.serverTimestamp()
      });
    } else {
      await typingRef.delete();
    }
  } catch (err) {
    console.error("Error updating typing status:", err);
  }
}

async function clearTypingStatus() {
  try {
    await db.collection("_typing").doc(username).delete();
    isCurrentlyTyping = false;
  } catch (err) {
    // Ignore errors
  }
}

function subscribeToTypingIndicators() {
  if (!db) return;
  
  db.collection("_typing")
    .onSnapshot((snapshot) => {
      const typingUsers = [];
      
      snapshot.forEach(doc => {
        const data = doc.data();
        if (data.username !== username) {
          typingUsers.push(data.username);
        }
      });
      
      const indicator = document.getElementById("typingIndicator");
      if (!indicator) return;
      if (typingUsers.length > 0) {
        indicator.style.display = "block";
      } else {
        indicator.style.display = "none";
      }
    });
}

function formatTime(timestamp) {
  if (!timestamp) return 'Just now';
  
  // Handle Firestore Timestamp
  const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
  const now = new Date();
  const diff = now - date;
  
  if (diff < 60000) return 'Just now';
  if (diff < 3600000) return Math.floor(diff / 60000) + 'm ago';
  if (diff < 86400000) return Math.floor(diff / 3600000) + 'h ago';
  
  return date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});
}

async function createMessageElement(msg) {
  const div = document.createElement("div");
  const isOwnMessage = msg.username === username;
  div.className = isOwnMessage ? "message message-sent" : "message message-received";
  

  
  div.dataset.messageId = msg.id;
  
  // Sanitize the display message to prevent XSS
  let displayMessage = msg.message;
  if (typeof displayMessage === 'string') {
    displayMessage = SecurityUtils.sanitizeHTML(displayMessage);
  }
  
  // Message actions (delete and reply buttons)
  const actions = document.createElement("div");
  actions.className = "message-actions";
  
  // Reply button for all messages
  const replyBtn = document.createElement("button");
  replyBtn.className = "reply-btn";
  replyBtn.textContent = "↩️ Reply";
  replyBtn.onclick = () => startReply(msg.id, msg.username, displayMessage);
  actions.appendChild(replyBtn);
  
  // Delete button only for own messages
  if (msg.username === username) {
    const deleteBtn = document.createElement("button");
    deleteBtn.className = "delete-btn";
    deleteBtn.textContent = "🗑️ Delete";
    deleteBtn.onclick = () => deleteMessage(msg.id);
    actions.appendChild(deleteBtn);
  }
  
  const author = document.createElement("span");
  author.className = "message-author";
  
  // Check if user has an active animal from the cache
  const userAnimal = userAnimals[msg.username] || '';
  // Sanitize username for display
  const sanitizedUsername = SecurityUtils.sanitizeHTML(msg.username);
  author.textContent = userAnimal ? `${userAnimal} ${sanitizedUsername}` : sanitizedUsername;
  
  // Show reply context if this message is a reply
  if (msg.replyTo) {
    const replyContext = document.createElement("div");
    replyContext.className = "message-reply-context";
    const replyUsername = SecurityUtils.sanitizeHTML(msg.replyTo.username);
    const replyMessage = SecurityUtils.sanitizeHTML(String(msg.replyTo.message).substring(0, 100));
    replyContext.innerHTML = `<span class="reply-arrow">↩️</span> <strong>${replyUsername}:</strong> ${replyMessage}`;
    div.appendChild(actions);
    div.appendChild(author);
    div.appendChild(replyContext);
  } else {
    div.appendChild(actions);
    div.appendChild(author);
  }
  
  const text = document.createElement("div");
  text.className = "message-text";
  
  const messageContent = document.createTextNode(displayMessage);
  text.appendChild(messageContent);
  
  // Reactions container
  const reactionsDiv = document.createElement("div");
  reactionsDiv.className = "reactions-container";
  
  const reactions = msg.reactions || { heart: [], laugh: [], sad: [] };
  
  // Heart reaction
  const heartBtn = createReactionButton(msg.id, "heart", "❤️", reactions.heart);
  reactionsDiv.appendChild(heartBtn);
  
  // Laugh reaction
  const laughBtn = createReactionButton(msg.id, "laugh", "😂", reactions.laugh);
  reactionsDiv.appendChild(laughBtn);
  
  // Sad reaction
  const sadBtn = createReactionButton(msg.id, "sad", "😢", reactions.sad);
  reactionsDiv.appendChild(sadBtn);
  
  const time = document.createElement("span");
  time.className = "message-time";
  time.textContent = formatTime(msg.timestamp);
  
  // Add delivery tick for own messages
  if (msg.username === username && msg.timestamp) {
    const deliveryTick = document.createElement("span");
    deliveryTick.className = "delivery-status";
    deliveryTick.textContent = "✓";
    deliveryTick.title = "Delivered";
    time.appendChild(deliveryTick);
  }
  
  div.appendChild(actions);
  div.appendChild(author);
  div.appendChild(text);
  div.appendChild(reactionsDiv);
  div.appendChild(time);
  
  return div;
}

function createReactionButton(messageId, reactionType, emoji, usersList) {
  const btn = document.createElement("button");
  btn.className = "reaction-btn";
  
  const hasReacted = usersList.includes(username);
  if (hasReacted) {
    btn.classList.add("active");
  }
  
  btn.innerHTML = `${emoji} ${usersList.length > 0 ? `<span class="reaction-count">${usersList.length}</span>` : ''}`;
  
  btn.onclick = () => toggleReaction(messageId, reactionType, hasReacted);
  btn.title = usersList.length > 0 ? usersList.join(", ") : `React with ${emoji}`;
  
  return btn;
}

async function deleteMessage(messageId) {
  if (!confirm("Delete this message?")) {
    return;
  }
  
  try {
    await db.collection("messages").doc(messageId).delete();
    
    // Remove from UI
    const messageEl = document.querySelector(`[data-message-id="${messageId}"]`);
    if (messageEl) {
      messageEl.style.animation = "fadeOut 0.3s ease";
      setTimeout(() => messageEl.remove(), 300);
    }
    
    renderedMessageIds.delete(messageId);
    console.log("✅ Message deleted");
  } catch (err) {
    console.error("❌ Error deleting message:", err);
    alert("Failed to delete message: " + err.message);
  }
}

async function toggleReaction(messageId, reactionType, hasReacted) {
  // Rate limit reactions
  if (reactionRateLimiter && !reactionRateLimiter.canPerformAction()) {
    const remainingTime = Math.ceil(reactionRateLimiter.getRemainingTime() / 1000);
    console.warn(`⏰ Reaction rate limit: wait ${remainingTime}s`);
    return;
  }
  
  try {
    const messageRef = db.collection("messages").doc(messageId);
    const doc = await messageRef.get();
    
    if (!doc.exists) {
      console.error("Message not found");
      return;
    }
    
    const data = doc.data();
    const reactions = data.reactions || { heart: [], laugh: [], sad: [] };
    
    if (hasReacted) {
      // Remove reaction
      reactions[reactionType] = reactions[reactionType].filter(u => u !== username);
    } else {
      // Add reaction
      if (!reactions[reactionType].includes(username)) {
        reactions[reactionType].push(username);
      }
    }
    
    await messageRef.update({ reactions });
    
    // Update UI
    updateMessageReactions(messageId, reactions);
    
    console.log(`✅ Reaction ${hasReacted ? 'removed' : 'added'}`);
  } catch (err) {
    console.error("❌ Error toggling reaction:", err);
  }
}

function updateMessageReactions(messageId, reactions) {
  const messageEl = document.querySelector(`[data-message-id="${messageId}"]`);
  if (!messageEl) return;
  
  const reactionsContainer = messageEl.querySelector(".reactions-container");
  if (!reactionsContainer) return;
  
  // Clear and rebuild reactions
  reactionsContainer.innerHTML = '';
  
  const heartBtn = createReactionButton(messageId, "heart", "❤️", reactions.heart || []);
  reactionsContainer.appendChild(heartBtn);
  
  const laughBtn = createReactionButton(messageId, "laugh", "😂", reactions.laugh || []);
  reactionsContainer.appendChild(laughBtn);
  
  const sadBtn = createReactionButton(messageId, "sad", "😢", reactions.sad || []);
  reactionsContainer.appendChild(sadBtn);
}

async function appendMessageToContainer(msg, forceScroll = false) {
  if (!msg || !msg.id) {
    console.warn("⚠️ Attempted to append invalid message:", msg);
    return;
  }

  if (renderedMessageIds.has(msg.id)) {
    console.log(`⏭️ Message ${msg.id} already rendered, skipping...`);
    return;
  }

  console.log(`➕ Adding message ${msg.id} to container`);
  renderedMessageIds.add(msg.id);

  const container = document.getElementById("messages");
  const emptyState = container.querySelector(".empty-state");
  if (emptyState) {
    emptyState.remove();
  }

  const messageEl = await createMessageElement(msg);
  container.appendChild(messageEl);

  // Check for celebration emoji - trigger for NEW messages only
  let messageContent = msg.message;
  
  if (messageContent && messageContent.includes('🎉')) {
    // Check if message is truly new (either no timestamp yet, or very recent)
    if (!msg.timestamp) {
      // Brand new message just sent, no server timestamp yet
      triggerCelebration();
    } else {
      const messageTime = msg.timestamp.toDate ? msg.timestamp.toDate() : new Date(msg.timestamp);
      const now = new Date();
      const timeDiff = now - messageTime;
      
      // Only trigger if message is less than 10 seconds old (truly new)
      if (timeDiff < 10000) {
        triggerCelebration();
      }
    }
  }

  // Auto-scroll to new messages
  setTimeout(() => {
    container.scrollTo({
      top: container.scrollHeight,
      behavior: 'smooth'
    });
  }, 100);

  updateScrollButton();
}


// Clean up messages older than 24 hours
async function cleanupOldMessages() {
  if (!db) return;
  
  try {
    const twentyFourHoursAgo = new Date();
    twentyFourHoursAgo.setHours(twentyFourHoursAgo.getHours() - 24);
    
    const snapshot = await db.collection("messages")
      .where("timestamp", "<", twentyFourHoursAgo)
      .get();
    
    if (snapshot.empty) {
      console.log("✅ No old messages to clean up");
    } else {
      console.log(`🗑️ Deleting ${snapshot.size} messages older than 24 hours...`);
      
      // Delete in batches
      const batch = db.batch();
      snapshot.docs.forEach(doc => {
        batch.delete(doc.ref);
      });
      
      await batch.commit();
      console.log(`✅ Cleaned up ${snapshot.size} old messages`);
    }
    
  } catch (err) {
    console.error("❌ Error cleaning up old messages:", err);
  }
}

// Subscribe to real-time message updates
function subscribeToMessages() {
  if (!db) {
    console.error("❌ Firebase not initialized. Cannot subscribe to messages.");
    return;
  }

  // Listen to ALL messages in real-time (cleanup function handles old ones)
  db.collection("messages")
    .orderBy("timestamp", "asc")
    .onSnapshot((snapshot) => {
      const changes = snapshot.docChanges();
      console.log(`📬 Received ${changes.length} changes (added/modified/removed)`);
      
      // Check if there are no messages at all
      if (snapshot.empty && renderedMessageIds.size === 0) {
        const container = document.getElementById('messages');
        if (container) {
          container.innerHTML = '<div class="empty-state"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm0 14H6l-2 2V4h16v12z"/></svg><p>No messages yet. Be the first to say something!</p></div>';
        }
        console.log("📭 No messages to display");
        return;
      }
      
      changes.forEach((change) => {
        if (change.type === "added") {
          const msg = {
            id: change.doc.id,
            ...change.doc.data()
          };
          
          console.log("📨 Message received:", msg);
          appendMessageToContainer(msg);
        } else if (change.type === "modified") {
          // Handle reactions update
          const msg = {
            id: change.doc.id,
            ...change.doc.data()
          };
          if (msg.reactions) {
            updateMessageReactions(msg.id, msg.reactions);
          }
        } else if (change.type === "removed") {
          // Handle message deletion
          const messageEl = document.querySelector(`[data-message-id="${change.doc.id}"]`);
          if (messageEl) {
            messageEl.style.animation = "fadeOut 0.3s ease";
            setTimeout(() => {
              messageEl.remove();
              // Check if container is now empty
              const container = document.getElementById('messages');
              if (container && container.children.length === 0) {
                container.innerHTML = '<div class="empty-state"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm0 14H6l-2 2V4h16v12z"/></svg><p>No messages yet. Be the first to say something!</p></div>';
              }
            }, 300);
          }
          renderedMessageIds.delete(change.doc.id);
          console.log("🗑️ Message removed from view");
        }
      });
    }, (error) => {
      console.error("❌ Realtime subscription error:", error);
      
      // Fallback: Listen without ordering if there's an index issue
      if (error.message && (error.message.includes("index") || error.message.includes("order"))) {
        console.log("📝 Subscribing without timestamp ordering...");
        db.collection("messages").onSnapshot((snapshot) => {
          // Check if there are no messages at all
          if (snapshot.empty && renderedMessageIds.size === 0) {
            const container = document.getElementById('messages');
            if (container) {
              container.innerHTML = '<div class="empty-state"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm0 14H6l-2 2V4h16v12z"/></svg><p>No messages yet. Be the first to say something!</p></div>';
            }
            console.log("📭 No messages to display");
            return;
          }
          
          snapshot.docChanges().forEach((change) => {
            if (change.type === "added") {
              const msg = { id: change.doc.id, ...change.doc.data() };
              appendMessageToContainer(msg);
            } else if (change.type === "modified") {
              const msg = { id: change.doc.id, ...change.doc.data() };
              if (msg.reactions) {
                updateMessageReactions(msg.id, msg.reactions);
              }
            } else if (change.type === "removed") {
              const messageEl = document.querySelector(`[data-message-id="${change.doc.id}"]`);
              if (messageEl) {
                messageEl.style.animation = "fadeOut 0.3s ease";
                setTimeout(() => {
                  messageEl.remove();
                  // Check if container is now empty
                  const container = document.getElementById('messages');
                  if (container && container.children.length === 0) {
                    container.innerHTML = '<div class="empty-state"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm0 14H6l-2 2V4h16v12z"/></svg><p>No messages yet. Be the first to say something!</p></div>';
                  }
                }, 300);
              }
              renderedMessageIds.delete(change.doc.id);
            }
          });
        });
      }
    });
  
  console.log("✅ Subscribed to real-time message updates");
}

// Scroll button functionality with throttling for performance
const updateScrollButton = throttle(() => {
  const messagesContainer = document.getElementById("messages");
  const scrollBtn = document.getElementById("scrollToTop");
  
  if (!messagesContainer || !scrollBtn) return;
  
  const scrollTop = messagesContainer.scrollTop;
  if (scrollTop > 300) {
    scrollBtn.style.display = "flex";
  } else {
    scrollBtn.style.display = "none";
  }
}, 150); // Throttle to once every 150ms for better performance

function scrollToFirstMessage() {
  const messagesContainer = document.getElementById("messages");
  if (messagesContainer) {
    messagesContainer.scrollTo({ top: 0, behavior: "smooth" });
  }
}

/**
 * Delete all messages from Firestore
 */
async function deleteAllMessages() {
  try {
    console.log("🗑️ Starting automatic message deletion at midnight...");
    
    const snapshot = await db.collection('messages').get();
    const batch = db.batch();
    
    snapshot.docs.forEach((doc) => {
      batch.delete(doc.ref);
    });
    
    await batch.commit();
    
    // Clear local state
    renderedMessageIds.clear();
    
    // Clear UI
    const messagesContainer = document.getElementById('messages');
    if (messagesContainer) {
      messagesContainer.innerHTML = `
        <div class="empty-state">
          <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm0 14H6l-2 2V4h16v12z"/>
          </svg>
          <p>No messages yet. Be the first to say something!</p>
        </div>
      `;
    }
    
    console.log(`✅ Successfully deleted ${snapshot.size} messages at midnight`);
  } catch (err) {
    console.error("❌ Error deleting messages:", err);
  }
}

/**
 * Calculate milliseconds until next midnight
 */
function getMillisecondsUntilMidnight() {
  const now = new Date();
  const midnight = new Date();
  midnight.setHours(24, 0, 0, 0);
  return midnight - now;
}

/**
 * Schedule automatic message deletion at midnight
 */
function scheduleMidnightDeletion() {
  const msUntilMidnight = getMillisecondsUntilMidnight();
  
  console.log(`⏰ Message deletion scheduled in ${Math.round(msUntilMidnight / 1000 / 60)} minutes (at midnight)`);
  
  setTimeout(() => {
    deleteAllMessages();
    // Reschedule for next midnight
    scheduleMidnightDeletion();
  }, msUntilMidnight);
}

// Initialize midnight deletion scheduler when page loads
if (db) {
  scheduleMidnightDeletion();
}
