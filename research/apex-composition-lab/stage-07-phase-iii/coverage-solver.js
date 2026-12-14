'use strict';
(function attachCoverage(root) {
  function makeModel(source) {
    const familyById = new Map(source.capabilities.map(row => [row.id, row]));
    if (familyById.size !== source.capabilities.length || familyById.size > 30) {
      throw new RangeError('Expected at most 30 distinct capability families');
    }
    const visiting = new Set();
    const ordered = new Map();
    function addFamily(id) {
      if (ordered.has(id)) return;
      const family = familyById.get(id);
      if (!family || visiting.has(id)) throw new Error('Invalid capability prerequisites at ' + id);
      visiting.add(id);
      family.requires.forEach(addFamily);
      visiting.delete(id);
      const bit = 1 << ordered.size;
      ordered.set(id, {...family, bit, requiresMask: idsToMask(family.requires)});
    }
    function idsToMask(ids) {
      return ids.reduce((mask, id) => {
        if (!ordered.has(id)) throw new Error('Unknown capability: ' + id);
        return mask | ordered.get(id).bit;
      }, 0);
    }
    for (const id of familyById.keys()) addFamily(id);
    const families = [...ordered.values()];
    function closure(mask) {
      // Dependants appear after prerequisites. Reverse traversal visits every newly added bit.
      for (let index = families.length - 1; index >= 0; index--) {
        if (mask & families[index].bit) mask |= families[index].requiresMask;
      }
      return mask;
    }
    const eligible = source.behaviors.filter(row => row.projectable && ['C', 'D', 'E'].includes(row.class) && row.missing.length)
      .map(row => {
        const alternatives = row.requirementAlternatives ?? [row.missing];
        return {...row, requirements: alternatives.map(option => closure(idsToMask(option)))};
      });
    const selectedIds = mask => families.filter(family => mask & family.bit).map(family => family.id);
    const covered = mask => eligible.filter(row => row.requirements.some(req => (req & mask) === req));

    function solve({budget, metric = 'families', available = [], selected = []}) {
      if (!['families','effort','complexity'].includes(metric) || !Number.isFinite(budget) || budget < 0) {
        throw new RangeError('Enter a nonnegative budget and a supported unit');
      }
      // Available capabilities are explicit inputs. Their unsupplied prerequisites still cost budget.
      const availableMask = idsToMask(available);
      const required = closure(availableMask | idsToMask(selected));
      const limits = families.map(family => family.bit & availableMask ? 0 : metric === 'families' ? 1 : family[metric]);
      let best, feasible = 0, optimalSets = 0;
      function visit(index, mask, cost) {
        if (index === families.length) {
          feasible++;
          let count = 0;
          for (const row of eligible) if (row.requirements.some(req => (req & mask) === req)) count++;
          if (!best || count > best.count) {
            best = {mask, cost, count};
            optimalSets = 1;
          } else if (count === best.count) {
            optimalSets++;
            if (cost < best.cost) best = {mask, cost, count};
          }
          return;
        }
        const family = families[index];
        if (!(required & family.bit)) visit(index + 1, mask, cost);
        const nextCost = cost + limits[index];
        if (nextCost <= budget && (family.requiresMask & mask) === family.requiresMask) {
          visit(index + 1, mask | family.bit, nextCost);
        }
      }
      visit(0, 0, 0);
      return best ? {
        families: selectedIds(best.mask), newFamilies: selectedIds(best.mask & ~availableMask), cost: best.cost,
        count: best.count, covered: covered(best.mask).map(row => row.id), feasible, optimalSets
      } : null;
    }

    function metrics(available = [], selected = []) {
      const availableMask = closure(idsToMask([...available, ...selected]));
      const alreadyCovered = new Set(covered(availableMask).map(row => row.id));
      return families.map(family => {
        const direct = eligible.filter(row => (row.requirementAlternatives ?? [row.missing]).some(req => req.includes(family.id)));
        const transitive = eligible.filter(row => row.requirements.some(req => req & family.bit));
        const subsystemSet = new Set(transitive.map(row => row.category));
        const ids = new Set(transitive.map(row => row.id));
        return {
          ...family, direct: direct.length, transitive: transitive.length,
          immediate: covered(availableMask | family.bit).filter(row => !alreadyCovered.has(row.id)).length,
          bundled: covered(closure(availableMask | family.bit)).filter(row => !alreadyCovered.has(row.id)).length,
          controls: source.controls.filter(row => row.kind === 'adjustment' && ids.has(row.behavior)).length,
          subsystemCount: subsystemSet.size, subsystems: [...subsystemSet].sort(),
          dependencyCentrality: families.filter(other => other !== family && closure(other.bit) & family.bit).length
        };
      });
    }
    return {solve, metrics, eligible};
  }
  const api = {makeModel};
  if (typeof module === 'object') module.exports = api;
  else root.ApexCoverage = api;
})(globalThis);
