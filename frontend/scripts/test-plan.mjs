// The test plan of BRD V130 section 2.1, used by measure-speed.mjs and measure-api.mjs. The same plan each time,
// apart from the dates, which count from today.

/** BRD V130 section 2.1. */
const SIZE = { areas: 5, dreams: 10, goalsPerDream: 3, stepsPerGoal: 4, tasksPerStep: 5, people: 30 };

export async function call(API, token, path, method = 'GET', body) {
  for (;;) {
    const response = await fetch(API + path, {
      method,
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: body && JSON.stringify(body),
    });
    if (response.status === 429) {
      await new Promise((done) => { setTimeout(done, 1000 * Number(response.headers.get('Retry-After') ?? 5)); });
      continue;
    }
    if (!response.ok) throw new Error(`${method} ${path} answered ${response.status}: ${await response.text()}`);
    const text = await response.text();
    return text ? JSON.parse(text) : null;
  }
}

/** A new account with the test plan. The same plan each time, apart from the dates, which count from today. */
export async function makePlan(API) {
  const account = { email: `speed-${Date.now()}@example.invalid`, password: 'Speed-Harbor-Lamp-42' };
  const { token } = await call(API, null, '/auth/register', 'POST', { fullName: 'Speed Test', ...account });
  await call(API, token, '/today-preferences', 'PUT', { hiddenBlocks: [], startOnToday: false });
  let seed = 1;
  const random = (below) => {
    seed = (seed * 48271) % 2147483647;
    return seed % below;
  };
  const day = () => new Date(Date.now() + (random(141) - 20) * 86_400_000).toISOString().slice(0, 10);
  const active = { priority: 'MEDIUM', status: 'ACTIVE' };
  const areas = [];
  for (let area = 0; area < SIZE.areas; area++) {
    areas.push((await call(API, token, '/vision-areas', 'POST', { name: `Area ${area}`, ...active })).id);
  }
  let firstDream;
  for (let dream = 0; dream < SIZE.dreams; dream++) {
    const { id: dreamId } = await call(API, token, '/dreams', 'POST', {
      visionAreaId: areas[dream % areas.length], title: `Dream ${dream}`, whyImportant: 'Why', successDefinition: 'Done',
      letterRank: 'A', dreamType: 'LONG_TERM', moonshot: false, scheduleMode: 'BOTTOM_UP', ...active,
    });
    firstDream ??= dreamId;
    for (let goal = 0; goal < SIZE.goalsPerDream; goal++) {
      const { id: goalId } = await call(API, token, '/goals', 'POST', {
        dreamId, title: `Goal ${dream}.${goal}`, priority: 'HIGH', status: 'IN_PROGRESS', moonshot: false, scheduleMode: 'BOTTOM_UP',
      });
      for (let step = 0; step < SIZE.stepsPerGoal; step++) {
        const { id: stepId } = await call(API, token, '/steps', 'POST', {
          goalId, title: `Step ${dream}.${goal}.${step}`, owner: 'Speed Test', sequenceNumber: step + 1, complex: false,
          priority: 'MEDIUM', targetDate: day(), status: 'NOT_STARTED',
        });
        for (let task = 0; task < SIZE.tasksPerStep; task++) {
          await call(API, token, '/tasks', 'POST', {
            stepId, title: `Task ${dream}.${goal}.${step}.${task}`, owner: 'Speed Test', priority: 'MEDIUM', dueDate: day(),
            status: ['NOT_STARTED', 'IN_PROGRESS', 'COMPLETED'][random(3)], progressPercent: 0,
          });
        }
        if (step === 0) {
          await call(API, token, '/obstacles', 'POST', {
            relatedStepId: stepId, title: `Obstacle ${dream}.${goal}`, obstacleType: 'MONEY', severity: 'HIGH', status: 'OPEN',
          });
        }
      }
    }
  }
  for (let person = 0; person < SIZE.people; person++) {
    await call(API, token, '/partners', 'POST', { name: `Person ${person}`, supportType: 'MENTOR', status: 'AGREED', relatedDreamId: firstDream });
  }
  return account;
}
