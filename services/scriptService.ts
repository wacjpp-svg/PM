import { CharacterStat, ReplacementRule } from "../types";

// Analyze text to find potential character names
export const analyzeCharacters = (text: string): CharacterStat[] => {
  const stats: Map<string, number> = new Map();
  
  // Regex: 
  // ^: Start of line
  // \s*: Optional whitespace
  // ([\u4e00-\u9fa5]{1,6}): Capture group 1 - Chinese characters (1-6 chars long)
  // [：:]: Followed by Chinese or English colon
  const regex = /^[\s]*([\u4e00-\u9fa5]{1,6})[\s]*[：:]/gm;
  
  let match;
  while ((match = regex.exec(text)) !== null) {
    const name = match[1];
    stats.set(name, (stats.get(name) || 0) + 1);
  }

  return Array.from(stats.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count); // Sort by frequency desc
};

// Perform the replacement
export const replaceScriptRoles = (text: string, rules: ReplacementRule[]): string => {
  let processed = text;
  
  rules.forEach(rule => {
    if (!rule.original || !rule.replacement) return;

    const { original, replacement } = rule;
    
    // Escape special regex chars in original name just in case
    const escapedOriginal = original.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

    // 1. Replace "Name:" with "NewName说"
    // Keep this anchored to start of line to specifically target dialogue speakers
    // Regex breakdown:
    // (^|\n): Start of string or new line
    // (\s*): Group 2 - Optional whitespace
    // ${escapedOriginal}: The name
    // (\s*[：:]): Group 3 - Optional whitespace and colon (We consume this)
    // Replacement: $1$2${replacement}说
    const speakRegex = new RegExp(`(^|\\n)(\\s*)${escapedOriginal}(\\s*[：:])`, 'g');
    processed = processed.replace(speakRegex, `$1$2${replacement}说`);

    // 2. Replace all remaining occurrences of "Name" globally
    // This catches names mentioned inside dialogue or stage directions
    // We do NOT use start-of-line anchor here
    const nameRegex = new RegExp(escapedOriginal, 'g');
    processed = processed.replace(nameRegex, replacement);
  });

  return processed;
};