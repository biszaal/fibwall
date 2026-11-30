import type { Catalog, ObjectItem, PromptCard } from '../game/types';
import fetchFile from './fetch.json';
import interrogationFile from './interrogation.json';
import objectsFile from './objects.json';

interface ObjectsFile {
  locale: string;
  families: { id: string; label: string }[];
  objects: ObjectItem[];
}

interface CardFile {
  locale: string;
  cards: PromptCard[];
}

const objects = objectsFile as ObjectsFile;
const questions = interrogationFile as CardFile;
const fetches = fetchFile as CardFile;

export function loadCatalog(): Catalog {
  return {
    objects: objects.objects,
    interrogation: questions.cards,
    fetch: fetches.cards,
  };
}

export function contentFamilies(): { id: string; label: string }[] {
  return objects.families;
}

export function objectsInFamily(familyId: string): ObjectItem[] {
  return objects.objects.filter((item) => item.familyId === familyId);
}
