function clamp(value, min = 0, max = 100) {
  return Math.min(Math.max(value, min), max);
}

function parseDate(value) {
  if (!value) {
    return null;
  }

  const date = new Date(`${value}T00:00:00`);

  return Number.isNaN(date.getTime()) ? null : date;
}

function daysBetween(start, end) {
  const startDate = parseDate(start);
  const endDate = parseDate(end);

  if (!startDate || !endDate) {
    return null;
  }

  return Math.max(
    0,
    Math.ceil((endDate - startDate) / (1000 * 60 * 60 * 24))
  );
}

export function calculateCostOverrun(project) {
  const estimated = Number(project?.estimated_cost || 0);
  const current = Number(project?.current_cost || estimated);

  if (estimated <= 0) {
    return {
      percentage: 0,
      score: 0,
      level: "normal",
    };
  }

  const percentage = ((current - estimated) / estimated) * 100;

  let score = 0;

  if (percentage <= 0) {
    score = 0;
  } else if (percentage <= 5) {
    score = percentage * 2;
  } else if (percentage <= 10) {
    score = 10 + (percentage - 5) * 4;
  } else if (percentage <= 20) {
    score = 30 + (percentage - 10) * 4;
  } else {
    score = 70 + (percentage - 20) * 1.5;
  }

  return {
    percentage: Number(percentage.toFixed(2)),
    score: Number(clamp(score).toFixed(2)),
    level:
      percentage <= 5
        ? "normal"
        : percentage <= 10
          ? "watch"
          : percentage <= 20
            ? "high"
            : "critical",
  };
}

export function calculateScheduleRisk(project) {
  const start = parseDate(project?.start_date);
  const expectedEnd = parseDate(project?.expected_end_date);
  const today = new Date();

  if (!start || !expectedEnd) {
    return {
      elapsedPercentage: 0,
      expectedProgress: 0,
      actualProgress: 0,
      variance: 0,
      score: 0,
      level: "normal",
      daysLate: 0,
    };
  }

  const totalDays = Math.max(
    1,
    daysBetween(project.start_date, project.expected_end_date)
  );

  const elapsedDays = Math.max(
    0,
    Math.ceil((today - start) / (1000 * 60 * 60 * 24))
  );

  const elapsedPercentage = clamp(
    (elapsedDays / totalDays) * 100
  );

  const updates = Array.isArray(project.updates)
    ? project.updates
    : [];

  const latestUpdate =
    updates.length > 0
      ? [...updates].sort(
          (a, b) =>
            new Date(`${b.update_date}T00:00:00`) -
            new Date(`${a.update_date}T00:00:00`)
        )[0]
      : null;

  const actualProgress = clamp(
    Number(latestUpdate?.progress_percentage || 0)
  );

  const variance = elapsedPercentage - actualProgress;

  let score = 0;

  if (variance <= 5) {
    score = 0;
  } else if (variance <= 15) {
    score = (variance - 5) * 2;
  } else if (variance <= 30) {
    score = 20 + (variance - 15) * 2.67;
  } else {
    score = 60 + (variance - 30) * 1.33;
  }

  const daysLate =
    today > expectedEnd
      ? Math.ceil(
          (today - expectedEnd) /
            (1000 * 60 * 60 * 24)
        )
      : 0;

  if (daysLate > 0) {
    score += Math.min(daysLate * 1.5, 30);
  }

  score = clamp(score);

  return {
    elapsedPercentage: Number(elapsedPercentage.toFixed(2)),
    expectedProgress: Number(elapsedPercentage.toFixed(2)),
    actualProgress: Number(actualProgress.toFixed(2)),
    variance: Number(variance.toFixed(2)),
    score: Number(score.toFixed(2)),
    level:
      score < 20
        ? "normal"
        : score < 50
          ? "watch"
          : score < 75
            ? "high"
            : "critical",
    daysLate,
  };
}

export function calculateUpdatePatternRisk(updates = []) {
  if (!Array.isArray(updates) || updates.length < 2) {
    return {
      score: 0,
      level: "normal",
      reasons: [],
    };
  }

  const sorted = [...updates].sort(
    (a, b) =>
      new Date(`${a.update_date}T00:00:00`) -
      new Date(`${b.update_date}T00:00:00`)
  );

  const reasons = [];
  let score = 0;

  const costs = sorted.map((update) =>
    Number(update.current_cost || 0)
  );

  const progresses = sorted.map((update) =>
    Number(update.progress_percentage || 0)
  );

  for (let i = 1; i < sorted.length; i += 1) {
    const previous = sorted[i - 1];
    const current = sorted[i];

    const previousCost = Number(
      previous.current_cost || 0
    );

    const currentCost = Number(
      current.current_cost || 0
    );

    const previousProgress = Number(
      previous.progress_percentage || 0
    );

    const currentProgress = Number(
      current.progress_percentage || 0
    );

    /*
     * COST INCREASE
     */
    if (previousCost > 0) {
      const costIncrease =
        ((currentCost - previousCost) /
          previousCost) *
        100;

      if (costIncrease >= 20) {
        score += 20;

        reasons.push(
          `Cost increased by ${costIncrease.toFixed(
            1
          )}% between project updates.`
        );
      }
    }

    /*
     * PROGRESS REGRESSION
     */
    if (currentProgress < previousProgress) {
      const regression =
        previousProgress -
        currentProgress;

      score += Math.min(
        35,
        regression * 2
      );

      reasons.push(
        `Recorded progress decreased from ${previousProgress}% to ${currentProgress}%.`
      );
    }

    /*
     * NO PROGRESS
     */
    if (
      currentProgress === previousProgress &&
      currentProgress < 100
    ) {
      score += 8;

      reasons.push(
        `No progress change was recorded between updates at ${currentProgress}%.`
      );
    }

    /*
     * COST INCREASE + PROGRESS DECREASE
     */
    if (
      currentCost > previousCost &&
      currentProgress < previousProgress
    ) {
      score += 25;

      reasons.push(
        "Cost increased while recorded project progress decreased."
      );
    }
  }

  /*
   * OVERALL COST GROWTH
   */
  const firstCost = costs[0];
  const lastCost =
    costs[costs.length - 1];

  if (
    firstCost > 0 &&
    lastCost > firstCost
  ) {
    const totalIncrease =
      ((lastCost - firstCost) /
        firstCost) *
      100;

    if (totalIncrease >= 30) {
      score += 20;

      reasons.push(
        `Total recorded cost increased by ${totalIncrease.toFixed(
          1
        )}% across the update history.`
      );
    }
  }

  /*
   * REMOVE DUPLICATE REASONS
   */
  const uniqueReasons = [
    ...new Set(reasons),
  ];

  score = Math.min(
    100,
    Math.max(0, score)
  );

  return {
    score: Number(score.toFixed(2)),

    level:
      score < 20
        ? "normal"
        : score < 50
          ? "watch"
          : score < 75
            ? "high"
            : "critical",

    reasons: uniqueReasons,
  };
}

export function calculateOverallRisk({
  costScore = 0,
  delayScore = 0,
  unusualPatternScore = 0,
  duplicateScore = 0,
}) {
  const weightedScore =
    Number(costScore) * 0.3 +
    Number(delayScore) * 0.3 +
    Number(unusualPatternScore) * 0.2 +
    Number(duplicateScore) * 0.2;

  const score = Number(
    clamp(weightedScore).toFixed(2)
  );

  let level = "low";

  if (score >= 80) {
    level = "critical";
  } else if (score >= 60) {
    level = "high";
  } else if (score >= 30) {
    level = "medium";
  }

  return {
    score,
    level,
  };
}

export function calculateDuplicateRiskScore(
  similarityScore
) {
  const similarity = Number(
    similarityScore || 0
  );

  if (similarity < 55) {
    return 0;
  }

  if (similarity < 70) {
    return 40;
  }

  if (similarity < 85) {
    return 65;
  }

  if (similarity < 95) {
    return 85;
  }

  return 100;
}

export function calculateProjectRisk(
  project,
  duplicateScore = 0
) {
  const cost = calculateCostOverrun(
    project
  );

  const schedule =
    calculateScheduleRisk(project);

  const unusual =
    calculateUpdatePatternRisk(
      project?.updates || []
    );

  const duplicateRisk =
    calculateDuplicateRiskScore(
      duplicateScore
    );

  const overall =
    calculateOverallRisk({
      costScore: cost.score,
      delayScore: schedule.score,
      unusualPatternScore:
        unusual.score,
      duplicateScore: duplicateRisk,
    });

  return {
    cost,
    schedule,
    unusual,

    duplicate: {
      score: duplicateRisk,
      similarity:
        Number(duplicateScore || 0),
    },

    overall,
  };
}