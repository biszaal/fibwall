import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const contentDir = join(root, 'src', 'content');

const blocklist = JSON.parse(readFileSync(join(contentDir, 'blocklist.json'), 'utf8'));
const terms = [
  ...blocklist.safety,
  ...blocklist.sensitive,
  ...blocklist.spelling,
  ...blocklist.phrases,
];

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function findBlockedTerms(text) {
  const hits = [];
  for (const term of terms) {
    if (term.includes(' ')) {
      if (text.toLocaleLowerCase('en-GB').includes(term.toLocaleLowerCase('en-GB'))) {
        hits.push(term);
      }
      continue;
    }
    const pattern = new RegExp(`\\b${escapeRegExp(term)}\\b`, 'i');
    if (pattern.test(text)) hits.push(term);
  }
  return hits;
}

function fail(message) {
  console.error(message);
  process.exitCode = 1;
}

function assertMatcher() {
  const knife = findBlockedTerms('a kitchen knife');
  if (!knife.includes('knife')) fail('Matcher missed a knife');
  const safe = findBlockedTerms('a pencil case');
  if (safe.length > 0) fail(`Matcher flagged a safe object: ${safe.join(', ')}`);
  const nail = findBlockedTerms('Scratch it lightly with a fingernail.');
  if (nail.includes('nail')) fail('Matcher treated fingernail as a nail');
  const phrase = findBlockedTerms('Please leave the room with it');
  if (!phrase.includes('leave the room')) fail('Matcher missed a phrase');
}

function load(name) {
  return JSON.parse(readFileSync(join(contentDir, name), 'utf8'));
}

function checkText(label, text) {
  if (typeof text !== 'string' || text.trim().length === 0) {
    fail(`${label} is empty`);
    return;
  }
  const hits = findBlockedTerms(text);
  if (hits.length > 0) fail(`${label} matches blocked term: ${hits.join(', ')} — ${text}`);
}

function validate() {
  const objectsFile = load('objects.json');
  const interrogationFile = load('interrogation.json');
  const fetchFile = load('fetch.json');

  if (objectsFile.locale !== 'en-GB') fail('Objects locale must be en-GB');
  if (interrogationFile.locale !== 'en-GB') fail('Question-card locale must be en-GB');
  if (fetchFile.locale !== 'en-GB') fail('Fetch-card locale must be en-GB');

  const families = objectsFile.families ?? [];
  const objects = objectsFile.objects ?? [];
  const questions = interrogationFile.cards ?? [];
  const fetches = fetchFile.cards ?? [];
  const allowedTypes = new Set(['sound', 'touch', 'describe', 'read', 'use']);

  if (families.length < 8) fail(`Need at least 8 families, found ${families.length}`);
  if (objects.length < 300) fail(`Need at least 300 objects, found ${objects.length}`);
  if (questions.length < 120) fail(`Need at least 120 question cards, found ${questions.length}`);
  if (fetches.length < 60) fail(`Need at least 60 fetch cards, found ${fetches.length}`);

  const familyIds = new Set();
  for (const family of families) {
    checkText(`family ${family.id}`, family.label ?? '');
    if (familyIds.has(family.id)) fail(`Duplicate family id ${family.id}`);
    familyIds.add(family.id);
  }

  const objectIds = new Set();
  const objectNames = new Set();
  const perFamily = new Map();
  for (const item of objects) {
    if (objectIds.has(item.id)) fail(`Duplicate object id ${item.id}`);
    objectIds.add(item.id);
    const nameKey = String(item.name).toLocaleLowerCase('en-GB');
    if (objectNames.has(nameKey)) fail(`Duplicate object name ${item.name}`);
    objectNames.add(nameKey);
    if (!familyIds.has(item.familyId)) fail(`${item.id} has an unknown family`);
    checkText(item.id, item.name);
    perFamily.set(item.familyId, (perFamily.get(item.familyId) ?? 0) + 1);
  }
  for (const familyId of familyIds) {
    const count = perFamily.get(familyId) ?? 0;
    if (count < 5) fail(`Family ${familyId} has ${count} objects; need at least 5`);
  }

  const questionIds = new Set();
  const questionTexts = new Set();
  for (const card of questions) {
    if (questionIds.has(card.id)) fail(`Duplicate question id ${card.id}`);
    questionIds.add(card.id);
    if (!allowedTypes.has(card.type)) fail(`${card.id} has an unknown type`);
    const textKey = String(card.text).toLocaleLowerCase('en-GB');
    if (questionTexts.has(textKey)) fail(`Duplicate question: ${card.text}`);
    questionTexts.add(textKey);
    checkText(card.id, card.text);
  }

  const fetchIds = new Set();
  const fetchTexts = new Set();
  for (const card of fetches) {
    if (fetchIds.has(card.id)) fail(`Duplicate fetch id ${card.id}`);
    fetchIds.add(card.id);
    const textKey = String(card.text).toLocaleLowerCase('en-GB');
    if (fetchTexts.has(textKey)) fail(`Duplicate fetch card: ${card.text}`);
    fetchTexts.add(textKey);
    checkText(card.id, card.text);
  }
}

assertMatcher();
validate();
if (process.exitCode) {
  process.exit(process.exitCode);
}
console.log('Content checks passed');
