export interface Plant {
  id: number;
  name: string;
  species: string | null;
  description: string | null;
  imagePath: string | null;
  createdAt: string;
}

export interface JournalEntry {
  id: number;
  plantId: number;
  note: string;
  createdAt: string;
  plantName?: string;
  plantSpecies?: string;
  images: string[];
}

export interface PlantWithEntries extends Plant {
  entries: JournalEntry[];
}
