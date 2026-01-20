const fs = require('fs');
const path = require('path');

// Check audio storage directories
function checkAudioStorage() {
  console.log('Checking audio storage directories...\n');
  
  // Base directory for audio storage
  const baseDir = path.join(__dirname, 'voice_clips');
  console.log('Base audio directory:', baseDir);
  
  // Check if base directory exists
  if (!fs.existsSync(baseDir)) {
    console.log('Base directory does not exist');
    return;
  }
  
  // List contents of base directory
  const baseContents = fs.readdirSync(baseDir);
  console.log('Base directory contents:', baseContents);
  
  // Check users directory
  const usersDir = path.join(baseDir, 'users');
  console.log('\nUsers directory:', usersDir);
  
  if (fs.existsSync(usersDir)) {
    const userFolders = fs.readdirSync(usersDir);
    console.log('User folders:', userFolders);
    
    // Check each user folder
    userFolders.forEach(userFolder => {
      const userPath = path.join(usersDir, userFolder);
      const stats = fs.statSync(userPath);
      
      if (stats.isDirectory()) {
        console.log(`\nChecking user folder: ${userFolder}`);
        const userFiles = fs.readdirSync(userPath);
        console.log(`Files in ${userFolder}:`, userFiles);
        
        // Show details of each file
        userFiles.forEach(file => {
          const filePath = path.join(userPath, file);
          const fileStats = fs.statSync(filePath);
          console.log(`  ${file} - ${fileStats.size} bytes, modified: ${fileStats.mtime}`);
        });
      }
    });
  } else {
    console.log('Users directory does not exist');
  }
  
  // Check trash directory
  const trashDir = path.join(baseDir, 'trash');
  console.log('\nTrash directory:', trashDir);
  
  if (fs.existsSync(trashDir)) {
    const trashContents = fs.readdirSync(trashDir);
    console.log('Trash contents:', trashContents);
  } else {
    console.log('Trash directory does not exist');
  }
}

// Run the check
checkAudioStorage();