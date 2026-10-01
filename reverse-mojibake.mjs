import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const cp1252ToByte = {
  '€': 0x80, '‚': 0x82, 'ƒ': 0x83, '„': 0x84, '…': 0x85, '†': 0x86, '‡': 0x87,
  'ˆ': 0x88, '‰': 0x89, 'Š': 0x8A, '‹': 0x8B, 'Œ': 0x8C, 'Ž': 0x8E, '‘': 0x91,
  '’': 0x92, '“': 0x93, '”': 0x94, '•': 0x95, '–': 0x96, '—': 0x97, '˜': 0x98,
  '™': 0x99, 'š': 0x9A, '›': 0x9B, 'œ': 0x9C, 'ž': 0x9E, 'Ÿ': 0x9F
};

function reverseMojibake(text) {
  // If no mojibake is detected (e.g. no Ã or ð), skip to save time.
  // ð is 0xF0 encoded as Latin-1, which is common in emoji UTF-8.
  if (!text.includes('Ã') && !text.includes('ð') && !text.includes('â')) {
    return text;
  }
  
  const bytes = new Uint8Array(text.length);
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    const code = text.charCodeAt(i);
    
    if (code <= 0x7F) {
      bytes[i] = code;
    } else if (cp1252ToByte[char] !== undefined) {
      bytes[i] = cp1252ToByte[char];
    } else if (code <= 0xFF) {
      bytes[i] = code; // Latin-1 fallback
    } else {
      // If we see a character > 0xFF that isn't in cp1252ToByte, 
      // it might be an already clean UTF-8 char or something we can't reverse.
      // We return original text to avoid corrupting it.
      return text;
    }
  }
  
  const decoder = new TextDecoder('utf8', { fatal: true });
  try {
    const decoded = decoder.decode(bytes);
    return decoded;
  } catch (e) {
    // If it's not valid UTF-8 after reversing, it probably wasn't mojibake.
    return text;
  }
}

function walkDir(dir) {
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const fullPath = path.join(dir, file);
    if (fs.statSync(fullPath).isDirectory()) {
      if (file !== 'node_modules' && file !== '.next' && file !== '.git') {
        walkDir(fullPath);
      }
    } else {
      if (fullPath.endsWith('.ts') || fullPath.endsWith('.tsx') || fullPath.endsWith('.js') || fullPath.endsWith('.json') || fullPath.endsWith('.css') || fullPath.endsWith('.md')) {
        let content = fs.readFileSync(fullPath, 'utf8');
        const fixed = reverseMojibake(content);
        if (fixed !== content) {
          fs.writeFileSync(fullPath, fixed, 'utf8');
          console.log('Fixed mojibake in:', fullPath);
        }
      }
    }
  }
}

console.log('Starting mojibake reversal...');
walkDir(path.join(__dirname, 'apps'));
walkDir(path.join(__dirname, 'packages'));
console.log('Done!');
