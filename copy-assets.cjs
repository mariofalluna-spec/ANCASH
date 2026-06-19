const fs = require('fs');
const path = require('path');

function copyFolderSync(from, to) {
  if (!fs.existsSync(from)) return;
  fs.mkdirSync(to, { recursive: true });
  fs.readdirSync(from).forEach(element => {
    const stat = fs.lstatSync(path.join(from, element));
    if (stat.isFile()) {
      fs.copyFileSync(path.join(from, element), path.join(to, element));
    } else if (stat.isDirectory()) {
      copyFolderSync(path.join(from, element), path.join(to, element));
    }
  });
}

// Copy src/assets to dist/src/assets
try {
  copyFolderSync(
    path.join(__dirname, 'src', 'assets'),
    path.join(__dirname, 'dist', 'src', 'assets')
  );
  console.log('Static assets successfully copied to dist/src/assets!');
} catch (error) {
  console.error('Failed to copy assets:', error);
}
