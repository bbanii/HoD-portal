const fs = require('fs');
const path = require('path');

const svgTemplate = `<?xml version="1.0" encoding="UTF-8" standalone="no"?>
<svg xmlns="http://www.w3.org/2000/svg" width="SIZE" height="SIZE" viewBox="0 0 SIZE SIZE">
  <rect width="100%" height="100%" fill="#003366"/>
  <circle cx="50%" cy="50%" r="40%" fill="#FFCC00"/>
  <text x="50%" y="50%" font-family="Arial" font-weight="bold" font-size="SIZE/3" fill="#003366" text-anchor="middle" dominant-baseline="middle">HoD</text>
</svg>`;

const sizes = [72, 96, 128, 144, 152, 192, 384, 512];

sizes.forEach(size => {
  const svg = svgTemplate
    .replaceAll('SIZE', size)
    .replace('SIZE/3', Math.floor(size/3)); // Fix the font size calculation

  const fileName = path.join(__dirname, `icon-${size}x${size}.svg`);
  fs.writeFileSync(fileName, svg, 'utf8');
  console.log(`Created icon: ${fileName}`);
});