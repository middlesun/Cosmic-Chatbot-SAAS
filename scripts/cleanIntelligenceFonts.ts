import fs from 'fs';
import path from 'path';

function walkDir(dir: string, fileList: string[] = []) {
  if (!fs.existsSync(dir)) return fileList;
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const filePath = path.join(dir, file);
    const stat = fs.statSync(filePath);
    if (stat.isDirectory()) {
      walkDir(filePath, fileList);
    } else if (filePath.endsWith('.tsx') || filePath.endsWith('.ts')) {
      fileList.push(filePath);
    }
  }
  return fileList;
}

const targetDir = path.join(process.cwd(), 'components/app/intelligence');
const files = walkDir(targetDir);
let updatedCount = 0;

for (const file of files) {
  let content = fs.readFileSync(file, 'utf8');
  let changed = false;

  if (content.includes('JetBrains_Mono') || content.includes('JetBrains Mono') || content.includes('IBM_Plex_Mono')) {
    content = content.replace(/font-\['JetBrains_Mono',monospace\]/g, "font-['Plus_Jakarta_Sans',sans-serif] tabular-nums");
    content = content.replace(/font-\['JetBrains_Mono'\]/g, "font-['Plus_Jakarta_Sans',sans-serif]");
    content = content.replace(/fontFamily="JetBrains Mono, monospace"/g, 'fontFamily="Plus Jakarta Sans, sans-serif"');
    content = content.replace(/fontFamily="JetBrains Mono"/g, 'fontFamily="Plus Jakarta Sans, sans-serif"');
    content = content.replace(/JetBrains Mono/g, 'Plus Jakarta Sans');
    content = content.replace(/IBM_Plex_Mono/g, 'Plus_Jakarta_Sans');
    changed = true;
  }

  if (content.includes('font-mono')) {
    content = content.replace(/font-mono/g, 'font-["Plus_Jakarta_Sans",sans-serif] tabular-nums');
    changed = true;
  }

  if (changed) {
    fs.writeFileSync(file, content, 'utf8');
    updatedCount++;
    console.log(`Updated fonts in: ${path.relative(process.cwd(), file)}`);
  }
}

console.log(`Successfully cleaned fonts in ${updatedCount} intelligence files.`);
