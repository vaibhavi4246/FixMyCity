export interface Location {
  lat: number | null;
  lng: number | null;
}

export interface IssueShort {
  id: string;
  issue_type: string;
  description: string;
  location: Location;
  status: string;
  embedding?: number[];
  upvotes: number;
}

// Compute cosine similarity between two numeric vectors
export function cosineSimilarity(vecA: number[], vecB: number[]): number {
  if (
    !vecA ||
    !vecB ||
    vecA.length === 0 ||
    vecB.length === 0 ||
    vecA.length !== vecB.length
  ) {
    return 0;
  }
  let dotProduct = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < vecA.length; i++) {
    dotProduct += vecA[i] * vecB[i];
    normA += vecA[i] * vecA[i];
    normB += vecB[i] * vecB[i];
  }
  if (normA === 0 || normB === 0) {
    return 0;
  }
  return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
}

// Haversine distance formula to compute distance in meters between two coordinates
export function haversineDistance(locA: Location, locB: Location): number {
  if (
    !locA ||
    !locB ||
    locA.lat == null ||
    locA.lng == null ||
    locB.lat == null ||
    locB.lng == null
  ) {
    return Infinity;
  }

  const R = 6371e3; // Earth's radius in meters
  const phi1 = (locA.lat * Math.PI) / 180;
  const phi2 = (locB.lat * Math.PI) / 180;
  const deltaPhi = ((locB.lat - locA.lat) * Math.PI) / 180;
  const deltaLambda = ((locB.lng - locA.lng) * Math.PI) / 180;

  const a =
    Math.sin(deltaPhi / 2) * Math.sin(deltaPhi / 2) +
    Math.cos(phi1) *
      Math.cos(phi2) *
      Math.sin(deltaLambda / 2) *
      Math.sin(deltaLambda / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c; // Distance in meters
}

export interface DuplicateCandidate {
  issue: IssueShort;
  distanceMeters: number;
  similarity: number;
}

// Finds possible duplicates based on geo-proximity (< 150m) and text semantic embedding similarity (> 0.86)
export function findPossibleDuplicates(
  newEmbedding: number[],
  newLocation: Location,
  openIssues: IssueShort[],
  options = { radiusMeters: 150, similarityThreshold: 0.86 },
): DuplicateCandidate[] {
  if (
    !newEmbedding ||
    newEmbedding.length === 0 ||
    !newLocation ||
    newLocation.lat == null ||
    newLocation.lng == null
  ) {
    return [];
  }

  const candidates: DuplicateCandidate[] = [];

  for (const issue of openIssues) {
    // Exclude resolved issues from duplicate considerations
    if (issue.status === "Resolved") continue;
    if (
      !issue.location ||
      issue.location.lat == null ||
      issue.location.lng == null
    )
      continue;

    // 1. Check distance
    const dist = haversineDistance(newLocation, issue.location);
    if (dist > options.radiusMeters) continue;

    // 2. Check semantic similarity of description/embedding
    if (issue.embedding && issue.embedding.length > 0) {
      const similarity = cosineSimilarity(newEmbedding, issue.embedding);
      if (similarity >= options.similarityThreshold) {
        candidates.push({
          issue,
          distanceMeters: Math.round(dist),
          similarity: Number(similarity.toFixed(4)),
        });
      }
    }
  }

  // Sort by similarity descending, then distance ascending
  return candidates.sort(
    (a, b) =>
      b.similarity - a.similarity || a.distanceMeters - b.distanceMeters,
  );
}
