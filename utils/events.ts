export function setInputValue(
  element: HTMLInputElement | HTMLTextAreaElement,
  value: string
): void {
  const proto =
    element instanceof HTMLTextAreaElement
      ? HTMLTextAreaElement.prototype
      : HTMLInputElement.prototype;

  const setter = Object.getOwnPropertyDescriptor(proto, "value")?.set;
  if (setter) {
    setter.call(element, value);
  } else {
    element.value = value;
  }

  element.dispatchEvent(new Event("input", { bubbles: true }));
  element.dispatchEvent(new Event("change", { bubbles: true }));
}

export function dispatchChange(element: HTMLElement): void {
  element.dispatchEvent(new Event("change", { bubbles: true }));
}

export function clickElement(element: HTMLElement): void {
  element.focus();
  element.click();
  element.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
}
