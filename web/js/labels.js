// Short texts that float next to things in the 3D view.

const labelContainer = byId('floating-labels');

function createLabel(className) {
  const element = document.createElement('span');

  element.className = `floating-label ${className}`;
  element.hidden = true;
  labelContainer.append(element);

  return {
    show(point, text) {
      const { x, y } = toPagePosition(point);

      element.hidden = false;
      element.style.transform = `translate(${x}px, ${y}px) translate(-50%, -100%)`;

      if (element.textContent !== text) {
        element.textContent = text;
      }
    },

    hide() {
      element.hidden = true;
    },
  };
}
