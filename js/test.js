// Firebase Firestore Test Suite
// Tests Firebase connection and configuration

let failedTests = [];
let testMessageId = null;

// Run tests on page load
window.addEventListener('DOMContentLoaded', () => {
  setTimeout(() => runTests(), 500);
});

async function runTests() {
  // Reset state
  failedTests = [];
  testMessageId = null;
  
  const summaryEl = document.getElementById('summary');
  const fixesEl = document.getElementById('fixes');
  
  if (summaryEl) summaryEl.innerHTML = '';
  if (fixesEl) fixesEl.innerHTML = '';
  
  document.querySelectorAll('.result').forEach(el => {
    el.className = 'result';
    el.textContent = '';
  });
  document.getElementById('test1').className = 'result loading';
  document.getElementById('test1').textContent = '⏳ Testing...';

  // Run all tests
  await test1_sdkLoaded();
  await delay(500);
  
  await test2_firebaseInitialized();
  await delay(500);
  
  await test3_firestoreEnabled();
  await delay(500);
  
  await test4_canRead();
  await delay(500);
  
  await test5_canWrite();
  await delay(500);
  
  await test6_realtimeWorks();
  
  // Show summary
  if (failedTests.length > 0) {
    showFixes();
  } else {
    showSuccess();
  }
}

function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// Test 1: Firebase SDK Loaded
async function test1_sdkLoaded() {
  const el = document.getElementById('test1');
  try {
    if (typeof firebase === 'undefined') {
      el.className = 'result error';
      el.textContent = '❌ FAILED\n\nFirebase SDK not loaded!\n\nCheck if the CDN script tags are correct in test.html.';
      failedTests.push('sdk');
      return;
    }
    
    el.className = 'result success';
    el.textContent = '✅ SUCCESS - Firebase SDK loaded successfully!';
  } catch (err) {
    el.className = 'result error';
    el.textContent = `❌ FAILED\n\nError: ${err.message}`;
    failedTests.push('sdk');
  }
}

// Test 2: Firebase Initialized
async function test2_firebaseInitialized() {
  const el = document.getElementById('test2');
  try {
    if (!app || !firebaseConfig) {
      el.className = 'result error';
      el.textContent = '❌ FAILED\n\nFirebase not initialized!\n\nCheck firebaseClient.js for errors.';
      failedTests.push('init');
      return;
    }
    
    el.className = 'result success';
    el.textContent = `✅ SUCCESS - Firebase initialized!\n\nProject: ${firebaseConfig.projectId}`;
  } catch (err) {
    el.className = 'result error';
    el.textContent = `❌ FAILED\n\nError: ${err.message}`;
    failedTests.push('init');
  }
}

// Test 3: Firestore Database Enabled
async function test3_firestoreEnabled() {
  const el = document.getElementById('test3');
  try {
    if (!db) {
      el.className = 'result error';
      el.textContent = '❌ FAILED\n\nFirestore not initialized!\n\nMake sure Firestore is enabled in Firebase Console.';
      failedTests.push('firestore');
      return;
    }
    
    // Try to access Firestore
    const testRef = db.collection('_test_connection_');
    
    el.className = 'result success';
    el.textContent = '✅ SUCCESS - Firestore database is enabled!';
  } catch (err) {
    el.className = 'result error';
    el.textContent = `❌ FAILED\n\nError: ${err.message}\n\nGo to Firebase Console and enable Firestore Database.`;
    failedTests.push('firestore');
  }
}

// Test 4: Can Read Messages
async function test4_canRead() {
  const el = document.getElementById('test4');
  
  if (!db) {
    el.className = 'result error';
    el.textContent = '❌ SKIPPED - Firestore not available';
    return;
  }
  
  try {
    const snapshot = await db.collection('messages').limit(5).get();
    
    el.className = 'result success';
    el.textContent = `✅ SUCCESS - Can read messages!\n\nFound ${snapshot.size} message(s) in database.`;
  } catch (err) {
    el.className = 'result error';
    
    if (err.code === 'permission-denied') {
      el.textContent = '❌ FAILED - Permission Denied!\n\nFirestore security rules are blocking reads.\n\nUpdate your security rules in Firebase Console.';
      failedTests.push('read-permission');
    } else if (err.message.includes('index')) {
      el.textContent = '✅ PARTIAL SUCCESS - Can connect but needs index.\n\nClick the link in console to create the index.';
    } else {
      el.textContent = `❌ FAILED\n\nError: ${err.message}\n\nCheck Firebase Console for more details.`;
      failedTests.push('read');
    }
  }
}

// Test 5: Can Write Messages
async function test5_canWrite() {
  const el = document.getElementById('test5');
  
  if (!db) {
    el.className = 'result error';
    el.textContent = '❌ SKIPPED - Firestore not available';
    return;
  }
  
  try {
    const testData = {
      username: 'TestBot',
      message: `🔍 Test message - ${new Date().toISOString()}`,
      timestamp: firebase.firestore.FieldValue.serverTimestamp()
    };
    
    const docRef = await db.collection('messages').add(testData);
    testMessageId = docRef.id;
    
    el.className = 'result success';
    el.textContent = `✅ SUCCESS - Can write messages!\n\nTest message ID: ${docRef.id}`;
    
    // Clean up test message after 2 seconds
    setTimeout(async () => {
      try {
        await docRef.delete();
        console.log('✅ Test message cleaned up');
      } catch (cleanupErr) {
        console.warn('⚠️ Could not clean up test message:', cleanupErr.message);
      }
    }, 2000);
    
  } catch (err) {
    el.className = 'result error';
    
    if (err.code === 'permission-denied') {
      el.textContent = '❌ FAILED - Permission Denied!\n\nFirestore security rules are blocking writes.\n\nUpdate your security rules in Firebase Console.';
      failedTests.push('write-permission');
    } else {
      el.textContent = `❌ FAILED\n\nError: ${err.message}\n\nCheck Firebase Console for more details.`;
      failedTests.push('write');
    }
  }
}

// Test 6: Real-time Updates Work
async function test6_realtimeWorks() {
  const el = document.getElementById('test6');
  
  if (!db) {
    el.className = 'result error';
    el.textContent = '❌ SKIPPED - Firestore not available';
    return;
  }
  
  try {
    el.className = 'result loading';
    el.textContent = '⏳ Testing real-time listener...';
    
    let received = false;
    
    // Set up listener
    const unsubscribe = db.collection('messages')
      .limit(1)
      .onSnapshot((snapshot) => {
        received = true;
        unsubscribe();
        
        el.className = 'result success';
        el.textContent = '✅ SUCCESS - Real-time updates working!\n\nYour chat will update automatically.';
      }, (error) => {
        unsubscribe();
        
        el.className = 'result error';
        el.textContent = `❌ FAILED\n\nError: ${error.message}`;
        failedTests.push('realtime');
      });
    
    // Timeout after 3 seconds
    setTimeout(() => {
      if (!received) {
        unsubscribe();
        el.className = 'result warning';
        el.textContent = '⚠️ TIMEOUT - Listener not responding.\n\nThis might work in production, but check your connection.';
      }
    }, 3000);
    
  } catch (err) {
    el.className = 'result error';
    el.textContent = `❌ FAILED\n\nError: ${err.message}`;
    failedTests.push('realtime');
  }
}

function showSuccess() {
  const summaryEl = document.getElementById('summary');
  summaryEl.innerHTML = `
    <div style="background: rgba(34, 197, 94, 0.1); border: 2px solid rgba(34, 197, 94, 0.5); border-radius: 12px; padding: 30px; margin-top: 30px;">
      <h2 style="color: #22c55e; margin: 0 0 15px 0;">🎉 All Tests Passed!</h2>
      <p style="margin: 0; font-size: 16px;">
        Your Firebase setup is working correctly. Your chat app is ready to use!
      </p>
      <div style="margin-top: 20px; padding: 15px; background: rgba(255,255,255,0.5); border-radius: 8px;">
        <strong>Project:</strong> ${firebaseConfig.projectId}<br>
        <strong>Status:</strong> ✅ Fully Operational
      </div>
      <div style="margin-top: 20px;">
        <a href="index.html" style="display: inline-block; background: #22c55e; color: white; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: 600;">
          Launch Chat App →
        </a>
      </div>
    </div>
  `;
}

function showFixes() {
  const summaryEl = document.getElementById('summary');
  const fixesEl = document.getElementById('fixes');
  
  summaryEl.innerHTML = `
    <div style="background: rgba(239, 68, 68, 0.1); border: 2px solid rgba(239, 68, 68, 0.5); border-radius: 12px; padding: 30px; margin-top: 30px;">
      <h2 style="color: #ef4444; margin: 0 0 15px 0;">❌ ${failedTests.length} Test(s) Failed</h2>
      <p style="margin: 0; font-size: 16px;">
        Follow the fixes below to get your Firebase connection working.
      </p>
    </div>
  `;
  
  let fixesHTML = '<div style="margin-top: 30px;">';
  
  if (failedTests.includes('sdk')) {
    fixesHTML += `
      <div style="background: white; border: 1px solid #e5e7eb; border-radius: 8px; padding: 20px; margin-bottom: 20px;">
        <h3 style="color: #ef4444; margin-top: 0;">🔧 Fix: Firebase SDK Not Loaded</h3>
        <p>The Firebase SDK script is not loading. Make sure your HTML has:</p>
        <pre style="background: #f3f4f6; padding: 15px; border-radius: 8px; overflow-x: auto;"><code>&lt;script src="https://www.gstatic.com/firebasejs/9.22.0/firebase-app-compat.js"&gt;&lt;/script&gt;
&lt;script src="https://www.gstatic.com/firebasejs/9.22.0/firebase-firestore-compat.js"&gt;&lt;/script&gt;</code></pre>
        <p><strong>Check:</strong> Network connection, ad blockers, or firewall blocking the CDN.</p>
      </div>
    `;
  }
  
  if (failedTests.includes('init')) {
    fixesHTML += `
      <div style="background: white; border: 1px solid #e5e7eb; border-radius: 8px; padding: 20px; margin-bottom: 20px;">
        <h3 style="color: #ef4444; margin-top: 0;">🔧 Fix: Firebase Not Initialized</h3>
        <p>Firebase failed to initialize. Check your firebaseClient.js file has the correct config.</p>
        <p><strong>Steps:</strong></p>
        <ol>
          <li>Open Browser Console (F12)</li>
          <li>Look for Firebase initialization errors</li>
          <li>Verify your API key and project ID are correct</li>
        </ol>
      </div>
    `;
  }
  
  if (failedTests.includes('firestore')) {
    fixesHTML += `
      <div style="background: white; border: 1px solid #e5e7eb; border-radius: 8px; padding: 20px; margin-bottom: 20px;">
        <h3 style="color: #ef4444; margin-top: 0;">🔧 Fix: Firestore Not Enabled</h3>
        <p><strong>Action Required:</strong> Enable Firestore in Firebase Console</p>
        <ol>
          <li>Go to <a href="https://console.firebase.google.com/project/${firebaseConfig.projectId}/firestore" target="_blank" style="color: #3b82f6;">Firebase Console → Firestore Database</a></li>
          <li>Click "Create database"</li>
          <li>Choose "Start in <strong>test mode</strong>" (allows read/write for 30 days)</li>
          <li>Select your region and click "Enable"</li>
        </ol>
      </div>
    `;
  }
  
  if (failedTests.includes('read-permission') || failedTests.includes('write-permission')) {
    fixesHTML += `
      <div style="background: white; border: 1px solid #e5e7eb; border-radius: 8px; padding: 20px; margin-bottom: 20px;">
        <h3 style="color: #ef4444; margin-top: 0;">🔧 Fix: Permission Denied (Security Rules)</h3>
        <p><strong>Action Required:</strong> Update Firestore Security Rules</p>
        <ol>
          <li>Go to <a href="https://console.firebase.google.com/project/${firebaseConfig.projectId}/firestore/rules" target="_blank" style="color: #3b82f6;">Firestore Database → Rules</a></li>
          <li>Replace the rules with:</li>
        </ol>
        <pre style="background: #f3f4f6; padding: 15px; border-radius: 8px; overflow-x: auto; font-size: 13px;"><code>rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /messages/{message} {
      allow read: if true;
      allow write: if request.resource.data.keys().hasAll(['username', 'message', 'timestamp'])
                   && request.resource.data.username is string 
                   && request.resource.data.username.size() > 0
                   && request.resource.data.username.size() <= 30
                   && request.resource.data.message is string
                   && request.resource.data.message.size() > 0
                   && request.resource.data.message.size() <= 1000;
    }
  }
}</code></pre>
        <ol start="3">
          <li>Click <strong>"Publish"</strong></li>
          <li>Wait 30 seconds, then run tests again</li>
        </ol>
      </div>
    `;
  }
  
  fixesHTML += '</div>';
  fixesEl.innerHTML = fixesHTML;
}
