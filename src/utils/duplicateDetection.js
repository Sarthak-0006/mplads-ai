function normalizeText(value) {
  return String(value || "")
    .toLowerCase()
    .trim()
    .replace(/[^\w\s]/g, "")
    .replace(/\s+/g, " ");
}

function textSimilarity(a, b) {
  const first = normalizeText(a);
  const second = normalizeText(b);

  if (!first || !second) {
    return 0;
  }

  if (first === second) {
    return 100;
  }

  const firstWords = new Set(first.split(" "));
  const secondWords = new Set(second.split(" "));

  const intersection = [...firstWords].filter(
    (word) => secondWords.has(word)
  );

  const union = new Set([
    ...firstWords,
    ...secondWords,
  ]);

  if (union.size === 0) {
    return 0;
  }

  return (intersection.length / union.size) * 100;
}

function numericSimilarity(a, b) {
  const first = Number(a || 0);
  const second = Number(b || 0);

  if (first <= 0 || second <= 0) {
    return 0;
  }

  const difference = Math.abs(first - second);
  const average = (first + second) / 2;

  return Math.max(
    0,
    100 - (difference / average) * 100
  );
}

export function calculateDuplicateScore(
  project,
  candidate
) {
  const nameScore = textSimilarity(
    project.name,
    candidate.name
  );

  const locationScore = textSimilarity(
    project.location,
    candidate.location
  );

  const typeScore = textSimilarity(
    project.type,
    candidate.type
  );

  const contractorScore = textSimilarity(
    project.contractor_name,
    candidate.contractor_name
  );

  const costScore = numericSimilarity(
    project.estimated_cost,
    candidate.estimated_cost
  );

  /*
   * Weighted candidate score.
   *
   * Project name and location are more important
   * than contractor/cost by themselves.
   */
  const score =
    nameScore * 0.30 +
    locationScore * 0.25 +
    typeScore * 0.15 +
    contractorScore * 0.10 +
    costScore * 0.20;

  return {
    score: Number(
      Math.min(100, score).toFixed(2)
    ),
    nameScore: Number(nameScore.toFixed(2)),
    locationScore: Number(
      locationScore.toFixed(2)
    ),
    typeScore: Number(typeScore.toFixed(2)),
    contractorScore: Number(
      contractorScore.toFixed(2)
    ),
    costScore: Number(costScore.toFixed(2)),
  };
}

export function findDuplicateCandidates(
  project,
  projects,
  threshold = 45
) {
  if (
    !project ||
    !Array.isArray(projects)
  ) {
    return [];
  }

  return projects
    .filter(
      (candidate) =>
        candidate.id !== project.id
    )
    .map((candidate) => {
      const similarity =
        calculateDuplicateScore(
          project,
          candidate
        );

      return {
        project: candidate,
        similarity,
      };
    })
    .filter(
      (candidate) =>
        candidate.similarity.score >= threshold
    )
    .sort(
      (a, b) =>
        b.similarity.score -
        a.similarity.score
    );
}