// Run production controls on the same input samples used by the shared
// component comparator. It reinstates the editor graph even on failure.
function benchTargets42(trace) {
  const saved = {g, plan, drive, mode: vehicle.mode, running};
  try {
    g = drive42('drive');
    plan = compile(g);
    running = false;
    vehicle.mode = 'running';
    return trace.map((step,i) => {
      drive = {...saved.drive,rpm:step.rpm,throttle:step.throttle};
      compute(1000 + i * 32);
      return {
        foundation: {hz:values.get('fineleft'),gain:values.get('primary')},
        extension: {hz:values.get('fineright'),gain:values.get('highgain')},
        weight:values.get('weight')
      };
    });
  } finally {
    ({g,plan,drive,running} = saved);
    vehicle.mode = saved.mode;
    compute();
  }
}
