// A small animation queue. All animations run on the same clock, in main.js.

const runningAnimations = new Set();

const linear = (t) => t;

const easeOut = (t) => 1 - (1 - t) ** 3;

const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2);

// Falls and bounces once, like a heavy box.
function easeBounce(t) {
  if (t < 0.7) {
    return (t / 0.7) ** 2;
  }

  const bounce = (t - 0.7) / 0.3;

  return 1 - 0.08 * Math.sin(bounce * Math.PI);
}

// Calls `draw` with a value from 0 to 1 until `duration` milliseconds have passed.
function animate(duration, draw, ease = easeInOut) {
  const shortened = reducedMotion ? Math.min(duration, 200) : duration;

  return new Promise((resolve) => {
    runningAnimations.add({ elapsed: 0, duration: shortened, draw, ease, resolve });
  });
}

function wait(duration) {
  return new Promise((resolve) => {
    runningAnimations.add({ elapsed: 0, duration, draw() {}, ease: linear, resolve });
  });
}

function updateAnimations(passed) {
  for (const animation of [...runningAnimations]) {
    animation.elapsed += passed;

    const progress = Math.min(1, animation.elapsed / animation.duration);
    animation.draw(animation.ease(progress));

    if (progress === 1) {
      runningAnimations.delete(animation);
      animation.resolve();
    }
  }
}
