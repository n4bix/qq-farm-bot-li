"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.autoResearchRecipes = autoResearchRecipes;
const PER_ROUND = 2;
const MAX_TRIALS = 3;
const MAX_INGREDIENTS = 4;
const validId = (id) => Number.isSafeInteger(id) && id > 0 && id <= 2147483647;
const key = (ids) => [...ids].sort((a, b) => a - b).join(',');
const idsOf = (ids) => Array.isArray(ids) ? [...new Set(ids.map(Number).filter(validId))] : [];
// 菜谱目录是候选池，不是正确答案。只保留明确匹配项，下一轮补入没试过的食材。
function nextTrial(recipe, history) {
    const previous = idsOf(recipe.trialProgress?.ingredientIds);
    const rejected = (ids) => history.failed.some(attempt => key(attempt) === key(ids));
    if (history.known && !rejected(history.known))
        return history.known;
    if (previous.length && previous.length <= MAX_INGREDIENTS && !rejected(previous))
        return previous;
    if (history.known || history.failed.length >= MAX_TRIALS)
        return [];
    const used = new Set(history.failed.flat());
    const fresh = idsOf(recipe.ingredients).filter(id => !used.has(id));
    const next = [...history.matches, ...fresh].slice(0, MAX_INGREDIENTS);
    return rejected(next) ? [] : next;
}
async function autoResearchRecipes(snapshot, auto, guard, operate) {
    const quiet = (detail) => ({ changed: false, detail });
    if (snapshot.recipeError)
        return quiet('未读到菜谱进度，稍后再试');
    const recipes = snapshot.recipes || [];
    if (recipes.some((r) => r.status === 4 || r.researchRemainingSec > 0))
        return quiet('已有菜品研发中，不再试做或购买提示');
    // 两个名额轮转使用，缺报价或暂时买不起的高等级菜不能一直挡住其他菜。
    const lastTrial = (r) => guard.getTrials(r.recipeId)?.lastTrialAt ?? 0;
    const candidates = recipes.filter((r) => r.canResearch && !r.isSide && r.status === 1 && validId(r.recipeId))
        .sort((a, b) => lastTrial(a) - lastTrial(b) ||
        b.level - a.level || b.proficiency - a.proficiency || a.recipeId - b.recipeId);
    if (!candidates.length)
        return quiet('暂无可研发菜谱');
    const details = [];
    let attempts = 0;
    for (const recipe of candidates) {
        if (attempts >= PER_ROUND)
            break;
        const { recipeId, name, trialProgress } = recipe;
        const hintKey = `hint:${recipeId}`;
        const researchKey = `research:${recipeId}`;
        if (guard.isPending(hintKey) || guard.isPending(researchKey)) {
            details.push(`${name}：有待核对记录`);
            continue;
        }
        let history = guard.getTrials(recipeId) ?? { failed: [], matches: [] };
        let ingredientIds = nextTrial(recipe, history);
        const last = idsOf(trialProgress?.ingredientIds);
        // 提示与扣费由 guard 一起落盘，旧快照或重启不会再次购买同一提示。
        if (!history.known && trialProgress?.canReveal === true && auto.restaurant_auto_reveal_hint === true &&
            (!last.length || history.failed.some(attempt => key(attempt) === key(last)))) {
            const hint = await guard.perform({
                key: hintKey, label: `查看配方：${name}`, amount: 0, currency: 1034,
            }, () => operate('revealRecipe', { recipeId }));
            if (hint) {
                history = guard.getTrials(recipeId);
                ingredientIds = nextTrial(recipe, history);
                details.push(`${name}：已查看配方`);
            }
        }
        if (!ingredientIds.length) {
            details.push(`${name}：没有新的试配组合，请核对配方或提示权限`);
            continue;
        }
        attempts++;
        const { trialResult } = await operate('trial', { recipeId, ingredientIds });
        history.lastTrialAt = Date.now();
        if (!trialResult.matched) {
            const matched = new Set((trialResult.slots || []).filter((slot) => slot.match === true)
                .map((slot) => Number(slot.ingredient_id)));
            history.matches = ingredientIds.filter(id => matched.has(id));
            history.failed.push(ingredientIds);
            guard.saveTrials(recipeId, history);
            details.push(`${name}：试做未匹配，已记录该组合`);
            continue;
        }
        history.known = ingredientIds;
        guard.saveTrials(recipeId, history);
        const cost = trialResult.researchCost;
        if (Number(cost?.id) !== 1034 || !Object.hasOwn(cost, 'count') || !/^\d+$/.test(String(cost.count)) ||
            !Number.isSafeInteger(Number(cost.count))) {
            details.push(`${name}：没有有效的美食金币报价`);
            continue;
        }
        const done = await guard.perform({
            key: researchKey, label: `研发${name}`, currency: 1034, amount: Number(cost.count),
        }, () => operate('research', { recipeId }));
        if (done) {
            details.push(`研发${name}(Lv.${recipe.level})`);
            break;
        }
        details.push(`${name}：余额、预算或消费保护限制`);
    }
    return { changed: attempts > 0, detail: details.join('；') };
}
//# sourceMappingURL=auto-recipes.js.map