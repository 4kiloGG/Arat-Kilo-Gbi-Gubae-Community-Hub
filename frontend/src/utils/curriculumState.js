export function updateExpandedPlans(expandedPlanIds, planId, isExpanded) {
    if (isExpanded) {
        return expandedPlanIds.includes(planId) ? expandedPlanIds : [...expandedPlanIds, planId];
    }
    return expandedPlanIds.filter((expandedId) => expandedId !== planId);
}
